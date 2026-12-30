import {
  AlertRule,
  AspectSentiment,
  ComplaintCluster,
  ExecutiveTakeaway,
  LengthCorrelationResult,
  ListingMetrics,
  MonthlyTrendPoint,
  NearDuplicateGroup,
  NeighborhoodMetrics,
  ReviewRecord,
  SentenceSentiment,
  SentimentOverview,
  SentimentThresholds,
  TopicDefinition,
  TrendAnomaly,
  TriggeredAlert,
} from '../types';
import {
  computeBigramFrequencies,
  DEFAULT_STOPWORDS,
  detectTopicsForComment,
} from './textAnalytics';
import { analyzeSentiment, getSentimentCategory } from './vaderSentiment';

function checkComparator(actual: number, comparator: AlertRule['comparator'], threshold: number): boolean {
  if (comparator === 'lt') return actual < threshold;
  if (comparator === 'gt') return actual > threshold;
  return actual >= threshold;
}

function fmtSigned(n: number, digits = 2): string {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

export function evaluateAlertRules(
  rules: AlertRule[],
  listings: ListingMetrics[],
  neighborhoods: NeighborhoodMetrics[],
  mismatchCount: number
): TriggeredAlert[] {
  const alerts: TriggeredAlert[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;

    if (rule.metric === 'listing_sentiment') {
      for (const l of listings) {
        if (checkComparator(l.avgCompound, rule.comparator, rule.threshold)) {
          alerts.push({
            ruleId: rule.id,
            ruleName: rule.name,
            subjectLabel: l.title,
            subjectType: 'listing',
            subjectId: l.listingId,
            actualValue: l.avgCompound,
            threshold: rule.threshold,
            metric: rule.metric,
            message: `${fmtSigned(l.avgCompound, 2)} sentiment (rule: ${rule.comparator === 'lt' ? '<' : '≥'} ${fmtSigned(rule.threshold, 2)})`,
          });
        }
      }
    } else if (rule.metric === 'neighborhood_sentiment') {
      for (const n of neighborhoods) {
        if (checkComparator(n.avgCompound, rule.comparator, rule.threshold)) {
          alerts.push({
            ruleId: rule.id,
            ruleName: rule.name,
            subjectLabel: n.neighborhood,
            subjectType: 'neighborhood',
            subjectId: n.neighborhood,
            actualValue: n.avgCompound,
            threshold: rule.threshold,
            metric: rule.metric,
            message: `${fmtSigned(n.avgCompound, 2)} sentiment (rule: ${rule.comparator === 'lt' ? '<' : '≥'} ${fmtSigned(rule.threshold, 2)})`,
          });
        }
      }
    } else if (rule.metric === 'listing_negative_pct') {
      for (const l of listings) {
        if (checkComparator(l.negativePct, rule.comparator, rule.threshold)) {
          alerts.push({
            ruleId: rule.id,
            ruleName: rule.name,
            subjectLabel: l.title,
            subjectType: 'listing',
            subjectId: l.listingId,
            actualValue: l.negativePct,
            threshold: rule.threshold,
            metric: rule.metric,
            message: `${l.negativePct}% negative (rule: > ${rule.threshold}%)`,
          });
        }
      }
    } else if (rule.metric === 'listing_rating') {
      for (const l of listings) {
        if (l.avgRating === null) continue;
        if (checkComparator(l.avgRating, rule.comparator, rule.threshold)) {
          alerts.push({
            ruleId: rule.id,
            ruleName: rule.name,
            subjectLabel: l.title,
            subjectType: 'listing',
            subjectId: l.listingId,
            actualValue: l.avgRating,
            threshold: rule.threshold,
            metric: rule.metric,
            message: `${l.avgRating.toFixed(2)}★ avg rating (rule: ${rule.comparator === 'lt' ? '<' : '>'} ${rule.threshold.toFixed(1)}★)`,
          });
        }
      }
    } else if (rule.metric === 'mismatch_count') {
      if (checkComparator(mismatchCount, rule.comparator, rule.threshold)) {
        alerts.push({
          ruleId: rule.id,
          ruleName: rule.name,
          subjectLabel: 'Active dataset view',
          subjectType: 'dataset',
          subjectId: 'dataset',
          actualValue: mismatchCount,
          threshold: rule.threshold,
          metric: rule.metric,
          message: `${mismatchCount} rating-vs-text mismatches (rule: ≥ ${rule.threshold})`,
        });
      }
    }
  }

  return alerts;
}

function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length < 3) return null;
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx;
    const b = ys[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  if (denom === 0) return null;
  return Number((num / denom).toFixed(3));
}

export function computeLengthCorrelation(reviews: ReviewRecord[]): LengthCorrelationResult {
  const points = reviews.map((r) => {
    const words = r.comment.trim().split(/\s+/).filter(Boolean).length;
    return {
      id: r.id,
      listingId: r.listingId,
      wordCount: words,
      compound: r.compound,
      rating: typeof r.rating === 'number' ? r.rating : null,
      sentiment: r.sentiment,
      excerpt: r.comment.length > 110 ? `${r.comment.slice(0, 108)}…` : r.comment,
    };
  });

  const pearsonR = pearsonCorrelation(
    points.map((p) => p.wordCount),
    points.map((p) => p.compound)
  );

  const posWords = points.filter((p) => p.sentiment === 'positive').map((p) => p.wordCount);
  const negWords = points.filter((p) => p.sentiment === 'negative').map((p) => p.wordCount);

  return {
    points,
    pearsonR,
    avgWordsPositive:
      posWords.length > 0
        ? Math.round(posWords.reduce((a, b) => a + b, 0) / posWords.length)
        : null,
    avgWordsNegative:
      negWords.length > 0
        ? Math.round(negWords.reduce((a, b) => a + b, 0) / negWords.length)
        : null,
  };
}

/**
 * Deterministically groups critical/negative reviews into recurring complaint clusters
 * keyed by topic and top recurring friction bigram.
 */
export function computeComplaintClusters(
  reviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[],
  thresholds: SentimentThresholds,
  customStopwords: string[] = []
): ComplaintCluster[] {
  const critical = reviews.filter(
    (r) =>
      r.sentiment === 'negative' ||
      r.compound <= Math.min(thresholds.negative, 0.05) ||
      (typeof r.rating === 'number' && r.rating <= 3)
  );
  if (critical.length === 0) return [];

  const topicLabelMap: Record<string, string> = {};
  for (const t of topicDefinitions) topicLabelMap[t.key] = t.label;

  const groups = new Map<string, ReviewRecord[]>();
  for (const r of critical) {
    const key = r.topics[0] ?? 'general';
    const arr = groups.get(key) ?? [];
    arr.push(r);
    groups.set(key, arr);
  }

  const stopwords = new Set([
    ...DEFAULT_STOPWORDS,
    ...customStopwords.map((w) => w.trim().toLowerCase()).filter(Boolean),
  ]);

  const clusters: ComplaintCluster[] = [];
  for (const [topicKey, groupReviews] of groups.entries()) {
    const bigrams = computeBigramFrequencies(groupReviews, {
      stopwords,
      maxPhrases: 5,
    });
    const topPhrase = bigrams[0]?.text ?? '';
    const avgCompound = Number(
      (groupReviews.reduce((s, r) => s + r.compound, 0) / groupReviews.length).toFixed(3)
    );
    const worst = [...groupReviews].sort((a, b) => a.compound - b.compound)[0];
    const baseLabel =
      topicKey === 'general' ? 'General stay friction' : `${topicLabelMap[topicKey] ?? topicKey} issues`;

    clusters.push({
      id: `cluster-${topicKey}`,
      label: topPhrase ? `${baseLabel} · “${topPhrase}”` : baseLabel,
      topicKey: topicKey === 'general' ? 'general' : topicKey,
      phrase: topPhrase,
      count: groupReviews.length,
      shareOfCriticalPct: Math.round((groupReviews.length / critical.length) * 100),
      avgCompound,
      sampleComment: worst.comment,
      sampleListingId: worst.listingId,
      reviewIds: groupReviews.map((r) => r.id),
    });
  }

  return clusters.sort((a, b) => b.count - a.count || a.avgCompound - b.avgCompound);
}

export function buildExecutiveDigestText(params: {
  datasetLabel: string;
  overview: SentimentOverview;
  takeaway: ExecutiveTakeaway;
  triggeredAlerts: TriggeredAlert[];
  openFollowUpCount: number;
  mismatchCount: number;
}): string {
  const { datasetLabel, overview, takeaway, triggeredAlerts, openFollowUpCount, mismatchCount } =
    params;
  const lines: string[] = [
    `Seattle Stays — ${datasetLabel} Digest`,
    `----------------------------------------`,
    takeaway.headline,
    `Split: ${overview.positivePct}% positive · ${overview.neutralPct}% neutral · ${overview.negativePct}% negative (${overview.total} reviews${overview.avgRating !== null ? `, ${overview.avgRating.toFixed(2)}★ avg` : ''})`,
  ];

  if (takeaway.bullets.length > 0) {
    lines.push('');
    lines.push('Key Findings:');
    for (const b of takeaway.bullets) {
      lines.push(`• ${b.label}: ${b.detail}`);
    }
  }

  if (triggeredAlerts.length > 0) {
    lines.push('');
    lines.push(`Watchlist Alerts (${triggeredAlerts.length} active):`);
    for (const a of triggeredAlerts.slice(0, 5)) {
      lines.push(`• [${a.ruleName}] ${a.subjectLabel} — ${a.message}`);
    }
    if (triggeredAlerts.length > 5) {
      lines.push(`• +${triggeredAlerts.length - 5} more alert(s) in dashboard`);
    }
  }

  lines.push('');
  lines.push(
    `Action Queue: ${openFollowUpCount} open Follow-up · ${mismatchCount} rating mismatch${mismatchCount === 1 ? '' : 'es'}`
  );
  return lines.join('\n');
}

const ABBREV_REGEX = /\b(mr|mrs|ms|dr|st|ave|blvd|jr|sr|vs|etc|e\.g|i\.e)$/i;

/**
 * Splits a review into readable sentences and scores each sentence independently
 * with VADER plus detected topic tags.
 */
export function splitSentencesAndScore(
  text: string,
  topicDefinitions: TopicDefinition[],
  thresholds: SentimentThresholds
): SentenceSentiment[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  // Break on sentence-ending punctuation followed by whitespace or newline
  const rawParts = cleaned.split(/(?<=[.!?])\s+|\n+/);
  const sentences: string[] = [];
  for (const raw of rawParts) {
    const part = raw.trim();
    if (!part) continue;
    const prev = sentences[sentences.length - 1];
    if (prev && ABBREV_REGEX.test(prev.replace(/[.!?]+$/, ''))) {
      sentences[sentences.length - 1] = `${prev} ${part}`;
    } else {
      sentences.push(part);
    }
  }

  return sentences.map((sentence) => {
    const scored = analyzeSentiment(sentence, thresholds);
    const topics = detectTopicsForComment(sentence, topicDefinitions);
    return {
      text: sentence,
      compound: scored.compound,
      sentiment: scored.sentiment,
      topics,
    };
  });
}

/**
 * Computes aspect-level sentiment per matched topic inside a single review,
 * allowing mixed reviews ("great location, loud street") to surface both sides.
 */
export function computeAspectSentiments(
  text: string,
  topicDefinitions: TopicDefinition[],
  thresholds: SentimentThresholds
): AspectSentiment[] {
  const sentences = splitSentencesAndScore(text, topicDefinitions, thresholds);
  if (sentences.length === 0) return [];

  const topicLabelMap: Record<string, string> = {};
  for (const t of topicDefinitions) topicLabelMap[t.key] = t.label;

  const buckets = new Map<string, { sum: number; count: number }>();
  for (const s of sentences) {
    for (const tk of s.topics) {
      const b = buckets.get(tk) ?? { sum: 0, count: 0 };
      b.sum += s.compound;
      b.count += 1;
      buckets.set(tk, b);
    }
  }

  return Array.from(buckets.entries())
    .map(([topicKey, b]) => {
      const avg = Number((b.sum / b.count).toFixed(3));
      return {
        topicKey,
        label: topicLabelMap[topicKey] ?? topicKey,
        compound: avg,
        sentiment: getSentimentCategory(avg, thresholds),
        sentenceCount: b.count,
      };
    })
    .sort((a, b) => a.compound - b.compound);
}

/**
 * Detects unusual monthly sentiment dips or spikes via z-score against the
 * series baseline mean & standard deviation.
 */
export function detectTrendAnomalies(points: MonthlyTrendPoint[]): TrendAnomaly[] {
  if (points.length < 4) return [];

  const mean = points.reduce((s, p) => s + p.avgCompound, 0) / points.length;
  const variance =
    points.reduce((s, p) => s + Math.pow(p.avgCompound - mean, 2), 0) / points.length;
  const stdDev = Math.sqrt(variance);
  if (stdDev < 0.04) return [];

  const zCutoff = points.length <= 6 ? 1.25 : 1.35;
  const anomalies: TrendAnomaly[] = [];

  for (const pt of points) {
    const zScore = Number(((pt.avgCompound - mean) / stdDev).toFixed(2));
    if (Math.abs(zScore) >= zCutoff) {
      anomalies.push({
        month: pt.month,
        label: pt.label,
        zScore,
        kind: zScore < 0 ? 'drop' : 'spike',
        avgCompound: pt.avgCompound,
        baselineMean: Number(mean.toFixed(3)),
      });
    }
  }

  return anomalies;
}

function normalizeTokenSet(comment: string): Set<string> {
  const words = comment
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !DEFAULT_STOPWORDS.has(w));
  return new Set(words);
}

/**
 * Finds near-duplicate review pairs/clusters using token Jaccard similarity
 * while excluding identical exact duplicates (already caught by Health Audit).
 */
export function computeNearDuplicates(
  reviews: ReviewRecord[],
  minSimilarity = 0.62
): NearDuplicateGroup[] {
  if (reviews.length < 2 || reviews.length > 600) return [];

  const prepared = reviews.map((r) => ({
    review: r,
    exactKey: r.comment.trim().toLowerCase().replace(/\s+/g, ' '),
    tokens: normalizeTokenSet(r.comment),
  }));

  const adjacency = new Map<number, Array<{ idx: number; sim: number }>>();
  for (let i = 0; i < prepared.length; i++) {
    const a = prepared[i];
    if (a.tokens.size < 4) continue;
    for (let j = i + 1; j < prepared.length; j++) {
      const b = prepared[j];
      if (b.tokens.size < 4) continue;
      if (a.exactKey === b.exactKey) continue; // exact duplicate handled separately

      const [small, large] = a.tokens.size <= b.tokens.size ? [a.tokens, b.tokens] : [b.tokens, a.tokens];
      if (small.size / large.size < minSimilarity) continue;

      let intersection = 0;
      for (const tok of small) {
        if (large.has(tok)) intersection += 1;
      }
      const union = a.tokens.size + b.tokens.size - intersection;
      const sim = union > 0 ? intersection / union : 0;
      if (sim >= minSimilarity) {
        const listA = adjacency.get(i) ?? [];
        listA.push({ idx: j, sim });
        adjacency.set(i, listA);
        const listB = adjacency.get(j) ?? [];
        listB.push({ idx: i, sim });
        adjacency.set(j, listB);
      }
    }
  }

  const visited = new Set<number>();
  const groups: NearDuplicateGroup[] = [];

  for (const startIdx of adjacency.keys()) {
    if (visited.has(startIdx)) continue;
    const component: number[] = [];
    let maxSim = 0;
    const queue = [startIdx];
    visited.add(startIdx);

    while (queue.length > 0) {
      const cur = queue.shift()!;
      component.push(cur);
      for (const edge of adjacency.get(cur) ?? []) {
        if (edge.sim > maxSim) maxSim = edge.sim;
        if (!visited.has(edge.idx)) {
          visited.add(edge.idx);
          queue.push(edge.idx);
        }
      }
    }

    if (component.length < 2) continue;
    const members = component.map((idx) => prepared[idx].review);
    groups.push({
      id: `neardup-${members.map((m) => String(m.id)).join('-')}`,
      similarity: Math.round(maxSim * 100),
      reviewIds: members.map((m) => m.id),
      primaryId: members[0].id,
      excerpt: members[0].comment,
      listingIds: Array.from(new Set(members.map((m) => m.listingId))),
    });
  }

  return groups.sort((a, b) => b.similarity - a.similarity || b.reviewIds.length - a.reviewIds.length).slice(0, 12);
}

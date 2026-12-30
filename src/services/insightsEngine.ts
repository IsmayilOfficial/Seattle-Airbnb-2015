import {
  AlertRule,
  ComplaintCluster,
  ExecutiveTakeaway,
  LengthCorrelationResult,
  ListingMetrics,
  NeighborhoodMetrics,
  ReviewRecord,
  SentimentOverview,
  SentimentThresholds,
  TopicDefinition,
  TriggeredAlert,
} from '../types';
import { computeBigramFrequencies, DEFAULT_STOPWORDS } from './textAnalytics';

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

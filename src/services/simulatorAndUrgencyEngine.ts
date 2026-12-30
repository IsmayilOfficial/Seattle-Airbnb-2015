import {
  ComplaintCluster,
  ListingMetrics,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
  TopicDriftPoint,
  TopicDriftSeries,
  UrgencyCategory,
  UrgencySeverity,
  UrgencySignal,
  UrgencySummary,
  WhatIfSimulationInput,
  WhatIfSimulationResult,
} from '../types';

const URGENCY_RULES: Array<{
  category: UrgencyCategory;
  label: string;
  terms: string[];
  baseSeverity: UrgencySeverity;
}> = [
  {
    category: 'safety_hazard',
    label: 'Safety / hazard',
    terms: [
      'unsafe',
      'broken glass',
      'smoke detector',
      'carbon monoxide',
      'gas leak',
      'fire hazard',
      'sparking',
      'sketchy',
      'break-in',
      'alarm',
      'exposed wire',
      'no lock',
    ],
    baseSeverity: 'critical',
  },
  {
    category: 'pest_hygiene',
    label: 'Pest / hygiene emergency',
    terms: [
      'bedbug',
      'bed bug',
      'roach',
      'cockroach',
      'mouse',
      'mice',
      'rodent',
      'ants',
      'mold',
      'mildew',
      'filthy',
      'blood stain',
      'vomit',
    ],
    baseSeverity: 'critical',
  },
  {
    category: 'lockout_access',
    label: 'Lockout / access failure',
    terms: [
      'locked out',
      'wrong code',
      'lockbox',
      'couldn’t get in',
      "couldn't get in",
      'could not get in',
      'broken lock',
      'key missing',
      'stranded',
      'stuck outside',
    ],
    baseSeverity: 'high',
  },
  {
    category: 'refund_risk',
    label: 'Refund / dispute risk',
    terms: [
      'refund',
      'chargeback',
      'dispute',
      'money back',
      'ripoff',
      'rip-off',
      'scam',
      'reimburse',
      'unacceptable',
      'never again',
    ],
    baseSeverity: 'high',
  },
];

export function detectUrgencySignals(
  reviews: ReviewRecord[],
  listingTitleMap: Record<string, string>
): UrgencySummary {
  const byCategory: Record<UrgencyCategory, number> = {
    safety_hazard: 0,
    pest_hygiene: 0,
    lockout_access: 0,
    refund_risk: 0,
  };
  const signals: UrgencySignal[] = [];

  for (const r of reviews) {
    const lower = r.comment.toLowerCase();
    let bestRule: (typeof URGENCY_RULES)[number] | null = null;
    const allMatched: string[] = [];

    for (const rule of URGENCY_RULES) {
      const matched = rule.terms.filter((t) => lower.includes(t));
      if (matched.length > 0) {
        if (!bestRule) bestRule = rule;
        for (const m of matched) {
          if (!allMatched.includes(m)) allMatched.push(m);
        }
      }
    }

    if (!bestRule) continue;
    byCategory[bestRule.category] += 1;

    let severity: UrgencySeverity = bestRule.baseSeverity;
    if (
      severity === 'high' &&
      (r.compound <= -0.35 || (typeof r.rating === 'number' && r.rating <= 2) || allMatched.length >= 2)
    ) {
      severity = 'critical';
    } else if (severity === 'high' && r.compound > 0.25 && (r.rating ?? 5) >= 4) {
      severity = 'medium';
    }

    signals.push({
      review: r,
      listingTitle: listingTitleMap[r.listingId] ?? r.listingId,
      category: bestRule.category,
      categoryLabel: bestRule.label,
      severity,
      matchedTerms: allMatched.slice(0, 4),
    });
  }

  const sevRank: Record<UrgencySeverity, number> = { critical: 3, high: 2, medium: 1 };
  signals.sort((a, b) => {
    const diff = sevRank[b.severity] - sevRank[a.severity];
    if (diff !== 0) return diff;
    return a.review.compound - b.review.compound;
  });

  return {
    totalFlagged: signals.length,
    criticalCount: signals.filter((s) => s.severity === 'critical').length,
    highCount: signals.filter((s) => s.severity === 'high').length,
    mediumCount: signals.filter((s) => s.severity === 'medium').length,
    byCategory,
    signals,
  };
}

function classifySuperhost(rating: number | null, compound: number, posCutoff: number): 'safe' | 'watch' | 'at_risk' {
  if (rating !== null) {
    if (rating < 4.6) return 'at_risk';
    if (rating < 4.8) return 'watch';
    return 'safe';
  }
  return compound < posCutoff ? 'watch' : 'safe';
}

export function simulateWhatIfLift(
  reviews: ReviewRecord[],
  listings: ListingMetrics[],
  input: WhatIfSimulationInput,
  thresholds: SentimentThresholds
): WhatIfSimulationResult {
  const scopedReviews = input.listingId
    ? reviews.filter((r) => r.listingId === input.listingId)
    : reviews;
  const scopedListings = input.listingId
    ? listings.filter((l) => l.listingId === input.listingId)
    : listings;

  const scopeLabel = input.listingId
    ? scopedListings[0]?.title ?? input.listingId
    : `Full portfolio (${scopedListings.length} listings)`;

  const total = scopedReviews.length;
  if (total === 0) {
    return {
      scopeLabel,
      reviewCount: 0,
      affectedNegativeCount: 0,
      fixedCount: 0,
      currentCompound: 0,
      projectedCompound: 0,
      currentNegativePct: 0,
      projectedNegativePct: 0,
      currentPositivePct: 0,
      projectedPositivePct: 0,
      currentRating: null,
      projectedRating: null,
      superhostBefore: 'safe',
      superhostAfter: 'safe',
      monthlyRevenueSaved: 0,
      monthlyPriceUpside: 0,
    };
  }

  const targetSet = new Set(input.targetTopicKeys);
  const matchingNegatives = scopedReviews.filter((r) => {
    const isCritical = r.sentiment === 'negative' || r.compound <= thresholds.negative;
    if (!isCritical) return false;
    if (targetSet.size === 0) return true;
    return r.topics.some((t) => targetSet.has(t));
  });

  const fixedCount = Math.round((matchingNegatives.length * input.fixRatePct) / 100);
  const fixedIds = new Set(
    [...matchingNegatives]
      .sort((a, b) => a.compound - b.compound)
      .slice(0, fixedCount)
      .map((r) => r.id)
  );

  let curSum = 0;
  let projSum = 0;
  let curNeg = 0;
  let projNeg = 0;
  let curPos = 0;
  let projPos = 0;
  let curRatSum = 0;
  let projRatSum = 0;
  let ratCount = 0;

  for (const r of scopedReviews) {
    curSum += r.compound;
    if (r.sentiment === 'negative') curNeg += 1;
    if (r.sentiment === 'positive') curPos += 1;

    const isFixed = fixedIds.has(r.id);
    const nextCompound = isFixed ? Math.max(0.45, Math.min(0.75, thresholds.positive + 0.3)) : r.compound;
    projSum += nextCompound;
    if (nextCompound <= thresholds.negative) projNeg += 1;
    if (nextCompound >= thresholds.positive) projPos += 1;

    if (typeof r.rating === 'number') {
      ratCount += 1;
      curRatSum += r.rating;
      projRatSum += isFixed ? Math.max(r.rating, 4.75) : r.rating;
    }
  }

  const currentCompound = Number((curSum / total).toFixed(3));
  const projectedCompound = Number((projSum / total).toFixed(3));
  const currentNegativePct = Math.round((curNeg / total) * 100);
  const projectedNegativePct = Math.round((projNeg / total) * 100);
  const currentPositivePct = Math.round((curPos / total) * 100);
  const projectedPositivePct = Math.round((projPos / total) * 100);
  const currentRating = ratCount > 0 ? Number((curRatSum / ratCount).toFixed(2)) : null;
  const projectedRating = ratCount > 0 ? Number((projRatSum / ratCount).toFixed(2)) : null;

  const avgPrice =
    scopedListings.length > 0
      ? scopedListings.reduce((s, l) => s + (l.nightlyPrice && l.nightlyPrice > 0 ? l.nightlyPrice : 165), 0) /
        scopedListings.length
      : 165;
  const estMonthlyGross = avgPrice * 18 * Math.max(1, scopedListings.length);
  const negReductionRatio = Math.max(0, (currentNegativePct - projectedNegativePct) / 100);
  const monthlyRevenueSaved = Math.round(estMonthlyGross * Math.min(0.35, negReductionRatio * 1.1));
  const monthlyPriceUpside = Math.round(
    input.nightlyPriceDelta * 18 * Math.max(1, scopedListings.length)
  );

  return {
    scopeLabel,
    reviewCount: total,
    affectedNegativeCount: matchingNegatives.length,
    fixedCount,
    currentCompound,
    projectedCompound,
    currentNegativePct,
    projectedNegativePct,
    currentPositivePct,
    projectedPositivePct,
    currentRating,
    projectedRating,
    superhostBefore: classifySuperhost(currentRating, currentCompound, thresholds.positive),
    superhostAfter: classifySuperhost(projectedRating, projectedCompound, thresholds.positive),
    monthlyRevenueSaved,
    monthlyPriceUpside,
  };
}

export function computeSeasonalTopicDrift(
  reviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[]
): TopicDriftSeries {
  const dated = reviews.filter((r) => Boolean(r.date) && (r.date ?? '').length >= 7);
  if (dated.length === 0) return { topics: [], points: [] };

  const topicCounts: Record<string, number> = {};
  for (const t of topicDefinitions) topicCounts[t.key] = 0;
  for (const r of dated) {
    for (const k of r.topics) {
      topicCounts[k] = (topicCounts[k] ?? 0) + 1;
    }
  }

  const topTopics = [...topicDefinitions]
    .filter((t) => (topicCounts[t.key] ?? 0) > 0)
    .sort((a, b) => (topicCounts[b.key] ?? 0) - (topicCounts[a.key] ?? 0))
    .slice(0, 5);

  if (topTopics.length === 0) return { topics: [], points: [] };

  const monthMap = new Map<string, ReviewRecord[]>();
  for (const r of dated) {
    const m = (r.date ?? '').slice(0, 7);
    const list = monthMap.get(m);
    if (list) list.push(r);
    else monthMap.set(m, [r]);
  }

  const sortedMonths = Array.from(monthMap.keys()).sort();
  const points: TopicDriftPoint[] = sortedMonths.map((month) => {
    const list = monthMap.get(month) ?? [];
    const [yr, mo] = month.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const label = `${monthNames[Math.max(0, Number(mo) - 1)] ?? mo} ${yr.slice(2)}`;

    const shares: Record<string, number> = {};
    const sentiments: Record<string, number | null> = {};
    for (const t of topTopics) {
      const matched = list.filter((r) => r.topics.includes(t.key));
      shares[t.key] = list.length > 0 ? Math.round((matched.length / list.length) * 100) : 0;
      sentiments[t.key] =
        matched.length > 0
          ? Number((matched.reduce((s, r) => s + r.compound, 0) / matched.length).toFixed(3))
          : null;
    }
    return { month, label, totalReviews: list.length, shares, sentiments };
  });

  const topics = topTopics.map((t) => {
    const firstShare = points[0]?.shares[t.key] ?? 0;
    const lastShare = points[points.length - 1]?.shares[t.key] ?? 0;
    return {
      key: t.key,
      label: t.label,
      totalMentions: topicCounts[t.key] ?? 0,
      deltaSharePct: lastShare - firstShare,
    };
  });

  return { topics, points };
}

export function buildClusterWorkOrderText(
  cluster: ComplaintCluster,
  listingTitleMap: Record<string, string>
): string {
  const sampleTitle = listingTitleMap[cluster.sampleListingId] ?? cluster.sampleListingId;
  return [
    `TURNOVER / MAINTENANCE WORK ORDER`,
    `Issue Cluster: ${cluster.label} ("${cluster.phrase}")`,
    `Primary Property: ${sampleTitle}`,
    `Frequency: ${cluster.count} critical guest mentions (${cluster.shareOfCriticalPct}% of critical feedback)`,
    `Guest Excerpt: "${cluster.sampleComment}"`,
    ``,
    `Action Checklist:`,
    `1. Inspect area related to "${cluster.phrase}" before next check-in.`,
    `2. Photo-confirm resolution and note any replacement parts needed.`,
    `3. Reply in host/co-host Triage log once cleared.`,
  ].join('\n');
}

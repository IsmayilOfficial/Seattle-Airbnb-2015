import {
  AutoTriageRule,
  ListingMetrics,
  NeighborhoodGapRow,
  NeighborhoodMetrics,
  ReviewAnnotation,
  ReviewRecord,
  RevenueRiskListing,
  RevenueRiskSummary,
  SentimentThresholds,
  TopicDefinition,
  TopicVelocityItem,
} from '../types';

/**
 * Estimates monthly & annualized revenue exposure per listing based on nightly price,
 * negative sentiment share, and Superhost rating protection (4.80★ cutoff).
 */
export function computeRevenueRisk(
  listings: ListingMetrics[],
  thresholds: SentimentThresholds
): RevenueRiskSummary {
  const priced = listings.filter((l) => typeof l.nightlyPrice === 'number' && (l.nightlyPrice ?? 0) > 0);
  const baseListings = priced.length > 0 ? priced : listings;

  const ratedAll = baseListings.filter((l) => l.avgRating !== null);
  const portfolioAvgRating =
    ratedAll.length > 0
      ? Number((ratedAll.reduce((s, l) => s + (l.avgRating ?? 0), 0) / ratedAll.length).toFixed(2))
      : null;

  const rows: RevenueRiskListing[] = baseListings.map((l) => {
    const price = l.nightlyPrice && l.nightlyPrice > 0 ? l.nightlyPrice : 165;
    const estMonthlyGross = price * 18; // ~60% baseline occupancy (18 nights/mo)
    const reasons: string[] = [];

    let riskFactor = 0;
    if (l.negativePct >= 25) {
      riskFactor += 0.22;
      reasons.push(`${l.negativePct}% negative reviews`);
    } else if (l.negativePct >= 15) {
      riskFactor += 0.1;
      reasons.push(`${l.negativePct}% negative share`);
    }

    if (l.avgCompound < thresholds.positive) {
      riskFactor += l.avgCompound <= thresholds.negative ? 0.18 : 0.08;
      reasons.push(`Mean ${l.avgCompound >= 0 ? '+' : ''}${l.avgCompound.toFixed(2)} below cutoff`);
    }

    let superhostStatus: RevenueRiskListing['superhostStatus'] = 'safe';
    if (l.avgRating !== null) {
      if (l.avgRating < 4.6) {
        superhostStatus = 'at_risk';
        riskFactor += 0.15;
        reasons.push(`${l.avgRating.toFixed(2)}★ (<4.6 Superhost floor)`);
      } else if (l.avgRating < 4.8) {
        superhostStatus = 'watch';
        riskFactor += 0.06;
        reasons.push(`${l.avgRating.toFixed(2)}★ (near 4.8★ threshold)`);
      }
    } else if (l.avgCompound < thresholds.positive) {
      superhostStatus = 'watch';
    }

    const cappedFactor = Math.min(0.45, riskFactor);
    const monthlyRevenueAtRisk = Math.round(estMonthlyGross * cappedFactor);

    return {
      listingId: l.listingId,
      title: l.title,
      neighborhood: l.neighborhood ?? 'Seattle',
      nightlyPrice: price,
      avgRating: l.avgRating,
      avgCompound: l.avgCompound,
      negativePct: l.negativePct,
      reviewCount: l.reviewCount,
      superhostStatus,
      monthlyRevenueAtRisk,
      riskReasons: reasons,
    };
  });

  const exposed = rows
    .filter((r) => r.monthlyRevenueAtRisk > 0)
    .sort((a, b) => b.monthlyRevenueAtRisk - a.monthlyRevenueAtRisk);

  const totalMonthlyRisk = exposed.reduce((s, r) => s + r.monthlyRevenueAtRisk, 0);

  return {
    totalMonthlyRisk,
    annualizedRisk: totalMonthlyRisk * 12,
    atRiskListingsCount: exposed.length,
    superhostAtRiskCount: rows.filter((r) => r.superhostStatus === 'at_risk').length,
    superhostWatchCount: rows.filter((r) => r.superhostStatus === 'watch').length,
    portfolioAvgRating,
    listings: exposed,
  };
}

/**
 * Splits dated reviews chronologically (earlier half vs recent half) and ranks
 * fastest rising and fastest falling topics by sentiment velocity.
 */
export function computeTopicVelocity(
  reviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[]
): TopicVelocityItem[] {
  const dated = [...reviews]
    .filter((r) => Boolean(r.date))
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));

  const pool = dated.length >= 6 ? dated : reviews;
  if (pool.length < 4) return [];

  const mid = Math.floor(pool.length / 2);
  const earlier = pool.slice(0, mid);
  const recent = pool.slice(mid);

  const items: TopicVelocityItem[] = [];

  for (const topic of topicDefinitions) {
    const eMatches = earlier.filter((r) => r.topics.includes(topic.key));
    const rMatches = recent.filter((r) => r.topics.includes(topic.key));
    if (eMatches.length === 0 || rMatches.length === 0) continue;

    const eMean = eMatches.reduce((s, r) => s + r.compound, 0) / eMatches.length;
    const rMean = rMatches.reduce((s, r) => s + r.compound, 0) / rMatches.length;
    const delta = rMean - eMean;

    const direction: TopicVelocityItem['direction'] =
      delta >= 0.04 ? 'rising' : delta <= -0.04 ? 'falling' : 'steady';

    items.push({
      key: topic.key,
      label: topic.label,
      earlierCompound: Number(eMean.toFixed(3)),
      recentCompound: Number(rMean.toFixed(3)),
      deltaCompound: Number(delta.toFixed(3)),
      earlierCount: eMatches.length,
      recentCount: rMatches.length,
      direction,
    });
  }

  return items.sort((a, b) => Math.abs(b.deltaCompound) - Math.abs(a.deltaCompound));
}

/**
 * Benchmarks each neighborhood's nightly price, sentiment, and strongest/weakest topic
 * against citywide baselines.
 */
export function computeNeighborhoodGaps(
  neighborhoods: NeighborhoodMetrics[],
  topicDefinitions: TopicDefinition[]
): {
  cityAvgPrice: number | null;
  cityAvgCompound: number;
  rows: NeighborhoodGapRow[];
} {
  if (neighborhoods.length === 0) {
    return { cityAvgPrice: null, cityAvgCompound: 0, rows: [] };
  }

  const totalRev = neighborhoods.reduce((s, n) => s + n.reviewCount, 0);
  const cityAvgCompound =
    totalRev > 0
      ? Number(
          (
            neighborhoods.reduce((s, n) => s + n.avgCompound * n.reviewCount, 0) / totalRev
          ).toFixed(3)
        )
      : 0;

  const priced = neighborhoods.filter((n) => n.avgPrice !== null);
  const cityAvgPrice =
    priced.length > 0
      ? Math.round(priced.reduce((s, n) => s + (n.avgPrice ?? 0), 0) / priced.length)
      : null;

  const topicLabelMap: Record<string, string> = {};
  for (const t of topicDefinitions) topicLabelMap[t.key] = t.label;

  const rows: NeighborhoodGapRow[] = neighborhoods.map((n) => {
    const priceDelta =
      cityAvgPrice !== null && n.avgPrice !== null ? Math.round(n.avgPrice - cityAvgPrice) : null;
    const sentDelta = Number((n.avgCompound - cityAvgCompound).toFixed(3));

    const scoredTopics = Object.entries(n.topicScores)
      .filter(([, v]) => v.count > 0 && v.avgCompound !== null)
      .sort((a, b) => (b[1].avgCompound ?? 0) - (a[1].avgCompound ?? 0));

    const strongestTopic =
      scoredTopics.length > 0 ? topicLabelMap[scoredTopics[0][0]] ?? scoredTopics[0][0] : '—';
    const weakestTopic =
      scoredTopics.length > 0
        ? topicLabelMap[scoredTopics[scoredTopics.length - 1][0]] ??
          scoredTopics[scoredTopics.length - 1][0]
        : '—';

    let positioning: NeighborhoodGapRow['positioning'] = 'value_gem';
    if ((priceDelta ?? 0) >= 0 && sentDelta >= 0) positioning = 'premium_leader';
    else if ((priceDelta ?? 0) < 0 && sentDelta >= 0) positioning = 'value_gem';
    else if ((priceDelta ?? 0) > 0 && sentDelta < 0) positioning = 'overpriced_risk';
    else positioning = 'needs_polish';

    return {
      neighborhood: n.neighborhood,
      listingCount: n.listingCount,
      reviewCount: n.reviewCount,
      avgPrice: n.avgPrice,
      priceDeltaVsCity: priceDelta,
      avgCompound: n.avgCompound,
      sentimentDeltaVsCity: sentDelta,
      strongestTopic,
      weakestTopic,
      positioning,
    };
  });

  return {
    cityAvgPrice,
    cityAvgCompound,
    rows: rows.sort((a, b) => b.sentimentDeltaVsCity - a.sentimentDeltaVsCity),
  };
}

/**
 * Evaluates a set of local AutoTriageRules against reviews to find reviews that match
 * and aren't yet resolved.
 */
export function matchReviewsForAutoTriage(
  reviews: ReviewRecord[],
  rules: AutoTriageRule[],
  annotations: Record<string, ReviewAnnotation>
): Array<{ review: ReviewRecord; rule: AutoTriageRule }> {
  const activeRules = rules.filter((r) => r.enabled);
  if (activeRules.length === 0) return [];

  const matches: Array<{ review: ReviewRecord; rule: AutoTriageRule }> = [];
  for (const review of reviews) {
    const ann = annotations[String(review.id)];
    const tags = ann?.tags ?? [];
    if (tags.includes('Resolved') || ann?.workflowStatus === 'resolved') continue;

    for (const rule of activeRules) {
      if (rule.maxCompound !== undefined && review.compound > rule.maxCompound) continue;
      if (rule.maxRating !== undefined) {
        if (typeof review.rating !== 'number' || review.rating > rule.maxRating) continue;
      }
      if (rule.topicKey && !review.topics.includes(rule.topicKey)) continue;

      const alreadyTagged = rule.actionTag ? tags.includes(rule.actionTag) : true;
      const alreadyStarred = rule.actionStar ? Boolean(ann?.starred) : true;
      const alreadyStatus = ann?.workflowStatus === rule.actionStatus;
      if (alreadyTagged && alreadyStarred && alreadyStatus) continue;

      matches.push({ review, rule });
      break;
    }
  }
  return matches;
}

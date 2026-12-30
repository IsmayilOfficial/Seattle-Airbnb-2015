import {
  ActionChecklistItem,
  ActivityTimelinePoint,
  CalendarLoadCell,
  InterventionEntry,
  ListingActionChecklist,
  ListingMetrics,
  NeighborhoodMetrics,
  PriceBandMetric,
  PricingElasticitySummary,
  ResponseSlaSummary,
  ReviewAnnotation,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
} from '../types';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const mIdx = Number(m) - 1;
  if (!y || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return monthKey;
  return `${MONTH_SHORT[mIdx]} ${y.slice(-2)}`;
}

/**
 * Buckets listings into nightly rate bands, computes linear price-to-sentiment
 * elasticity (change per +$100/night), and highlights the value sweet-spot band.
 */
export function computePricingElasticity(
  listings: ListingMetrics[],
  thresholds: SentimentThresholds
): PricingElasticitySummary {
  const priced = listings.filter((l) => typeof l.nightlyPrice === 'number' && (l.nightlyPrice ?? 0) > 0);
  if (priced.length === 0) {
    return {
      bands: [],
      sweetSpot: null,
      elasticitySlope: null,
      pearsonR: null,
      pricedListingCount: 0,
    };
  }

  const bandDefs = [
    { id: 'budget', label: 'Under $120', minPrice: 0, maxPrice: 119 },
    { id: 'value', label: '$120–$169', minPrice: 120, maxPrice: 169 },
    { id: 'mid', label: '$170–$219', minPrice: 170, maxPrice: 219 },
    { id: 'upper', label: '$220–$279', minPrice: 220, maxPrice: 279 },
    { id: 'luxe', label: '$280+', minPrice: 280, maxPrice: 99999 },
  ];

  const rawBands: PriceBandMetric[] = [];
  for (const def of bandDefs) {
    const members = priced.filter(
      (l) => (l.nightlyPrice ?? 0) >= def.minPrice && (l.nightlyPrice ?? 0) <= def.maxPrice
    );
    if (members.length === 0) continue;

    const reviewCount = members.reduce((s, m) => s + m.reviewCount, 0);
    const weightedCompound =
      reviewCount > 0
        ? members.reduce((s, m) => s + m.avgCompound * m.reviewCount, 0) / reviewCount
        : members.reduce((s, m) => s + m.avgCompound, 0) / members.length;

    const rated = members.filter((m) => m.avgRating !== null);
    const avgRating =
      rated.length > 0
        ? Number((rated.reduce((s, m) => s + (m.avgRating ?? 0), 0) / rated.length).toFixed(2))
        : null;

    const posWeighted =
      reviewCount > 0
        ? members.reduce((s, m) => s + m.positivePct * m.reviewCount, 0) / reviewCount
        : members.reduce((s, m) => s + m.positivePct, 0) / members.length;

    const avgPrice = members.reduce((s, m) => s + (m.nightlyPrice ?? 0), 0) / members.length;
    // Value score favors high positive sentiment at reasonable nightly price
    const valueScore = Number(
      (((weightedCompound + 1) / 2) * 100 / Math.max(0.8, avgPrice / 150)).toFixed(1)
    );

    rawBands.push({
      id: def.id,
      label: def.label,
      minPrice: def.minPrice,
      maxPrice: def.maxPrice,
      listingCount: members.length,
      reviewCount,
      avgCompound: Number(weightedCompound.toFixed(3)),
      avgRating,
      positivePct: Math.round(posWeighted),
      valueScore,
      isSweetSpot: false,
    });
  }

  let bestIdx = -1;
  let bestComposite = -Infinity;
  rawBands.forEach((b, idx) => {
    const score = b.avgCompound >= thresholds.positive ? b.valueScore + 8 : b.valueScore;
    if (score > bestComposite) {
      bestComposite = score;
      bestIdx = idx;
    }
  });
  if (bestIdx >= 0) rawBands[bestIdx].isSweetSpot = true;

  // Pearson correlation + elasticity slope (compound per +$100/night)
  let elasticitySlope: number | null = null;
  let pearsonR: number | null = null;
  if (priced.length >= 3) {
    const xs = priced.map((l) => (l.nightlyPrice ?? 0) / 100);
    const ys = priced.map((l) => l.avgCompound);
    const n = xs.length;
    const xMean = xs.reduce((a, b) => a + b, 0) / n;
    const yMean = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let denX = 0;
    let denY = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - xMean;
      const dy = ys[i] - yMean;
      num += dx * dy;
      denX += dx * dx;
      denY += dy * dy;
    }
    if (denX > 0) {
      elasticitySlope = Number((num / denX).toFixed(3));
    }
    if (denX > 0 && denY > 0) {
      pearsonR = Number((num / Math.sqrt(denX * denY)).toFixed(3));
    }
  }

  return {
    bands: rawBands,
    sweetSpot: bestIdx >= 0 ? rawBands[bestIdx] : null,
    elasticitySlope,
    pearsonR,
    pricedListingCount: priced.length,
  };
}

const TOPIC_FIX_ADVICE: Record<string, string> = {
  noise: 'Add white-noise units, acoustic door seals, or updated quiet-hours arrival notes.',
  cleanliness: 'Run a photo-verified deep-clean turnover checklist focusing on bathrooms and linens.',
  checkin: 'Simplify smart-lock instructions with photos and backup lockbox access.',
  location: 'Highlight transit, parking options, and walking shortcuts in the welcome guide.',
  amenities: 'Audit Wi-Fi speed, mattress firmness, kitchen basics, and HVAC comfort.',
  host: 'Send a proactive 12-hour post-check-in message to catch small issues early.',
  value: 'Review nightly rate alignment vs. neighborhood baseline or bundle small welcome perks.',
};

/**
 * Generates an automated Top 3 Wins & Top 3 Fixes checklist for a single listing.
 */
export function computeListingActionChecklist(
  listing: ListingMetrics,
  topicDefinitions: TopicDefinition[],
  thresholds: SentimentThresholds
): ListingActionChecklist {
  const topicEntries = topicDefinitions
    .map((def) => {
      const stats = listing.topicScores[def.key];
      return {
        key: def.key,
        label: def.label,
        count: stats?.count ?? 0,
        avg: stats?.avgCompound ?? null,
        posPct: stats?.positivePct ?? 0,
      };
    })
    .filter((t) => t.count > 0 && t.avg !== null);

  const wins: ActionChecklistItem[] = [];
  const fixes: ActionChecklistItem[] = [];

  const strongest = [...topicEntries]
    .filter((t) => (t.avg ?? 0) >= thresholds.positive)
    .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0) || b.count - a.count)
    .slice(0, 3);

  for (const t of strongest) {
    wins.push({
      id: `win-${t.key}`,
      kind: 'win',
      title: `Feature ${t.label.toLowerCase()} in listing headline`,
      detail: `${t.posPct}% positive sentiment across ${t.count} mention${t.count === 1 ? '' : 's'}.`,
      metric: `${(t.avg ?? 0) >= 0 ? '+' : ''}${(t.avg ?? 0).toFixed(2)}`,
    });
  }

  if (wins.length < 3 && listing.positivePct >= 65) {
    wins.push({
      id: 'win-positive-share',
      kind: 'win',
      title: 'Maintain high guest satisfaction momentum',
      detail: `${listing.positivePct}% of reviews score positive—reuse guest praise lines in marketing.`,
      metric: `${listing.positivePct}% pos`,
    });
  }

  if (wins.length < 3 && listing.avgRating !== null && listing.avgRating >= 4.7) {
    wins.push({
      id: 'win-rating',
      kind: 'win',
      title: 'Leverage Superhost-tier star consistency',
      detail: `Average rating of ${listing.avgRating.toFixed(2)}★ gives strong pricing confidence.`,
      metric: `${listing.avgRating.toFixed(2)}★`,
    });
  }

  if (wins.length === 0) {
    wins.push({
      id: 'win-baseline',
      kind: 'win',
      title: 'Baseline review volume established',
      detail: `${listing.reviewCount} guest review${listing.reviewCount === 1 ? '' : 's'} captured for benchmarking.`,
      metric: `${listing.reviewCount} rev`,
    });
  }

  const weakest = [...topicEntries]
    .filter((t) => (t.avg ?? 0) < thresholds.positive)
    .sort((a, b) => (a.avg ?? 0) - (b.avg ?? 0) || b.count - a.count)
    .slice(0, 3);

  for (const t of weakest) {
    const score = t.avg ?? 0;
    fixes.push({
      id: `fix-${t.key}`,
      kind: 'fix',
      title: `Address ${t.label.toLowerCase()} friction`,
      detail:
        TOPIC_FIX_ADVICE[t.key] ??
        `Audit recent ${t.label.toLowerCase()} mentions across ${t.count} review${t.count === 1 ? '' : 's'} and log a targeted upgrade.`,
      metric: `${score >= 0 ? '+' : ''}${score.toFixed(2)}`,
      priority: score <= thresholds.negative ? 'high' : 'medium',
    });
  }

  if (fixes.length < 3 && listing.negativePct > 15) {
    fixes.push({
      id: 'fix-neg-share',
      kind: 'fix',
      title: 'Lower negative review share below 15%',
      detail: `${listing.negativePct}% of reviews currently score negative—flag recurring complaints in Triage.`,
      metric: `${listing.negativePct}% neg`,
      priority: 'high',
    });
  }

  if (fixes.length < 3 && listing.neutralPct > 30) {
    fixes.push({
      id: 'fix-neutral-lift',
      kind: 'fix',
      title: 'Convert lukewarm neutral stays into 5★ praise',
      detail: `${listing.neutralPct}% neutral share suggests minor polish (welcome note, faster comms) can lift scores.`,
      metric: `${listing.neutralPct}% neu`,
      priority: 'medium',
    });
  }

  if (fixes.length === 0) {
    fixes.push({
      id: 'fix-monitor',
      kind: 'fix',
      title: 'Keep monitoring seasonal check-in notes',
      detail: 'No major topic deficits detected right now. Re-check after peak summer stays.',
      priority: 'medium',
    });
  }

  return {
    wins: wins.slice(0, 3),
    fixes: fixes.slice(0, 3),
  };
}

/**
 * Computes host reply SLA metrics and Kanban workflow distribution.
 */
export function computeResponseSlaMetrics(
  reviews: ReviewRecord[],
  annotations: Record<string, ReviewAnnotation>,
  targetDays = 3
): ResponseSlaSummary {
  let totalTracked = 0;
  let repliedCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let onTimeCount = 0;
  let responseSumDays = 0;
  const byStatus = { open: 0, working: 0, resolved: 0 };

  for (const r of reviews) {
    const ann = annotations[String(r.id)];
    if (!ann) continue;
    const tags = ann.tags ?? [];
    const isFollowUp = tags.includes('Follow-up');
    const isResolved = tags.includes('Resolved') || ann.workflowStatus === 'resolved';
    const isWorking = ann.workflowStatus === 'working' && !isResolved;
    const isTracked = isFollowUp || isResolved || isWorking || Boolean(ann.starred) || Boolean(ann.repliedAt);
    if (!isTracked) continue;

    totalTracked += 1;
    if (isResolved) byStatus.resolved += 1;
    else if (isWorking) byStatus.working += 1;
    else byStatus.open += 1;

    const startStr = ann.followUpSince ?? r.date;
    const startMs = startStr ? Date.parse(startStr) : NaN;

    if (ann.repliedAt) {
      repliedCount += 1;
      const replyMs = Date.parse(ann.repliedAt);
      if (!Number.isNaN(startMs) && !Number.isNaN(replyMs)) {
        const days = Math.max(0, Math.round((replyMs - startMs) / 86400000));
        responseSumDays += days;
        if (days <= targetDays) onTimeCount += 1;
      } else {
        onTimeCount += 1;
      }
    } else if (!isResolved) {
      pendingCount += 1;
      if (!Number.isNaN(startMs)) {
        const ageDays = Math.max(0, Math.floor((Date.now() - startMs) / 86400000));
        if (ageDays > targetDays) overdueCount += 1;
      }
    }
  }

  return {
    totalTracked,
    repliedCount,
    pendingCount,
    avgResponseDays: repliedCount > 0 ? Number((responseSumDays / repliedCount).toFixed(1)) : null,
    onTimePct: repliedCount > 0 ? Math.round((onTimeCount / repliedCount) * 100) : null,
    targetDays,
    overdueCount,
    byStatus,
  };
}

/**
 * Formats topic scores (0..100 normalized scale) for a Recharts RadarChart
 * comparing the top selected neighborhoods.
 */
export function computeNeighborhoodRadarSeries(
  neighborhoods: NeighborhoodMetrics[],
  topicDefinitions: TopicDefinition[],
  selectedNames: string[]
): Array<Record<string, string | number>> {
  const active = neighborhoods.filter((n) => selectedNames.includes(n.neighborhood));
  return topicDefinitions.slice(0, 7).map((topic) => {
    const row: Record<string, string | number> = {
      topic: topic.label,
    };
    for (const hood of active) {
      const stats = hood.topicScores[topic.key];
      // Map [-1, +1] compound to [0, 100] score for intuitive radar reading
      const normalized =
        stats && stats.avgCompound !== null
          ? Math.round(((stats.avgCompound + 1) / 2) * 100)
          : 50;
      row[hood.neighborhood] = normalized;
    }
    return row;
  });
}

/**
 * Generates Month × Weekday density cells to plan seasonal staffing and check-in load.
 */
export function computeCalendarLoadHeatmap(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds
): { months: Array<{ key: string; label: string }>; cells: CalendarLoadCell[]; maxCount: number } {
  const buckets = new Map<string, { count: number; sum: number; neg: number }>();
  const monthSet = new Set<string>();

  for (const r of reviews) {
    if (!r.date) continue;
    const d = new Date(`${r.date.slice(0, 10)}T12:00:00`);
    if (Number.isNaN(d.getTime())) continue;
    const monthKey = r.date.slice(0, 7);
    monthSet.add(monthKey);
    const weekday = d.getDay();
    const cellKey = `${monthKey}|${weekday}`;
    const cur = buckets.get(cellKey) ?? { count: 0, sum: 0, neg: 0 };
    cur.count += 1;
    cur.sum += r.compound;
    if (r.compound <= thresholds.negative || r.sentiment === 'negative') cur.neg += 1;
    buckets.set(cellKey, cur);
  }

  const sortedMonths = Array.from(monthSet).sort().slice(-12);
  const months = sortedMonths.map((key) => ({ key, label: formatMonthLabel(key) }));

  const cells: CalendarLoadCell[] = [];
  let maxCount = 0;

  for (const m of months) {
    for (let weekday = 0; weekday < 7; weekday++) {
      const bucket = buckets.get(`${m.key}|${weekday}`);
      const count = bucket?.count ?? 0;
      if (count > maxCount) maxCount = count;
      cells.push({
        month: m.key,
        monthLabel: m.label,
        weekday,
        count,
        avgCompound: bucket && count > 0 ? Number((bucket.sum / count).toFixed(3)) : null,
        negativeCount: bucket?.neg ?? 0,
      });
    }
  }

  return { months, cells, maxCount };
}

/**
 * Merges monthly review activity and logged interventions onto a single timeline.
 */
export function computeActivityTimeline(
  reviews: ReviewRecord[],
  interventions: InterventionEntry[]
): ActivityTimelinePoint[] {
  const byMonth = new Map<string, { count: number; sum: number; interventions: InterventionEntry[] }>();

  for (const r of reviews) {
    if (!r.date || r.date.length < 7) continue;
    const mk = r.date.slice(0, 7);
    const cur = byMonth.get(mk) ?? { count: 0, sum: 0, interventions: [] };
    cur.count += 1;
    cur.sum += r.compound;
    byMonth.set(mk, cur);
  }

  for (const item of interventions) {
    if (!item.date || item.date.length < 7) continue;
    const mk = item.date.slice(0, 7);
    const cur = byMonth.get(mk) ?? { count: 0, sum: 0, interventions: [] };
    cur.interventions.push(item);
    byMonth.set(mk, cur);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      count: data.count,
      avgCompound: data.count > 0 ? Number((data.sum / data.count).toFixed(3)) : 0,
      interventions: data.interventions,
    }));
}

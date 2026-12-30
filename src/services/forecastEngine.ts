import {
  ChangePointResult,
  ForecastPoint,
  HostMetric,
  HostPortfolioRow,
  InterventionEntry,
  ListingGoals,
  ListingMetrics,
  MomentumPoint,
  MonthlyTrendPoint,
  ReviewAnnotation,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
} from '../types';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function addMonths(monthStr: string, delta: number): { month: string; label: string } {
  const [yStr, mStr] = monthStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m)) {
    return { month: monthStr, label: monthStr };
  }
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const padded = String(nm + 1).padStart(2, '0');
  return {
    month: `${ny}-${padded}`,
    label: `${MONTH_NAMES[nm]} ${String(ny).slice(2)}`,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Projects 3 future months using weighted linear regression over historical
 * monthly averages, with a ±1 residual standard deviation range band.
 */
export function computeTrendForecast(
  points: MonthlyTrendPoint[],
  horizon = 3
): ForecastPoint[] {
  if (points.length < 3) return [];

  const n = points.length;
  // Slightly weight recent months higher
  const weights = points.map((_, i) => 1 + i / n);
  const wSum = weights.reduce((a, b) => a + b, 0);
  const xBar = points.reduce((s, _, i) => s + weights[i] * i, 0) / wSum;
  const yBar = points.reduce((s, p, i) => s + weights[i] * p.avgCompound, 0) / wSum;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += weights[i] * (i - xBar) * (points[i].avgCompound - yBar);
    den += weights[i] * Math.pow(i - xBar, 2);
  }
  const slope = den > 0 ? clamp(num / den, -0.18, 0.18) : 0;
  const intercept = yBar - slope * xBar;

  const residuals = points.map((p, i) => p.avgCompound - (intercept + slope * i));
  const variance = residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, n - 1);
  const stdErr = Math.max(0.06, Math.sqrt(variance));

  const lastMonth = points[n - 1].month;
  const forecasts: ForecastPoint[] = [];

  for (let step = 1; step <= horizon; step++) {
    const x = n - 1 + step;
    const pred = clamp(intercept + slope * x, -0.95, 0.95);
    const band = stdErr * (1 + (step - 1) * 0.25);
    const { month, label } = addMonths(lastMonth, step);
    forecasts.push({
      month,
      label: `${label}*`,
      forecast: Number(pred.toFixed(3)),
      upper: Number(clamp(pred + band, -1, 1).toFixed(3)),
      lower: Number(clamp(pred - band, -1, 1).toFixed(3)),
    });
  }

  return forecasts;
}

/**
 * Finds the sharpest regime shift (split month) in monthly sentiment where the
 * absolute difference between pre-split mean and post-split mean is maximized.
 */
export function detectChangePoint(points: MonthlyTrendPoint[]): ChangePointResult | null {
  if (points.length < 4) return null;

  let best: ChangePointResult | null = null;
  let bestScore = 0;

  for (let split = 2; split <= points.length - 2; split++) {
    const before = points.slice(0, split);
    const after = points.slice(split);
    const beforeMean = before.reduce((s, p) => s + p.avgCompound, 0) / before.length;
    const afterMean = after.reduce((s, p) => s + p.avgCompound, 0) / after.length;
    const delta = afterMean - beforeMean;
    const absDelta = Math.abs(delta);
    if (absDelta > bestScore && absDelta >= 0.08) {
      bestScore = absDelta;
      best = {
        month: points[split].month,
        label: points[split].label,
        beforeMean: Number(beforeMean.toFixed(3)),
        afterMean: Number(afterMean.toFixed(3)),
        delta: Number(delta.toFixed(3)),
        beforeCount: before.reduce((s, p) => s + p.count, 0),
        afterCount: after.reduce((s, p) => s + p.count, 0),
      };
    }
  }

  return best;
}

/**
 * Plots each listing on Current Mean Sentiment (Y) vs Momentum Delta (X: second half - first half).
 */
export function computeMomentumMatrix(
  listings: ListingMetrics[],
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds
): MomentumPoint[] {
  const byListing = new Map<string, ReviewRecord[]>();
  for (const r of reviews) {
    const arr = byListing.get(r.listingId) ?? [];
    arr.push(r);
    byListing.set(r.listingId, arr);
  }

  const benchmark = thresholds.positive;

  return listings
    .map((l) => {
      const lReviews = (byListing.get(l.listingId) ?? []).sort((a, b) =>
        (a.date ?? '').localeCompare(b.date ?? '')
      );
      let momentum = 0;
      if (lReviews.length >= 2) {
        const mid = Math.floor(lReviews.length / 2);
        const first = lReviews.slice(0, mid);
        const second = lReviews.slice(mid);
        const firstMean = first.reduce((s, r) => s + r.compound, 0) / first.length;
        const secondMean = second.reduce((s, r) => s + r.compound, 0) / second.length;
        momentum = Number((secondMean - firstMean).toFixed(3));
      }

      const isHigh = l.avgCompound >= benchmark;
      const isUp = momentum >= 0;
      const quadrant: MomentumPoint['quadrant'] =
        isHigh && isUp ? 'star' : !isHigh && isUp ? 'rising' : isHigh && !isUp ? 'watch' : 'at_risk';

      return {
        listingId: l.listingId,
        title: l.title,
        neighborhood: l.neighborhood ?? 'Unknown',
        avgCompound: l.avgCompound,
        momentum,
        reviewCount: l.reviewCount,
        quadrant,
      };
    })
    .sort((a, b) => b.reviewCount - a.reviewCount);
}

export interface InterventionImpactResult {
  beforeCount: number;
  afterCount: number;
  beforeCompound: number | null;
  afterCompound: number | null;
  compoundDelta: number | null;
  beforePositivePct: number | null;
  afterPositivePct: number | null;
  positiveDelta: number | null;
  beforeRating: number | null;
  afterRating: number | null;
  ratingDelta: number | null;
}

export function computeInterventionImpact(
  intervention: InterventionEntry,
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds
): InterventionImpactResult {
  const scope =
    intervention.listingId && intervention.listingId !== 'all'
      ? reviews.filter((r) => r.listingId === intervention.listingId)
      : reviews;

  const dated = scope.filter((r) => Boolean(r.date));
  const before = dated.filter((r) => (r.date ?? '').slice(0, 10) < intervention.date);
  const after = dated.filter((r) => (r.date ?? '').slice(0, 10) >= intervention.date);

  const stats = (arr: ReviewRecord[]) => {
    if (arr.length === 0) return { compound: null, posPct: null, rating: null };
    const compound = Number((arr.reduce((s, r) => s + r.compound, 0) / arr.length).toFixed(3));
    const posPct = Math.round(
      (arr.filter((r) => r.sentiment === 'positive' || r.compound > thresholds.positive).length /
        arr.length) *
        100
    );
    const rated = arr.filter((r) => typeof r.rating === 'number');
    const rating =
      rated.length > 0
        ? Number((rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length).toFixed(2))
        : null;
    return { compound, posPct, rating };
  };

  const b = stats(before);
  const a = stats(after);

  return {
    beforeCount: before.length,
    afterCount: after.length,
    beforeCompound: b.compound,
    afterCompound: a.compound,
    compoundDelta:
      b.compound !== null && a.compound !== null
        ? Number((a.compound - b.compound).toFixed(3))
        : null,
    beforePositivePct: b.posPct,
    afterPositivePct: a.posPct,
    positiveDelta:
      b.posPct !== null && a.posPct !== null ? a.posPct - b.posPct : null,
    beforeRating: b.rating,
    afterRating: a.rating,
    ratingDelta:
      b.rating !== null && a.rating !== null ? Number((a.rating - b.rating).toFixed(2)) : null,
  };
}

/**
 * Aggregates host-level portfolio metrics including SLA pass/miss counts,
 * open Follow-ups, and worst scoring topic.
 */
export function computeHostPortfolio(
  hosts: HostMetric[],
  listings: ListingMetrics[],
  reviews: ReviewRecord[],
  goals: ListingGoals,
  annotations: Record<string, ReviewAnnotation>,
  topicDefinitions: TopicDefinition[]
): HostPortfolioRow[] {
  const topicLabelMap: Record<string, string> = {};
  for (const t of topicDefinitions) topicLabelMap[t.key] = t.label;

  const listingMap = new Map<string, ListingMetrics>();
  for (const l of listings) listingMap.set(l.listingId, l);

  return hosts
    .map((h) => {
      const hListings = h.listingIds
        .map((id) => listingMap.get(id))
        .filter((x): x is ListingMetrics => Boolean(x));

      let passCount = 0;
      let missCount = 0;
      for (const l of hListings) {
        const meetsCompound = l.avgCompound >= goals.minAvgCompound;
        const meetsRating = l.avgRating === null || l.avgRating >= goals.minAvgRating;
        const meetsNeg = l.negativePct <= goals.maxNegativePct;
        const meetsPos = l.positivePct >= goals.minPositivePct;
        if (meetsCompound && meetsRating && meetsNeg && meetsPos) {
          passCount += 1;
        } else {
          missCount += 1;
        }
      }

      const hReviews = reviews.filter((r) => h.listingIds.includes(r.listingId));
      let openFollowUps = 0;
      const topicBuckets = new Map<string, { sum: number; count: number }>();
      for (const r of hReviews) {
        const ann = annotations[String(r.id)];
        const tags = ann?.tags ?? [];
        if (tags.includes('Follow-up') && !tags.includes('Resolved')) {
          openFollowUps += 1;
        }
        for (const tk of r.topics) {
          const cur = topicBuckets.get(tk) ?? { sum: 0, count: 0 };
          cur.sum += r.compound;
          cur.count += 1;
          topicBuckets.set(tk, cur);
        }
      }

      let worstTopic = '—';
      let worstAvg = Infinity;
      for (const [tk, b] of topicBuckets.entries()) {
        const avg = b.sum / b.count;
        if (avg < worstAvg) {
          worstAvg = avg;
          worstTopic = topicLabelMap[tk] ?? tk;
        }
      }

      return {
        hostName: h.hostName,
        listingCount: h.listingCount,
        reviewCount: h.reviewCount,
        avgCompound: h.avgCompound,
        avgRating: h.avgRating,
        positivePct: h.positivePct,
        passCount,
        missCount,
        openFollowUps,
        worstTopic,
      };
    })
    .sort((a, b) => b.missCount - a.missCount || b.openFollowUps - a.openFollowUps || b.reviewCount - a.reviewCount);
}

/**
 * Returns number of days a Follow-up review has remained open.
 */
export function computeFollowUpAgingDays(
  review: ReviewRecord,
  annotation?: ReviewAnnotation
): number | null {
  const tags = annotation?.tags ?? [];
  if (!tags.includes('Follow-up') || tags.includes('Resolved')) return null;

  const refDateStr = annotation?.followUpSince ?? review.date;
  if (!refDateStr) return 0;
  const parsed = Date.parse(refDateStr);
  if (Number.isNaN(parsed)) return 0;
  const diffMs = Date.now() - parsed;
  return Math.max(0, Math.floor(diffMs / 86400000));
}

import {
  DataHealthIssue,
  DriverLiftItem,
  ExecutiveTakeaway,
  HistogramBin,
  HostMetric,
  ListingBaselineDeltas,
  ListingMeta,
  ListingMetrics,
  ListingScorecard,
  MismatchReview,
  MonthlyTrendPoint,
  NeighborhoodMetrics,
  NeighborhoodSparklineItem,
  PeriodBucketMetric,
  PeriodComparisonResult,
  PhraseContrastItem,
  RatingDistributionPoint,
  RawReviewRecord,
  ReviewRecord,
  RoomTypeMetric,
  SentimentCategory,
  SentimentOverview,
  SentimentThresholds,
  SummaryStats,
  TopicCoOccurrenceCell,
  TopicCoOccurrenceMatrix,
  TopicDefinition,
  TopicInsight,
  TopicKey,
  WordFrequency,
} from '../types';
import {
  DEFAULT_THRESHOLDS,
  getSentimentCategory,
  scoreRawText,
} from './vaderSentiment';

export const DEFAULT_TOPIC_DEFINITIONS: TopicDefinition[] = [
  {
    key: 'location',
    label: 'Location',
    description: 'Walkability, transit access, views, and neighborhood feel',
    terms: [
      'location', 'walk', 'walkable', 'walking', 'downtown', 'neighborhood',
      'nearby', 'close', 'market', 'bus', 'rail', 'transit', 'view', 'views',
      'central', 'beach', 'waterfront', 'park', 'ferry', 'restaurants', 'cafes',
      'coffee', 'shops', 'access', 'minutes', 'blocks', 'mile', 'locks', 'canal',
      'lake', 'space needle', 'puget sound', 'stadium', 'campus', 'brewery',
      'breweries', 'bakeries', 'groceries', 'bakery', 'trail',
    ],
  },
  {
    key: 'cleanliness',
    label: 'Cleanliness',
    description: 'Spotlessness, linens, bathroom condition, and upkeep',
    terms: [
      'clean', 'spotless', 'tidy', 'dirty', 'dust', 'dusty', 'stain', 'stains',
      'smell', 'smelled', 'odor', 'fresh', 'towels', 'sheets', 'linen', 'linens',
      'bathroom', 'shower', 'kitchen', 'neat', 'filthy', 'mold', 'hair',
      'immaculate', 'well-kept', 'kept', 'maintained', 'grime', 'scrub', 'messy',
      'unclean', 'sanitary', 'spic', 'sparkling', 'dishwasher', 'laundry',
    ],
  },
  {
    key: 'host',
    label: 'Host',
    description: 'Communication, check-in clarity, warmth, and local tips',
    terms: [
      'host', 'hosts', 'responsive', 'friendly', 'helpful', 'kind', 'welcome',
      'welcoming', 'communication', 'check-in', 'checkin', 'instructions',
      'tips', 'recommendations', 'gracious', 'accommodating', 'rude', 'ignored',
      'replied', 'reply', 'hospitality', 'thoughtful', 'attentive', 'vouchers',
      'lockbox', 'key', 'fob', 'greeting', 'welcomed', 'unresponsive', 'late',
    ],
  },
  {
    key: 'noise',
    label: 'Noise',
    description: 'Street traffic, nightlife, quiet sleep, and soundproofing',
    terms: [
      'noise', 'noisy', 'quiet', 'loud', 'sound', 'earplugs', 'traffic',
      'construction', 'street', 'bars', 'trucks', 'sirens', 'walls', 'sleep',
      'peaceful', 'silent', 'barking', 'party', 'music', 'creak', 'squeak',
      'squeaky', 'tranquil', 'calm', 'bustling', 'footstep', 'footsteps',
      'upstairs', 'honking', 'train', 'rowdy', 'humming',
    ],
  },
];

// Kept for convenience where default list is referenced directly
export const TOPIC_DEFINITIONS = DEFAULT_TOPIC_DEFINITIONS;

export const DEFAULT_STOPWORDS = new Set([
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
  'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers',
  'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
  'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are',
  'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
  'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until',
  'while', 'of', 'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into',
  'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
  'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here',
  'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
  'than', 'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now',
  'd', 'll', 'm', 'o', 're', 've', 'y', 'ain', 'aren', 'couldn', 'didn', 'doesn',
  'hadn', 'hasn', 'haven', 'isn', 'ma', 'mightn', 'mustn', 'needn', 'shan', 'shouldn',
  'wasn', 'weren', 'won', 'wouldn', 'like', 'get', 'one', 'would', 'also', 'much',
  'even', 'really', 'think', 'know', 'going', 'got', 'see', 'make', 'well', 'way',
  'back', 'still', 'always', 'made', 'took', 'could', 'bit', 'day', 'days', 'two',
  'three', 'next', 'every', 'ever', 'though', 'didn', 'was', 'had', 'were', 'said',
]);

const wordScoreCache = new Map<string, number>();

export function resetWordScoreCache(): void {
  wordScoreCache.clear();
}

export function getCachedWordPolarity(word: string): number {
  const key = word.toLowerCase();
  if (wordScoreCache.has(key)) return wordScoreCache.get(key)!;
  const score = scoreRawText(key).compound;
  wordScoreCache.set(key, score);
  return score;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function commentMatchesTerm(lowerComment: string, term: string): boolean {
  const normalized = term.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized.includes(' ') || normalized.includes('-')) {
    return lowerComment.includes(normalized);
  }
  const regex = new RegExp(`\\b${escapeRegExp(normalized)}\\b`, 'i');
  return regex.test(lowerComment);
}

export function detectTopicsForComment(
  comment: string,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): TopicKey[] {
  const lower = comment.toLowerCase();
  const matched: TopicKey[] = [];

  for (const def of topicDefinitions) {
    if (def.terms.some((term) => commentMatchesTerm(lower, term))) {
      matched.push(def.key);
    }
  }

  return matched;
}

/**
 * Enriches raw review items with VADER polarity scores and topic tags
 */
export function enrichRawReviews(
  raw: RawReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): ReviewRecord[] {
  return raw.map((item) => {
    const scores = scoreRawText(item.comment);
    return {
      ...item,
      positive: scores.pos,
      neutral: scores.neu,
      negative: scores.neg,
      compound: scores.compound,
      sentiment: getSentimentCategory(scores.compound, thresholds),
      topics: detectTopicsForComment(item.comment, topicDefinitions),
    };
  });
}

/**
 * Re-classifies already-scored reviews when thresholds or topic definitions change
 * without re-running VADER tokenization on full review bodies.
 */
export function applyThresholds(
  reviews: Array<Omit<ReviewRecord, 'sentiment' | 'topics'> & { topics?: TopicKey[] }>,
  thresholds: SentimentThresholds,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS,
  redetectTopics = false
): ReviewRecord[] {
  return reviews.map((r) => ({
    ...r,
    sentiment: getSentimentCategory(r.compound, thresholds),
    topics:
      redetectTopics || !r.topics
        ? detectTopicsForComment(r.comment, topicDefinitions)
        : r.topics,
  }));
}

export interface HighlightToken {
  text: string;
  polarity: 'positive' | 'negative' | 'neutral';
  score: number;
  topics: string[];
}

/**
 * Splits a review into safe structured tokens for JSX inline highlighting of
 * VADER-loaded words and matched hospitality topic terms.
 */
export function buildHighlightTokens(
  comment: string,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): HighlightToken[] {
  const termToTopics = new Map<string, string[]>();
  for (const def of topicDefinitions) {
    for (const term of def.terms) {
      const normalized = term.trim().toLowerCase();
      if (!normalized || normalized.includes(' ')) continue;
      const existing = termToTopics.get(normalized) ?? [];
      if (!existing.includes(def.label)) {
        existing.push(def.label);
        termToTopics.set(normalized, existing);
      }
    }
  }

  const parts = comment.split(/([A-Za-z0-9'-]+)/);
  return parts.map((segment) => {
    if (!segment || !/^[A-Za-z0-9'-]+$/.test(segment)) {
      return { text: segment, polarity: 'neutral', score: 0, topics: [] };
    }
    const clean = segment.toLowerCase().replace(/^['-]+|['-]+$/g, '');
    if (clean.length < 2) {
      return { text: segment, polarity: 'neutral', score: 0, topics: [] };
    }
    const score = getCachedWordPolarity(clean);
    const polarity: HighlightToken['polarity'] =
      score >= 0.25 ? 'positive' : score <= -0.25 ? 'negative' : 'neutral';
    const topics = termToTopics.get(clean) ?? [];
    return { text: segment, polarity, score, topics };
  });
}

/**
 * Computes word frequencies across a set of reviews, tracking each term's
 * average review compound score and its own lexical polarity.
 */
export function computeWordFrequencies(
  reviews: ReviewRecord[],
  options: {
    stopwords?: Set<string>;
    minWordLength?: number;
    maxWords?: number;
    filterSentiment?: 'all' | SentimentCategory;
    thresholds?: SentimentThresholds;
  } = {}
): WordFrequency[] {
  const stopwords = options.stopwords ?? DEFAULT_STOPWORDS;
  const minLength = options.minWordLength ?? 3;
  const maxWords = options.maxWords ?? 80;
  const thresholds = options.thresholds ?? DEFAULT_THRESHOLDS;

  const stats: Record<string, { count: number; compoundSum: number }> = {};

  const filtered =
    options.filterSentiment && options.filterSentiment !== 'all'
      ? reviews.filter((r) => r.sentiment === options.filterSentiment)
      : reviews;

  for (const review of filtered) {
    const cleanText = review.comment
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[^a-z0-9'\s-]/g, ' ');

    const tokens = cleanText.split(/\s+/);
    const seenInReview = new Set<string>();

    for (const rawWord of tokens) {
      const word = rawWord.replace(/^['-]+|['-]+$/g, '');
      if (word.length >= minLength && !stopwords.has(word) && !/^\d+$/.test(word)) {
        if (!stats[word]) {
          stats[word] = { count: 0, compoundSum: 0 };
        }
        stats[word].count += 1;
        if (!seenInReview.has(word)) {
          stats[word].compoundSum += review.compound;
          seenInReview.add(word);
        }
      }
    }
  }

  return Object.entries(stats)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, maxWords)
    .map(([text, data]) => {
      const lexical = getCachedWordPolarity(text);
      const avgReviewCompound = Number((data.compoundSum / Math.max(1, data.count)).toFixed(3));
      const effectiveScore = lexical !== 0 ? lexical : avgReviewCompound;
      return {
        text,
        count: data.count,
        avgReviewCompound,
        sentimentScore: effectiveScore,
        sentiment: getSentimentCategory(effectiveScore, thresholds),
      };
    });
}

/**
 * Computes hospitality topic insights for any configured list of topic definitions
 */
export function computeTopicInsights(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): TopicInsight[] {
  const totalReviews = reviews.length;

  return topicDefinitions.map((def) => {
    const matching = reviews.filter((r) => r.topics.includes(def.key));
    const count = matching.length;

    let posCount = 0;
    let neuCount = 0;
    let negCount = 0;
    let sumCompound = 0;
    const termHits: Record<string, number> = {};

    for (const r of matching) {
      const cat = getSentimentCategory(r.compound, thresholds);
      if (cat === 'positive') posCount += 1;
      else if (cat === 'negative') negCount += 1;
      else neuCount += 1;
      sumCompound += r.compound;

      const lower = r.comment.toLowerCase();
      for (const term of def.terms) {
        if (commentMatchesTerm(lower, term)) {
          termHits[term] = (termHits[term] || 0) + 1;
        }
      }
    }

    const sortedByScore = [...matching].sort((a, b) => b.compound - a.compound);
    const samplePositive = sortedByScore[0]?.comment ?? null;
    const lowest = sortedByScore[sortedByScore.length - 1];
    const sampleCritical =
      lowest && lowest.id !== sortedByScore[0]?.id ? lowest.comment : null;

    const matchedTerms = Object.entries(termHits)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term, termCount]) => ({ term, count: termCount }));

    return {
      key: def.key,
      label: def.label,
      description: def.description,
      isCustom: def.isCustom,
      mentionCount: count,
      mentionPct: totalReviews > 0 ? Number(((count / totalReviews) * 100).toFixed(1)) : 0,
      avgCompound: count > 0 ? Number((sumCompound / count).toFixed(3)) : 0,
      positiveCount: posCount,
      neutralCount: neuCount,
      negativeCount: negCount,
      positivePct: count > 0 ? Number(((posCount / count) * 100).toFixed(1)) : 0,
      neutralPct: count > 0 ? Number(((neuCount / count) * 100).toFixed(1)) : 0,
      negativePct: count > 0 ? Number(((negCount / count) * 100).toFixed(1)) : 0,
      samplePositive,
      sampleCritical,
      matchedTerms,
    };
  });
}

/**
 * Computes monthly volume, sentiment, and rating trend points from dated reviews
 */
export function computeMonthlyTrends(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): MonthlyTrendPoint[] {
  const buckets = new Map<
    string,
    { count: number; compoundSum: number; ratingSum: number; ratingCount: number; pos: number; neu: number; neg: number }
  >();

  for (const r of reviews) {
    if (!r.date) continue;
    const match = r.date.match(/^(\d{4})-(\d{2})/);
    if (!match) continue;
    const month = `${match[1]}-${match[2]}`;
    const existing = buckets.get(month) ?? {
      count: 0,
      compoundSum: 0,
      ratingSum: 0,
      ratingCount: 0,
      pos: 0,
      neu: 0,
      neg: 0,
    };
    existing.count += 1;
    existing.compoundSum += r.compound;
    const cat = getSentimentCategory(r.compound, thresholds);
    if (cat === 'positive') existing.pos += 1;
    else if (cat === 'negative') existing.neg += 1;
    else existing.neu += 1;

    if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
      existing.ratingSum += r.rating;
      existing.ratingCount += 1;
    }
    buckets.set(month, existing);
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return Array.from(buckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, data]) => {
      const [y, m] = month.split('-');
      const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
      const label = `${monthNames[mIdx]} '${y.slice(2)}`;
      return {
        month,
        label,
        count: data.count,
        avgCompound: Number((data.compoundSum / data.count).toFixed(3)),
        avgRating: data.ratingCount > 0 ? Number((data.ratingSum / data.ratingCount).toFixed(2)) : null,
        positivePct: Number(((data.pos / data.count) * 100).toFixed(1)),
        neutralPct: Number(((data.neu / data.count) * 100).toFixed(1)),
        negativePct: Number(((data.neg / data.count) * 100).toFixed(1)),
      };
    });
}

/**
 * Surfaces reviews where numeric star rating sharply disagrees with text sentiment.
 */
export function computeRatingMismatches(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): MismatchReview[] {
  const results: MismatchReview[] = [];

  for (const r of reviews) {
    if (typeof r.rating !== 'number' || Number.isNaN(r.rating)) continue;
    // Normalized star score: 1 -> -1, 3 -> 0, 5 -> +1
    const normalizedRating = (r.rating - 3) / 2;
    const gap = Number(Math.abs(normalizedRating - r.compound).toFixed(3));

    const isHighStarLowText = r.rating >= 4 && r.compound <= Math.min(0.15, thresholds.positive - 0.15);
    const isLowStarHighText = r.rating <= 2 && r.compound >= Math.max(0.1, thresholds.negative + 0.45);

    if (isHighStarLowText || isLowStarHighText) {
      results.push({
        review: r,
        expectedSentiment: r.rating >= 4 ? 'positive' : r.rating <= 2 ? 'negative' : 'neutral',
        gap,
        mismatchType: isHighStarLowText ? 'rating_high_text_low' : 'rating_low_text_high',
      });
    }
  }

  return results.sort((a, b) => b.gap - a.gap);
}

/**
 * Bins compound polarity scores into 10 histogram intervals from -1.0 to +1.0
 */
export function computeHistogramBins(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): HistogramBin[] {
  const bins: HistogramBin[] = [];
  const step = 0.2;

  for (let i = 0; i < 10; i++) {
    const min = Number((-1 + i * step).toFixed(1));
    const max = Number((-1 + (i + 1) * step).toFixed(1));
    const midpoint = Number(((min + max) / 2).toFixed(2));
    const id = `${min}_${max}`;
    const shortLabel = `${min >= 0 ? `+${min.toFixed(1)}` : min.toFixed(1)}`;
    const label = `${min >= 0 ? `+${min.toFixed(1)}` : min.toFixed(1)} to ${
      max >= 0 ? `+${max.toFixed(1)}` : max.toFixed(1)
    }`;

    bins.push({
      id,
      label,
      shortLabel,
      min,
      max,
      count: 0,
      midpoint,
      sentiment: getSentimentCategory(midpoint, thresholds),
    });
  }

  for (const r of reviews) {
    const clamped = Math.max(-1, Math.min(1, r.compound));
    let idx = Math.floor((clamped + 1) / step);
    if (idx >= 10) idx = 9;
    if (idx < 0) idx = 0;
    bins[idx].count += 1;
  }

  return bins;
}

function buildTopicScoresForItems(
  items: ReviewRecord[],
  thresholds: SentimentThresholds,
  topicDefinitions: TopicDefinition[]
): Record<TopicKey, { count: number; avgCompound: number | null; positivePct: number }> {
  const topicScores: Record<TopicKey, { count: number; avgCompound: number | null; positivePct: number }> = {};

  for (const def of topicDefinitions) {
    const tItems = items.filter((r) => r.topics.includes(def.key));
    if (tItems.length === 0) {
      topicScores[def.key] = { count: 0, avgCompound: null, positivePct: 0 };
    } else {
      const tAvg = tItems.reduce((acc, cur) => acc + cur.compound, 0) / tItems.length;
      const tPos = tItems.filter(
        (r) => getSentimentCategory(r.compound, thresholds) === 'positive'
      ).length;
      topicScores[def.key] = {
        count: tItems.length,
        avgCompound: Number(tAvg.toFixed(3)),
        positivePct: Math.round((tPos / tItems.length) * 100),
      };
    }
  }

  return topicScores;
}

/**
 * Groups reviews by Listing ID and computes full comparative metrics
 */
export function computeListingMetrics(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta> = {},
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): ListingMetrics[] {
  const groups: Record<string, ReviewRecord[]> = {};

  for (const r of reviews) {
    if (!groups[r.listingId]) {
      groups[r.listingId] = [];
    }
    groups[r.listingId].push(r);
  }

  const results: ListingMetrics[] = Object.entries(groups).map(([listingId, items]) => {
    const total = items.length;
    let sumCompound = 0;
    let sumPos = 0;
    let sumNeu = 0;
    let sumNeg = 0;
    let posCount = 0;
    let neuCount = 0;
    let negCount = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    for (const r of items) {
      sumCompound += r.compound;
      sumPos += r.positive;
      sumNeu += r.neutral;
      sumNeg += r.negative;
      const cat = getSentimentCategory(r.compound, thresholds);
      if (cat === 'positive') posCount += 1;
      else if (cat === 'negative') negCount += 1;
      else neuCount += 1;

      if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
        ratingSum += r.rating;
        ratingCount += 1;
      }
    }

    const sortedByCompound = [...items].sort((a, b) => b.compound - a.compound);
    const topItem = sortedByCompound[0];
    const critItem = sortedByCompound[sortedByCompound.length - 1];

    const topKeywords = computeWordFrequencies(items, {
      maxWords: 6,
      thresholds,
    }).map((w) => ({ text: w.text, count: w.count }));

    const meta = listingMetaMap[listingId];
    const fallbackNeighborhood = items.find((i) => i.neighborhood)?.neighborhood;
    const fallbackPrice = items.find((i) => typeof i.nightlyPrice === 'number')?.nightlyPrice;

    return {
      listingId,
      title: meta?.title ?? listingId,
      neighborhood: meta?.neighborhood ?? fallbackNeighborhood,
      roomType: meta?.roomType,
      nightlyPrice: meta?.nightlyPrice ?? fallbackPrice,
      hostName: meta?.hostName,
      reviewCount: total,
      avgCompound: Number((sumCompound / total).toFixed(3)),
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      avgPos: Number((sumPos / total).toFixed(3)),
      avgNeu: Number((sumNeu / total).toFixed(3)),
      avgNeg: Number((sumNeg / total).toFixed(3)),
      positiveCount: posCount,
      neutralCount: neuCount,
      negativeCount: negCount,
      positivePct: Number(((posCount / total) * 100).toFixed(1)),
      neutralPct: Number(((neuCount / total) * 100).toFixed(1)),
      negativePct: Number(((negCount / total) * 100).toFixed(1)),
      topReview: topItem?.comment ?? '',
      topReviewScore: topItem?.compound ?? 0,
      criticalReview: critItem && critItem.id !== topItem?.id ? critItem.comment : '',
      criticalReviewScore: critItem?.compound ?? 0,
      topicScores: buildTopicScoresForItems(items, thresholds, topicDefinitions),
      topKeywords,
    };
  });

  return results.sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Aggregates reviews and listing metadata by neighborhood for rollup analysis
 */
export function computeNeighborhoodMetrics(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta> = {},
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): NeighborhoodMetrics[] {
  const groups = new Map<string, { items: ReviewRecord[]; listingIds: Set<string>; prices: Map<string, number> }>();

  for (const r of reviews) {
    const meta = listingMetaMap[r.listingId];
    const neighborhood = meta?.neighborhood ?? r.neighborhood;
    if (!neighborhood) continue;

    const bucket = groups.get(neighborhood) ?? {
      items: [],
      listingIds: new Set<string>(),
      prices: new Map<string, number>(),
    };
    bucket.items.push(r);
    bucket.listingIds.add(r.listingId);
    const price = meta?.nightlyPrice ?? r.nightlyPrice;
    if (typeof price === 'number' && !Number.isNaN(price) && price > 0) {
      bucket.prices.set(r.listingId, price);
    }
    groups.set(neighborhood, bucket);
  }

  return Array.from(groups.entries())
    .map(([neighborhood, bucket]) => {
      const { items, listingIds, prices } = bucket;
      const total = items.length;
      let sumCompound = 0;
      let posCount = 0;
      let neuCount = 0;
      let negCount = 0;
      let ratingSum = 0;
      let ratingCount = 0;

      for (const r of items) {
        sumCompound += r.compound;
        const cat = getSentimentCategory(r.compound, thresholds);
        if (cat === 'positive') posCount += 1;
        else if (cat === 'negative') negCount += 1;
        else neuCount += 1;

        if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
          ratingSum += r.rating;
          ratingCount += 1;
        }
      }

      const sortedByCompound = [...items].sort((a, b) => b.compound - a.compound);
      const topItem = sortedByCompound[0];
      const critItem = sortedByCompound[sortedByCompound.length - 1];
      const priceVals = Array.from(prices.values());
      const avgPrice =
        priceVals.length > 0
          ? Math.round(priceVals.reduce((a, b) => a + b, 0) / priceVals.length)
          : null;

      return {
        neighborhood,
        listingCount: listingIds.size,
        reviewCount: total,
        avgCompound: Number((sumCompound / total).toFixed(3)),
        avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
        avgPrice,
        positiveCount: posCount,
        neutralCount: neuCount,
        negativeCount: negCount,
        positivePct: Number(((posCount / total) * 100).toFixed(1)),
        neutralPct: Number(((neuCount / total) * 100).toFixed(1)),
        negativePct: Number(((negCount / total) * 100).toFixed(1)),
        topReview: topItem?.comment ?? '',
        topReviewScore: topItem?.compound ?? 0,
        criticalReview: critItem && critItem.id !== topItem?.id ? critItem.comment : '',
        criticalReviewScore: critItem?.compound ?? 0,
        topicScores: buildTopicScoresForItems(items, thresholds, topicDefinitions),
        topKeywords: computeWordFrequencies(items, {
          maxWords: 6,
          thresholds,
        }).map((w) => ({ text: w.text, count: w.count })),
      };
    })
    .sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Computes high-level overview metrics across the active review set
 */
export function computeSentimentOverview(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta> = {},
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  topicDefinitions: TopicDefinition[] = DEFAULT_TOPIC_DEFINITIONS
): SentimentOverview {
  const total = reviews.length;
  if (total === 0) {
    return {
      total: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      positivePct: 0,
      neutralPct: 0,
      negativePct: 0,
      avgCompound: 0,
      avgRating: null,
      ratedCount: 0,
      avgPos: 0,
      avgNeu: 0,
      avgNeg: 0,
      topListings: [],
    };
  }

  let posCount = 0;
  let neuCount = 0;
  let negCount = 0;
  let sumCompound = 0;
  let sumPos = 0;
  let sumNeu = 0;
  let sumNeg = 0;
  let ratingSum = 0;
  let ratedCount = 0;

  for (const r of reviews) {
    const cat = getSentimentCategory(r.compound, thresholds);
    if (cat === 'positive') posCount++;
    else if (cat === 'neutral') neuCount++;
    else if (cat === 'negative') negCount++;

    sumCompound += r.compound;
    sumPos += r.positive;
    sumNeu += r.neutral;
    sumNeg += r.negative;
    if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
      ratingSum += r.rating;
      ratedCount += 1;
    }
  }

  return {
    total,
    positiveCount: posCount,
    neutralCount: neuCount,
    negativeCount: negCount,
    positivePct: Number(((posCount / total) * 100).toFixed(1)),
    neutralPct: Number(((neuCount / total) * 100).toFixed(1)),
    negativePct: Number(((negCount / total) * 100).toFixed(1)),
    avgCompound: Number((sumCompound / total).toFixed(3)),
    avgRating: ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(2)) : null,
    ratedCount,
    avgPos: Number((sumPos / total).toFixed(3)),
    avgNeu: Number((sumNeu / total).toFixed(3)),
    avgNeg: Number((sumNeg / total).toFixed(3)),
    topListings: computeListingMetrics(reviews, listingMetaMap, thresholds, topicDefinitions),
  };
}

/**
 * Extracts meaningful two-word phrases (bigrams) such as "street noise",
 * "pike place", or "coffee shops" for deeper keyword exploration.
 */
export function computeBigramFrequencies(
  reviews: ReviewRecord[],
  options: {
    stopwords?: Set<string>;
    maxPhrases?: number;
    filterSentiment?: 'all' | SentimentCategory;
    thresholds?: SentimentThresholds;
  } = {}
): WordFrequency[] {
  const stopwords = options.stopwords ?? DEFAULT_STOPWORDS;
  const maxPhrases = options.maxPhrases ?? 50;
  const thresholds = options.thresholds ?? DEFAULT_THRESHOLDS;

  const stats: Record<string, { count: number; compoundSum: number }> = {};

  const filtered =
    options.filterSentiment && options.filterSentiment !== 'all'
      ? reviews.filter((r) => r.sentiment === options.filterSentiment)
      : reviews;

  for (const review of filtered) {
    const cleanText = review.comment
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[^a-z0-9'\s-]/g, ' ');

    const tokens = cleanText
      .split(/\s+/)
      .map((t) => t.replace(/^['-]+|['-]+$/g, ''))
      .filter((t) => t.length >= 2 && !/^\d+$/.test(t));

    const seenInReview = new Set<string>();
    for (let i = 0; i < tokens.length - 1; i++) {
      const w1 = tokens[i];
      const w2 = tokens[i + 1];
      if (stopwords.has(w1) || stopwords.has(w2)) continue;
      if (w1.length < 3 || w2.length < 3) continue;
      const phrase = `${w1} ${w2}`;
      if (!stats[phrase]) {
        stats[phrase] = { count: 0, compoundSum: 0 };
      }
      stats[phrase].count += 1;
      if (!seenInReview.has(phrase)) {
        stats[phrase].compoundSum += review.compound;
        seenInReview.add(phrase);
      }
    }
  }

  return Object.entries(stats)
    .filter(([, data]) => data.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, maxPhrases)
    .map(([text, data]) => {
      const lexical = scoreRawText(text).compound;
      const avgReviewCompound = Number((data.compoundSum / Math.max(1, data.count)).toFixed(3));
      const effectiveScore = lexical !== 0 ? lexical : avgReviewCompound;
      return {
        text,
        count: data.count,
        avgReviewCompound,
        sentimentScore: effectiveScore,
        sentiment: getSentimentCategory(effectiveScore, thresholds),
      };
    });
}

/**
 * Computes review count and average sentiment across star ratings 1 to 5.
 */
export function computeRatingDistribution(reviews: ReviewRecord[]): RatingDistributionPoint[] {
  const buckets = new Map<number, { count: number; compoundSum: number }>();
  for (let s = 1; s <= 5; s++) {
    buckets.set(s, { count: 0, compoundSum: 0 });
  }

  let totalRated = 0;
  for (const r of reviews) {
    if (typeof r.rating !== 'number' || Number.isNaN(r.rating)) continue;
    const rounded = Math.max(1, Math.min(5, Math.round(r.rating)));
    const entry = buckets.get(rounded)!;
    entry.count += 1;
    entry.compoundSum += r.compound;
    totalRated += 1;
  }

  return [5, 4, 3, 2, 1].map((star) => {
    const entry = buckets.get(star)!;
    return {
      star,
      label: `${star} ${star === 1 ? 'star' : 'stars'}`,
      count: entry.count,
      pct: totalRated > 0 ? Number(((entry.count / totalRated) * 100).toFixed(1)) : 0,
      avgCompound: entry.count > 0 ? Number((entry.compoundSum / entry.count).toFixed(3)) : 0,
    };
  });
}

/**
 * Aggregates sentiment, pricing, and rating performance by room type.
 */
export function computeRoomTypeMetrics(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta>,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): RoomTypeMetric[] {
  const groups = new Map<
    string,
    { listingIds: Set<string>; prices: Map<string, number>; count: number; compoundSum: number; ratingSum: number; ratingCount: number; pos: number }
  >();

  for (const r of reviews) {
    const meta = listingMetaMap[r.listingId];
    if (!meta?.roomType) continue;
    const rt = meta.roomType;
    const bucket = groups.get(rt) ?? {
      listingIds: new Set<string>(),
      prices: new Map<string, number>(),
      count: 0,
      compoundSum: 0,
      ratingSum: 0,
      ratingCount: 0,
      pos: 0,
    };
    bucket.listingIds.add(r.listingId);
    if (meta.nightlyPrice > 0) bucket.prices.set(r.listingId, meta.nightlyPrice);
    bucket.count += 1;
    bucket.compoundSum += r.compound;
    if (getSentimentCategory(r.compound, thresholds) === 'positive') bucket.pos += 1;
    if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
      bucket.ratingSum += r.rating;
      bucket.ratingCount += 1;
    }
    groups.set(rt, bucket);
  }

  return Array.from(groups.entries())
    .map(([roomType, b]) => {
      const priceVals = Array.from(b.prices.values());
      return {
        roomType,
        listingCount: b.listingIds.size,
        reviewCount: b.count,
        avgCompound: Number((b.compoundSum / b.count).toFixed(3)),
        avgRating: b.ratingCount > 0 ? Number((b.ratingSum / b.ratingCount).toFixed(2)) : null,
        avgPrice:
          priceVals.length > 0
            ? Math.round(priceVals.reduce((a, c) => a + c, 0) / priceVals.length)
            : null,
        positivePct: Number(((b.pos / b.count) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Aggregates guest sentiment and ratings by host name.
 */
export function computeHostMetrics(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta>,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): HostMetric[] {
  const groups = new Map<
    string,
    { listingIds: Set<string>; count: number; compoundSum: number; ratingSum: number; ratingCount: number; pos: number; neg: number }
  >();

  for (const r of reviews) {
    const meta = listingMetaMap[r.listingId];
    if (!meta?.hostName) continue;
    const host = meta.hostName;
    const bucket = groups.get(host) ?? {
      listingIds: new Set<string>(),
      count: 0,
      compoundSum: 0,
      ratingSum: 0,
      ratingCount: 0,
      pos: 0,
      neg: 0,
    };
    bucket.listingIds.add(r.listingId);
    bucket.count += 1;
    bucket.compoundSum += r.compound;
    const cat = getSentimentCategory(r.compound, thresholds);
    if (cat === 'positive') bucket.pos += 1;
    if (cat === 'negative') bucket.neg += 1;
    if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
      bucket.ratingSum += r.rating;
      bucket.ratingCount += 1;
    }
    groups.set(host, bucket);
  }

  return Array.from(groups.entries())
    .map(([hostName, b]) => ({
      hostName,
      listingIds: Array.from(b.listingIds),
      listingCount: b.listingIds.size,
      reviewCount: b.count,
      avgCompound: Number((b.compoundSum / b.count).toFixed(3)),
      avgRating: b.ratingCount > 0 ? Number((b.ratingSum / b.ratingCount).toFixed(2)) : null,
      positivePct: Number(((b.pos / b.count) * 100).toFixed(1)),
      negativePct: Number(((b.neg / b.count) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Generates an automated rule-based listing scorecard with grade, strengths, and watchouts.
 */
export function buildListingScorecard(
  listing: ListingMetrics,
  listingReviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): ListingScorecard {
  const sentComponent = ((listing.avgCompound + 1) / 2) * 55; // 0..55
  const ratingComponent =
    listing.avgRating !== null ? (listing.avgRating / 5) * 30 : 21; // 0..30
  const posComponent = (listing.positivePct / 100) * 15; // 0..15
  const scoreOutOf100 = Math.round(Math.max(0, Math.min(100, sentComponent + ratingComponent + posComponent)));

  const grade =
    scoreOutOf100 >= 86
      ? 'A'
      : scoreOutOf100 >= 78
      ? 'A-'
      : scoreOutOf100 >= 70
      ? 'B+'
      : scoreOutOf100 >= 62
      ? 'B'
      : scoreOutOf100 >= 54
      ? 'C+'
      : 'C';

  const strengths: string[] = [];
  const watchouts: string[] = [];

  if (listing.positivePct >= 75) {
    strengths.push(`${listing.positivePct}% of guest reviews express strong positive sentiment.`);
  }
  if (listing.avgRating !== null && listing.avgRating >= 4.5) {
    strengths.push(`High guest rating of ${listing.avgRating.toFixed(2)} out of 5 across ${listing.reviewCount} reviews.`);
  }

  for (const def of topicDefinitions) {
    const score = listing.topicScores[def.key];
    if (!score || score.count === 0 || score.avgCompound === null) continue;
    if (score.avgCompound >= Math.max(0.45, thresholds.positive)) {
      strengths.push(`Guests consistently praise ${def.label.toLowerCase()} (${score.avgCompound > 0 ? `+${score.avgCompound.toFixed(2)}` : score.avgCompound.toFixed(2)} avg across ${score.count} mentions).`);
    } else if (score.avgCompound <= 0.15) {
      watchouts.push(`${def.label} sentiment dips below expectations (${score.avgCompound > 0 ? `+${score.avgCompound.toFixed(2)}` : score.avgCompound.toFixed(2)} avg across ${score.count} mentions).`);
    }
  }

  if (listing.negativePct >= 20) {
    watchouts.push(`${listing.negativePct}% of reviews are classified as negative under active cutoffs.`);
  }

  const mismatchCount = computeRatingMismatches(listingReviews, thresholds).length;
  if (mismatchCount > 0) {
    watchouts.push(`${mismatchCount} ${mismatchCount === 1 ? 'review shows' : 'reviews show'} a sharp gap between star rating and written sentiment.`);
  }

  if (strengths.length === 0) {
    strengths.push(`Steady feedback baseline across ${listing.reviewCount} analyzed reviews.`);
  }
  if (watchouts.length === 0) {
    watchouts.push(`No recurring friction themes flagged under current thresholds.`);
  }

  const topPhrases = computeBigramFrequencies(listingReviews, {
    maxPhrases: 5,
    thresholds,
  }).map((p) => p.text);

  return {
    listing,
    grade,
    scoreOutOf100,
    strengths: strengths.slice(0, 4),
    watchouts: watchouts.slice(0, 4),
    topPhrases,
    mismatchCount,
  };
}

/**
 * Computes compound score lift/drag when a topic or frequent word is present
 * versus absent across the review set.
 */
export function computeDriverLift(
  reviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[],
  customStopwords: string[] = []
): DriverLiftItem[] {
  if (reviews.length < 4) return [];

  const results: DriverLiftItem[] = [];
  const stopwords = new Set(DEFAULT_STOPWORDS);
  for (const w of customStopwords) stopwords.add(w.toLowerCase());

  // Topic drivers
  for (const def of topicDefinitions) {
    const withItems = reviews.filter((r) => r.topics.includes(def.key));
    const withoutItems = reviews.filter((r) => !r.topics.includes(def.key));
    if (withItems.length < 3 || withoutItems.length < 3) continue;

    const avgWith = withItems.reduce((s, r) => s + r.compound, 0) / withItems.length;
    const avgWithout = withoutItems.reduce((s, r) => s + r.compound, 0) / withoutItems.length;
    results.push({
      id: def.key,
      label: `${def.label} (topic)`,
      kind: 'topic',
      countWith: withItems.length,
      countWithout: withoutItems.length,
      avgWith: Number(avgWith.toFixed(3)),
      avgWithout: Number(avgWithout.toFixed(3)),
      lift: Number((avgWith - avgWithout).toFixed(3)),
    });
  }

  // Top frequent single-word drivers (exclude terms already duplicated as topic label)
  const topicLabels = new Set(topicDefinitions.map((t) => t.label.toLowerCase()));
  const frequentTerms = computeWordFrequencies(reviews, {
    stopwords,
    maxWords: 45,
    minWordLength: 4,
  }).filter((w) => w.count >= 4 && !topicLabels.has(w.text));

  for (const term of frequentTerms) {
    const regex = new RegExp(`\\b${escapeRegExp(term.text)}\\b`, 'i');
    const withItems = reviews.filter((r) => regex.test(r.comment));
    const withoutItems = reviews.filter((r) => !regex.test(r.comment));
    if (withItems.length < 4 || withoutItems.length < 4) continue;

    const avgWith = withItems.reduce((s, r) => s + r.compound, 0) / withItems.length;
    const avgWithout = withoutItems.reduce((s, r) => s + r.compound, 0) / withoutItems.length;
    const lift = Number((avgWith - avgWithout).toFixed(3));
    if (Math.abs(lift) < 0.04) continue;

    results.push({
      id: term.text,
      label: term.text,
      kind: 'term',
      countWith: withItems.length,
      countWithout: withoutItems.length,
      avgWith: Number(avgWith.toFixed(3)),
      avgWithout: Number(avgWithout.toFixed(3)),
      lift,
    });
  }

  // Return strongest positive lifts + strongest negative drags sorted descending
  const sorted = results.sort((a, b) => b.lift - a.lift);
  const topPos = sorted.filter((i) => i.lift > 0).slice(0, 6);
  const topNeg = sorted.filter((i) => i.lift < 0).slice(-6);
  return [...topPos, ...topNeg].sort((a, b) => b.lift - a.lift);
}

/**
 * Computes statistical distribution metrics including median, IQR, std dev,
 * skewness, and Pearson r correlation between star ratings and text sentiment.
 */
export function computeSummaryStats(reviews: ReviewRecord[]): SummaryStats {
  const n = reviews.length;
  if (n === 0) {
    return {
      count: 0,
      mean: 0,
      median: 0,
      q1: 0,
      q3: 0,
      iqr: 0,
      stdDev: 0,
      skewness: 0,
      min: 0,
      max: 0,
      avgWordCount: 0,
      ratingCorrelation: null,
      ratedCount: 0,
    };
  }

  const scores = reviews.map((r) => r.compound).sort((a, b) => a - b);
  const percentile = (p: number) => {
    const idx = (scores.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    return scores[lo] + (scores[hi] - scores[lo]) * (idx - lo);
  };

  const mean = scores.reduce((a, b) => a + b, 0) / n;
  const variance = scores.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);
  const skewness =
    stdDev > 0
      ? scores.reduce((s, x) => s + ((x - mean) / stdDev) ** 3, 0) / n
      : 0;

  const q1 = percentile(0.25);
  const median = percentile(0.5);
  const q3 = percentile(0.75);

  const avgWordCount =
    reviews.reduce((sum, r) => sum + r.comment.trim().split(/\s+/).filter(Boolean).length, 0) / n;

  // Pearson correlation between numeric rating and compound score
  const rated = reviews.filter((r) => typeof r.rating === 'number' && !Number.isNaN(r.rating));
  let ratingCorrelation: number | null = null;
  if (rated.length >= 3) {
    const xs = rated.map((r) => r.rating as number);
    const ys = rated.map((r) => r.compound);
    const mx = xs.reduce((a, b) => a + b, 0) / rated.length;
    const my = ys.reduce((a, b) => a + b, 0) / rated.length;
    let num = 0;
    let dx2 = 0;
    let dy2 = 0;
    for (let i = 0; i < rated.length; i++) {
      const dx = xs[i] - mx;
      const dy = ys[i] - my;
      num += dx * dy;
      dx2 += dx * dx;
      dy2 += dy * dy;
    }
    const denom = Math.sqrt(dx2 * dy2);
    ratingCorrelation = denom > 0 ? Number((num / denom).toFixed(3)) : null;
  }

  return {
    count: n,
    mean: Number(mean.toFixed(3)),
    median: Number(median.toFixed(3)),
    q1: Number(q1.toFixed(3)),
    q3: Number(q3.toFixed(3)),
    iqr: Number((q3 - q1).toFixed(3)),
    stdDev: Number(stdDev.toFixed(3)),
    skewness: Number(skewness.toFixed(3)),
    min: Number(scores[0].toFixed(3)),
    max: Number(scores[scores.length - 1].toFixed(3)),
    avgWordCount: Number(avgWordCount.toFixed(1)),
    ratingCorrelation,
    ratedCount: rated.length,
  };
}

function summarizeBucket(
  label: string,
  items: ReviewRecord[],
  thresholds: SentimentThresholds
): PeriodBucketMetric {
  if (items.length === 0) {
    return { label, count: 0, avgCompound: 0, avgRating: null, positivePct: 0, negativePct: 0 };
  }
  let sumComp = 0;
  let pos = 0;
  let neg = 0;
  let rSum = 0;
  let rCnt = 0;
  for (const r of items) {
    sumComp += r.compound;
    const cat = getSentimentCategory(r.compound, thresholds);
    if (cat === 'positive') pos += 1;
    if (cat === 'negative') neg += 1;
    if (typeof r.rating === 'number' && !Number.isNaN(r.rating)) {
      rSum += r.rating;
      rCnt += 1;
    }
  }
  return {
    label,
    count: items.length,
    avgCompound: Number((sumComp / items.length).toFixed(3)),
    avgRating: rCnt > 0 ? Number((rSum / rCnt).toFixed(2)) : null,
    positivePct: Number(((pos / items.length) * 100).toFixed(1)),
    negativePct: Number(((neg / items.length) * 100).toFixed(1)),
  };
}

/**
 * Groups dated reviews into calendar seasons and days of week.
 */
export function computeSeasonalAndWeekdayMetrics(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): { seasons: PeriodBucketMetric[]; weekdays: PeriodBucketMetric[] } {
  const seasonOrder = ['Winter', 'Spring', 'Summer', 'Fall'];
  const seasonMap = new Map<string, ReviewRecord[]>(seasonOrder.map((s) => [s, []]));

  const weekdayOrder = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdayMap = new Map<string, ReviewRecord[]>(weekdayOrder.map((d) => [d, []]));

  for (const r of reviews) {
    if (!r.date) continue;
    const match = r.date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) continue;
    const month = Number(match[2]);
    const season =
      month === 12 || month <= 2
        ? 'Winter'
        : month >= 3 && month <= 5
        ? 'Spring'
        : month >= 6 && month <= 8
        ? 'Summer'
        : 'Fall';
    seasonMap.get(season)?.push(r);

    const parsedDate = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00Z`);
    if (!Number.isNaN(parsedDate.getTime())) {
      const wd = weekdayOrder[parsedDate.getUTCDay()];
      weekdayMap.get(wd)?.push(r);
    }
  }

  return {
    seasons: seasonOrder.map((s) => summarizeBucket(s, seasonMap.get(s) ?? [], thresholds)),
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) =>
      summarizeBucket(d, weekdayMap.get(d) ?? [], thresholds)
    ),
  };
}

/**
 * Compares the first half (H1 / earlier) vs second half (H2 / later) of dated reviews.
 */
export function computePeriodComparison(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): PeriodComparisonResult {
  const dated = reviews
    .filter((r) => Boolean(r.date && /^\d{4}-\d{2}-\d{2}/.test(r.date)))
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));

  if (dated.length < 4) {
    const empty = { label: '—', rangeLabel: '—', count: 0, avgCompound: 0, avgRating: null, positivePct: 0, negativePct: 0 };
    return {
      hasDates: false,
      splitLabel: 'Need dated reviews',
      firstHalf: empty,
      secondHalf: empty,
      compoundDelta: 0,
      ratingDelta: null,
      volumeDeltaPct: 0,
    };
  }

  // Prefer calendar H1 (Jan–Jun) vs H2 (Jul–Dec) if single calendar year spans both
  const years = Array.from(new Set(dated.map((r) => (r.date ?? '').slice(0, 4))));
  let first: ReviewRecord[] = [];
  let second: ReviewRecord[] = [];
  let splitLabel = 'Earlier vs. Later';
  let firstLabel = 'First half';
  let secondLabel = 'Second half';

  if (years.length === 1) {
    const yr = years[0];
    first = dated.filter((r) => Number((r.date ?? '').slice(5, 7)) <= 6);
    second = dated.filter((r) => Number((r.date ?? '').slice(5, 7)) >= 7);
    if (first.length >= 2 && second.length >= 2) {
      splitLabel = `H1 vs. H2 ${yr}`;
      firstLabel = `H1 ${yr}`;
      secondLabel = `H2 ${yr}`;
    }
  }

  if (first.length < 2 || second.length < 2) {
    const mid = Math.floor(dated.length / 2);
    first = dated.slice(0, mid);
    second = dated.slice(mid);
  }

  const m1 = summarizeBucket(firstLabel, first, thresholds);
  const m2 = summarizeBucket(secondLabel, second, thresholds);

  const rangeOf = (arr: ReviewRecord[]) =>
    arr.length > 0 ? `${(arr[0].date ?? '').slice(0, 10)} → ${(arr[arr.length - 1].date ?? '').slice(0, 10)}` : '—';

  const ratingDelta =
    m1.avgRating !== null && m2.avgRating !== null
      ? Number((m2.avgRating - m1.avgRating).toFixed(2))
      : null;

  return {
    hasDates: true,
    splitLabel,
    firstHalf: { ...m1, rangeLabel: rangeOf(first) },
    secondHalf: { ...m2, rangeLabel: rangeOf(second) },
    compoundDelta: Number((m2.avgCompound - m1.avgCompound).toFixed(3)),
    ratingDelta,
    volumeDeltaPct: m1.count > 0 ? Math.round(((m2.count - m1.count) / m1.count) * 100) : 0,
  };
}

/**
 * Audits active dataset quality: duplicates, missing ratings/dates, short blurbs, extreme outliers.
 */
export function computeDatasetHealthAudit(reviews: ReviewRecord[]): DataHealthIssue[] {
  const seenText = new Map<string, Array<string | number>>();
  const missingRatings: Array<string | number> = [];
  const missingDates: Array<string | number> = [];
  const shortComments: Array<string | number> = [];
  const extremeOutliers: Array<string | number> = [];

  for (const r of reviews) {
    const norm = r.comment.trim().toLowerCase().replace(/\s+/g, ' ');
    const list = seenText.get(norm) ?? [];
    list.push(r.id);
    seenText.set(norm, list);

    if (typeof r.rating !== 'number' || Number.isNaN(r.rating)) missingRatings.push(r.id);
    if (!r.date || !/^\d{4}-\d{2}/.test(r.date)) missingDates.push(r.id);
    if (r.comment.trim().length < 24) shortComments.push(r.id);
    if (Math.abs(r.compound) >= 0.85) extremeOutliers.push(r.id);
  }

  const dupIds: Array<string | number> = [];
  for (const ids of seenText.values()) {
    if (ids.length > 1) dupIds.push(...ids);
  }

  return [
    {
      id: 'duplicates',
      label: 'Duplicate review text',
      count: dupIds.length,
      severity: dupIds.length > 0 ? 'warning' : 'ok',
      description:
        dupIds.length > 0
          ? 'Exact repeated comments may skew sentiment or keyword counts.'
          : 'No duplicate review entries detected.',
      sampleIds: dupIds,
    },
    {
      id: 'missing_ratings',
      label: 'Missing star ratings',
      count: missingRatings.length,
      severity: missingRatings.length > 0 ? 'info' : 'ok',
      description:
        missingRatings.length > 0
          ? 'Reviews without a 1–5 rating are excluded from correlation and star charts.'
          : 'Every review includes a valid star rating.',
      sampleIds: missingRatings,
    },
    {
      id: 'missing_dates',
      label: 'Missing or unparsed dates',
      count: missingDates.length,
      severity: missingDates.length > 0 ? 'info' : 'ok',
      description:
        missingDates.length > 0
          ? 'Undated entries cannot appear in monthly, seasonal, or H1/H2 charts.'
          : 'All reviews include valid ISO dates.',
      sampleIds: missingDates,
    },
    {
      id: 'short_reviews',
      label: 'Very short comments (< 24 chars)',
      count: shortComments.length,
      severity: shortComments.length > 0 ? 'info' : 'ok',
      description:
        shortComments.length > 0
          ? 'Brief notes often lack enough context for topic detection.'
          : 'All reviews carry substantial descriptive text.',
      sampleIds: shortComments,
    },
    {
      id: 'extreme_outliers',
      label: 'Extreme polarity (|score| ≥ 0.85)',
      count: extremeOutliers.length,
      severity: extremeOutliers.length > 0 ? 'info' : 'ok',
      description:
        extremeOutliers.length > 0
          ? 'Highly expressive praise or criticism that pulls listing means.'
          : 'Scores remain moderately distributed.',
      sampleIds: extremeOutliers,
    },
  ];
}

/**
 * Returns duplicate review IDs (keeping the first occurrence of each normalized text).
 */
export function findDuplicateIdsToSuppress(reviews: ReviewRecord[]): string[] {
  const seen = new Set<string>();
  const toSuppress: string[] = [];
  for (const r of reviews) {
    const norm = r.comment.trim().toLowerCase().replace(/\s+/g, ' ');
    if (seen.has(norm)) {
      toSuppress.push(String(r.id));
    } else {
      seen.add(norm);
    }
  }
  return toSuppress;
}

/**
 * Computes symmetric topic co-occurrence matrix across active reviews.
 */
export function computeTopicCoOccurrence(
  reviews: ReviewRecord[],
  topicDefinitions: TopicDefinition[]
): TopicCoOccurrenceMatrix {
  const activeTopics = topicDefinitions.slice(0, 8);
  const topics = activeTopics.map((t) => ({
    key: t.key,
    label: t.label,
    total: reviews.filter((r) => r.topics.includes(t.key)).length,
  }));

  let maxOffDiagonal = 0;
  const cells: TopicCoOccurrenceCell[][] = topics.map((rowT) =>
    topics.map((colT) => {
      const both = reviews.filter(
        (r) => r.topics.includes(rowT.key) && r.topics.includes(colT.key)
      );
      if (rowT.key !== colT.key && both.length > maxOffDiagonal) {
        maxOffDiagonal = both.length;
      }
      const avgCompound =
        both.length > 0
          ? Number((both.reduce((s, r) => s + r.compound, 0) / both.length).toFixed(3))
          : null;
      return {
        rowKey: rowT.key,
        colKey: colT.key,
        count: both.length,
        pctOfRow: rowT.total > 0 ? Math.round((both.length / rowT.total) * 100) : 0,
        avgCompound,
      };
    })
  );

  return { topics, cells, maxOffDiagonal };
}

/**
 * Extracts contrasting frequent phrases (bigrams & meaningful single words)
 * leaning most strongly positive vs. negative.
 */
export function computePhraseContrast(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  customStopwords: string[] = []
): { positive: PhraseContrastItem[]; negative: PhraseContrastItem[] } {
  const stopwords = new Set(DEFAULT_STOPWORDS);
  for (const w of customStopwords) stopwords.add(w.toLowerCase());

  const posReviews = reviews.filter(
    (r) => getSentimentCategory(r.compound, thresholds) === 'positive'
  );
  const negReviews = reviews.filter(
    (r) => getSentimentCategory(r.compound, thresholds) === 'negative'
  );

  const pickPhrases = (
    subset: ReviewRecord[],
    side: 'positive' | 'negative',
    otherSet: Set<string>
  ): PhraseContrastItem[] => {
    if (subset.length === 0) return [];
    const bigrams = computeBigramFrequencies(subset, { stopwords, maxPhrases: 16 });
    const unigrams = computeWordFrequencies(subset, {
      stopwords,
      maxWords: 20,
      minWordLength: 4,
    });

    const combined: PhraseContrastItem[] = [];
    const used = new Set<string>();

    for (const bg of bigrams) {
      if (bg.count < 2 || used.has(bg.text) || otherSet.has(bg.text)) continue;
      used.add(bg.text);
      combined.push({
        phrase: bg.text,
        count: bg.count,
        avgCompound: bg.avgReviewCompound,
        side,
      });
    }
    for (const w of unigrams) {
      if (combined.length >= 8) break;
      if (w.count < 2 || used.has(w.text) || otherSet.has(w.text)) continue;
      used.add(w.text);
      combined.push({
        phrase: w.text,
        count: w.count,
        avgCompound: w.avgReviewCompound,
        side,
      });
    }

    return combined
      .sort((a, b) =>
        side === 'positive'
          ? b.count - a.count || b.avgCompound - a.avgCompound
          : b.count - a.count || a.avgCompound - b.avgCompound
      )
      .slice(0, 7);
  };

  const posTop = new Set(
    computeWordFrequencies(posReviews, { stopwords, maxWords: 10, minWordLength: 4 })
      .filter((w) => w.count >= 4)
      .map((w) => w.text)
  );
  const negTop = new Set(
    computeWordFrequencies(negReviews, { stopwords, maxWords: 10, minWordLength: 4 })
      .filter((w) => w.count >= 3)
      .map((w) => w.text)
  );

  // Only suppress words that dominate both equally
  const shared = new Set<string>();
  for (const w of posTop) if (negTop.has(w)) shared.add(w);

  return {
    positive: pickPhrases(posReviews, 'positive', shared),
    negative: pickPhrases(negReviews, 'negative', shared),
  };
}

/**
 * Generates a crisp plain-English executive takeaway summarizing the current filtered view.
 */
export function computeExecutiveTakeaway(params: {
  overview: SentimentOverview;
  neighborhoods: NeighborhoodMetrics[];
  driverLift: DriverLiftItem[];
  summaryStats: SummaryStats;
  mismatchCount: number;
  starredCount: number;
  followUpCount: number;
  duplicateCount: number;
}): ExecutiveTakeaway {
  const {
    overview,
    neighborhoods,
    driverLift,
    summaryStats,
    mismatchCount,
    starredCount,
    followUpCount,
    duplicateCount,
  } = params;

  if (overview.total === 0) {
    return {
      headline: 'No reviews match the current filters.',
      bullets: [
        {
          label: 'Next step',
          detail: 'Clear one or more cross-filters to restore executive insights.',
          tone: 'neutral',
        },
      ],
    };
  }

  const fmt = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));
  const toneWord =
    overview.avgCompound >= 0.45
      ? 'strongly positive'
      : overview.avgCompound >= 0.2
      ? 'favorable'
      : overview.avgCompound <= -0.15
      ? 'predominantly critical'
      : 'mixed';

  const headline = `Guest sentiment is ${toneWord} (${fmt(overview.avgCompound)} mean across ${overview.total} reviews, ${overview.positivePct}% positive).`;

  const bullets: ExecutiveTakeaway['bullets'] = [];

  if (neighborhoods.length >= 2) {
    const sorted = [...neighborhoods].sort((a, b) => b.avgCompound - a.avgCompound);
    const best = sorted[0];
    const weakest = sorted[sorted.length - 1];
    bullets.push({
      label: 'Neighborhood gap',
      detail: `${best.neighborhood} leads at ${fmt(best.avgCompound)}, while ${weakest.neighborhood} trails at ${fmt(weakest.avgCompound)}.`,
      tone: best.avgCompound - weakest.avgCompound > 0.4 ? 'warning' : 'positive',
    });
  }

  const topLift = driverLift.find((d) => d.lift > 0);
  const topDrag = [...driverLift].reverse().find((d) => d.lift < 0);
  if (topLift || topDrag) {
    const parts: string[] = [];
    if (topLift) parts.push(`“${topLift.label.replace(' (topic)', '')}” lifts scores by ${fmt(topLift.lift)}`);
    if (topDrag) parts.push(`“${topDrag.label.replace(' (topic)', '')}” pulls scores by ${fmt(topDrag.lift)}`);
    bullets.push({
      label: 'Key drivers',
      detail: `${parts.join('; ')}.`,
      tone: topDrag && topDrag.lift < -0.35 ? 'warning' : 'neutral',
    });
  }

  if (summaryStats.ratingCorrelation !== null) {
    bullets.push({
      label: 'Rating alignment',
      detail: `Star ratings correlate with review text at r = ${summaryStats.ratingCorrelation.toFixed(2)}${mismatchCount > 0 ? ` (${mismatchCount} mismatch${mismatchCount === 1 ? '' : 'es'} flagged)` : ''}.`,
      tone: mismatchCount > 0 ? 'warning' : 'positive',
    });
  }

  const triageParts: string[] = [];
  if (followUpCount > 0) triageParts.push(`${followUpCount} tagged Follow-up`);
  if (starredCount > 0) triageParts.push(`${starredCount} starred`);
  if (duplicateCount > 0) triageParts.push(`${duplicateCount} duplicate row${duplicateCount === 1 ? '' : 's'} detected`);
  if (triageParts.length > 0) {
    bullets.push({
      label: 'Action queue',
      detail: triageParts.join(' · '),
      tone: duplicateCount > 0 || followUpCount > 0 ? 'warning' : 'neutral',
    });
  }

  return { headline, bullets };
}

/**
 * Attaches neighborhood and city baseline deltas onto a ListingScorecard.
 */
export function attachScorecardBaselines(
  scorecard: ListingScorecard,
  allNeighborhoods: NeighborhoodMetrics[],
  overview: SentimentOverview,
  allListings: ListingMetrics[]
): ListingScorecard {
  const { listing } = scorecard;
  const hood = listing.neighborhood
    ? allNeighborhoods.find((n) => n.neighborhood === listing.neighborhood)
    : undefined;

  const pricedListings = allListings.filter(
    (l) => typeof l.nightlyPrice === 'number' && l.nightlyPrice > 0
  );
  const cityAvgPrice =
    pricedListings.length > 0
      ? Math.round(
          pricedListings.reduce((s, l) => s + (l.nightlyPrice ?? 0), 0) / pricedListings.length
        )
      : null;

  const baselines: ListingBaselineDeltas = {
    neighborhoodName: hood?.neighborhood ?? listing.neighborhood ?? 'Neighborhood',
    hoodSentimentDelta: hood
      ? Number((listing.avgCompound - hood.avgCompound).toFixed(3))
      : null,
    citySentimentDelta: Number((listing.avgCompound - overview.avgCompound).toFixed(3)),
    hoodRatingDelta:
      hood && hood.avgRating !== null && listing.avgRating !== null
        ? Number((listing.avgRating - hood.avgRating).toFixed(2))
        : null,
    cityRatingDelta:
      overview.avgRating !== null && listing.avgRating !== null
        ? Number((listing.avgRating - overview.avgRating).toFixed(2))
        : null,
    hoodPriceDelta:
      hood && hood.avgPrice !== null && listing.nightlyPrice
        ? Math.round(listing.nightlyPrice - hood.avgPrice)
        : null,
    cityPriceDelta:
      cityAvgPrice !== null && listing.nightlyPrice
        ? Math.round(listing.nightlyPrice - cityAvgPrice)
        : null,
  };

  return { ...scorecard, baselines };
}

/**
 * Computes monthly sentiment sparklines for each neighborhood with >= 2 dated months.
 */
export function computeNeighborhoodSparklines(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta>,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): NeighborhoodSparklineItem[] {
  const byHood = new Map<string, ReviewRecord[]>();
  for (const r of reviews) {
    const hood = listingMetaMap[r.listingId]?.neighborhood ?? r.neighborhood ?? '';
    if (!hood) continue;
    const arr = byHood.get(hood) ?? [];
    arr.push(r);
    byHood.set(hood, arr);
  }

  const items: NeighborhoodSparklineItem[] = [];
  for (const [hood, hoodReviews] of byHood.entries()) {
    const trends = computeMonthlyTrends(hoodReviews, thresholds);
    if (trends.length < 2) continue;
    const avgCompound = Number(
      (hoodReviews.reduce((s, r) => s + r.compound, 0) / hoodReviews.length).toFixed(3)
    );
    const delta = Number(
      (trends[trends.length - 1].avgCompound - trends[0].avgCompound).toFixed(3)
    );
    items.push({
      neighborhood: hood,
      reviewCount: hoodReviews.length,
      avgCompound,
      delta,
      points: trends.map((t) => ({
        month: t.month,
        label: t.label,
        avgCompound: t.avgCompound,
        count: t.count,
      })),
    });
  }

  return items.sort((a, b) => b.avgCompound - a.avgCompound);
}

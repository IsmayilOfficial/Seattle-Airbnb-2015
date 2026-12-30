import {
  HistogramBin,
  ListingMeta,
  ListingMetrics,
  RawReviewRecord,
  ReviewRecord,
  SentimentOverview,
  SentimentThresholds,
  TopicInsight,
  TopicKey,
  WordFrequency,
} from '../types';
import {
  DEFAULT_THRESHOLDS,
  getSentimentCategory,
  scoreRawText,
} from './vaderSentiment';

export const TOPIC_DEFINITIONS: Array<{
  key: TopicKey;
  label: string;
  description: string;
  terms: string[];
}> = [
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

function detectTopicsForComment(comment: string): TopicKey[] {
  const lower = comment.toLowerCase();
  const matched: TopicKey[] = [];

  for (const def of TOPIC_DEFINITIONS) {
    const hasMatch = def.terms.some((term) => {
      if (term.includes(' ') || term.includes('-')) {
        return lower.includes(term);
      }
      const regex = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      return regex.test(lower);
    });
    if (hasMatch) {
      matched.push(def.key);
    }
  }

  return matched;
}

/**
 * Enriches raw review items with VADER polarity scores and topic tags
 * (sentiment classification is then dynamically applied based on active thresholds)
 */
export function enrichRawReviews(
  raw: RawReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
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
      topics: detectTopicsForComment(item.comment),
    };
  });
}

/**
 * Re-classifies already-scored reviews when user adjusts threshold sliders
 * without re-running VADER tokenization.
 */
export function applyThresholds(
  reviews: Array<Omit<ReviewRecord, 'sentiment' | 'topics'> & { topics?: TopicKey[] }>,
  thresholds: SentimentThresholds
): ReviewRecord[] {
  return reviews.map((r) => ({
    ...r,
    sentiment: getSentimentCategory(r.compound, thresholds),
    topics: r.topics ?? detectTopicsForComment(r.comment),
  }));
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
    filterSentiment?: 'all' | 'positive' | 'neutral' | 'negative';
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
 * Computes hospitality topic insights for Location, Cleanliness, Host, and Noise
 */
export function computeTopicInsights(
  reviews: ReviewRecord[],
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): TopicInsight[] {
  const totalReviews = reviews.length;

  return TOPIC_DEFINITIONS.map((def) => {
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
        const hit =
          term.includes(' ') || term.includes('-')
            ? lower.includes(term)
            : new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower);
        if (hit) {
          termHits[term] = (termHits[term] || 0) + 1;
        }
      }
    }

    const sortedByScore = [...matching].sort((a, b) => b.compound - a.compound);
    const samplePositive =
      sortedByScore[0] && sortedByScore[0].compound >= thresholds.positive
        ? sortedByScore[0].comment
        : sortedByScore[0]?.comment ?? null;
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

/**
 * Groups reviews by Listing ID and computes full comparative metrics
 */
export function computeListingMetrics(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta> = {},
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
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

    const topicScores = {} as Record<
      TopicKey,
      { count: number; avgCompound: number | null; positivePct: number }
    >;

    for (const def of TOPIC_DEFINITIONS) {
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

    const topKeywords = computeWordFrequencies(items, {
      maxWords: 6,
      thresholds,
    }).map((w) => ({ text: w.text, count: w.count }));

    const meta = listingMetaMap[listingId];

    return {
      listingId,
      title: meta?.title ?? listingId,
      neighborhood: meta?.neighborhood,
      roomType: meta?.roomType,
      nightlyPrice: meta?.nightlyPrice,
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
      topicScores,
      topKeywords,
    };
  });

  return results.sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Computes high-level overview metrics across the active review set
 */
export function computeSentimentOverview(
  reviews: ReviewRecord[],
  listingMetaMap: Record<string, ListingMeta> = {},
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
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
    topListings: computeListingMetrics(reviews, listingMetaMap, thresholds),
  };
}

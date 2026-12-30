import { ReviewRecord, ListingMetrics, WordFrequency, SentimentOverview } from '../types';
import { analyzeSentiment, getSentimentCategory } from './vaderSentiment';

// Standard NLTK & WordCloud English stopwords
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
  'even', 'really', 'think', 'know', 'going', 'got', 'see', 'make', 'well', 'way'
]);

/**
 * Extracts and computes word frequencies across reviews
 */
export function computeWordFrequencies(
  reviews: ReviewRecord[],
  options: {
    stopwords?: Set<string>;
    minWordLength?: number;
    maxWords?: number;
    filterSentiment?: 'all' | 'positive' | 'neutral' | 'negative';
  } = {}
): WordFrequency[] {
  const stopwords = options.stopwords || DEFAULT_STOPWORDS;
  const minLength = options.minWordLength || 3;
  const maxWords = options.maxWords || 100;

  const counts: Record<string, number> = {};

  const filteredReviews = options.filterSentiment && options.filterSentiment !== 'all'
    ? reviews.filter(r => r.sentiment === options.filterSentiment)
    : reviews;

  for (const review of filteredReviews) {
    const cleanText = review.comment
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[^a-z0-9'\s-]/g, ' ');

    const words = cleanText.split(/\s+/);

    for (const rawWord of words) {
      const word = rawWord.replace(/^['-]+|['-]+$/g, '');
      if (word.length >= minLength && !stopwords.has(word) && !/^\d+$/.test(word)) {
        counts[word] = (counts[word] || 0) + 1;
      }
    }
  }

  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxWords);

  return sorted.map(([text, count]) => {
    const sentiment = analyzeSentiment(text);
    return {
      text,
      count,
      sentimentScore: sentiment.compound,
      sentiment: getSentimentCategory(sentiment.compound),
    };
  });
}

/**
 * Groups reviews by Listing ID and computes aggregates for ranking
 */
export function computeListingMetrics(reviews: ReviewRecord[]): ListingMetrics[] {
  const groups: Record<
    string,
    {
      listingId: string;
      total: number;
      sumCompound: number;
      sumPos: number;
      sumNeu: number;
      sumNeg: number;
      posCount: number;
      neuCount: number;
      negCount: number;
      reviews: ReviewRecord[];
    }
  > = {};

  for (const r of reviews) {
    if (!groups[r.listingId]) {
      groups[r.listingId] = {
        listingId: r.listingId,
        total: 0,
        sumCompound: 0,
        sumPos: 0,
        sumNeu: 0,
        sumNeg: 0,
        posCount: 0,
        neuCount: 0,
        negCount: 0,
        reviews: [],
      };
    }
    const g = groups[r.listingId];
    g.total += 1;
    g.sumCompound += r.compound;
    g.sumPos += r.positive;
    g.sumNeu += r.neutral;
    g.sumNeg += r.negative;
    if (r.sentiment === 'positive') g.posCount += 1;
    if (r.sentiment === 'neutral') g.neuCount += 1;
    if (r.sentiment === 'negative') g.negCount += 1;
    g.reviews.push(r);
  }

  const results: ListingMetrics[] = Object.values(groups).map((g) => {
    const avgCompound = g.total > 0 ? Number((g.sumCompound / g.total).toFixed(4)) : 0;
    const avgPos = g.total > 0 ? Number((g.sumPos / g.total).toFixed(3)) : 0;
    const avgNeu = g.total > 0 ? Number((g.sumNeu / g.total).toFixed(3)) : 0;
    const avgNeg = g.total > 0 ? Number((g.sumNeg / g.total).toFixed(3)) : 0;

    // Pick best representative review
    const sortedReviews = [...g.reviews].sort((a, b) => b.compound - a.compound);
    const topReview = sortedReviews[0]?.comment || '';

    return {
      listingId: g.listingId,
      reviewCount: g.total,
      avgCompound,
      avgPos,
      avgNeu,
      avgNeg,
      positiveCount: g.posCount,
      neutralCount: g.neuCount,
      negativeCount: g.negCount,
      positivePct: g.total > 0 ? Number(((g.posCount / g.total) * 100).toFixed(1)) : 0,
      neutralPct: g.total > 0 ? Number(((g.neuCount / g.total) * 100).toFixed(1)) : 0,
      negativePct: g.total > 0 ? Number(((g.negCount / g.total) * 100).toFixed(1)) : 0,
      topReview,
    };
  });

  // Sort by average compound sentiment descending
  return results.sort((a, b) => b.avgCompound - a.avgCompound);
}

/**
 * Computes high-level overview metrics across the entire dataset
 */
export function computeSentimentOverview(reviews: ReviewRecord[]): SentimentOverview {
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

  for (const r of reviews) {
    if (r.sentiment === 'positive') posCount++;
    else if (r.sentiment === 'neutral') neuCount++;
    else if (r.sentiment === 'negative') negCount++;

    sumCompound += r.compound;
    sumPos += r.positive;
    sumNeu += r.neutral;
    sumNeg += r.negative;
  }

  return {
    total,
    positiveCount: posCount,
    neutralCount: neuCount,
    negativeCount: negCount,
    positivePct: Number(((posCount / total) * 100).toFixed(1)),
    neutralPct: Number(((neuCount / total) * 100).toFixed(1)),
    negativePct: Number(((negCount / total) * 100).toFixed(1)),
    avgCompound: Number((sumCompound / total).toFixed(4)),
    avgPos: Number((sumPos / total).toFixed(3)),
    avgNeu: Number((sumNeu / total).toFixed(3)),
    avgNeg: Number((sumNeg / total).toFixed(3)),
    topListings: computeListingMetrics(reviews),
  };
}

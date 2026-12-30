export type SentimentCategory = 'positive' | 'neutral' | 'negative';

export type TopicKey = 'location' | 'cleanliness' | 'host' | 'noise';

export type TabKey = 'overview' | 'listings' | 'compare' | 'keywords' | 'reviews';

export type BuiltinDatasetId = 'seattle_airbnb' | 'repo_comments';

export interface SentimentThresholds {
  positive: number; // e.g., 0.40 (strict), 0.20 (balanced), 0.05 (standard VADER)
  negative: number; // e.g., -0.40
}

export interface RawReviewRecord {
  id: number | string;
  listingId: string;
  comment: string;
  date?: string;
  rating?: number;
  reviewerName?: string;
}

export interface ReviewRecord extends RawReviewRecord {
  positive: number;
  neutral: number;
  negative: number;
  compound: number;
  sentiment: SentimentCategory;
  topics: TopicKey[];
}

export interface ListingMeta {
  listingId: string;
  title: string;
  neighborhood: string;
  roomType: string;
  nightlyPrice: number;
  hostName: string;
}

export interface ListingMetrics {
  listingId: string;
  title: string;
  neighborhood?: string;
  roomType?: string;
  nightlyPrice?: number;
  hostName?: string;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  avgPos: number;
  avgNeu: number;
  avgNeg: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  topReview: string;
  topReviewScore: number;
  criticalReview: string;
  criticalReviewScore: number;
  topicScores: Record<TopicKey, { count: number; avgCompound: number | null; positivePct: number }>;
  topKeywords: Array<{ text: string; count: number }>;
}

export interface TopicInsight {
  key: TopicKey;
  label: string;
  description: string;
  mentionCount: number;
  mentionPct: number;
  avgCompound: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  samplePositive: string | null;
  sampleCritical: string | null;
  matchedTerms: Array<{ term: string; count: number }>;
}

export interface HistogramBin {
  id: string;
  label: string;
  shortLabel: string;
  min: number;
  max: number;
  count: number;
  midpoint: number;
  sentiment: SentimentCategory;
}

export interface WordFrequency {
  text: string;
  count: number;
  avgReviewCompound: number;
  sentimentScore: number;
  sentiment: SentimentCategory;
}

export interface SentimentOverview {
  total: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  avgCompound: number;
  avgRating: number | null;
  ratedCount: number;
  avgPos: number;
  avgNeu: number;
  avgNeg: number;
  topListings: ListingMetrics[];
}

export interface SavedCustomDataset {
  id: string;
  name: string;
  createdAt: string;
  reviews: RawReviewRecord[];
}

export interface ScoreRangeFilter {
  id: string;
  label: string;
  min: number;
  max: number;
}

export interface ActiveFilters {
  sentiment: SentimentCategory | 'all';
  listingId: string;
  neighborhood: string;
  topic: TopicKey | '';
  keyword: string;
  scoreRange: ScoreRangeFilter | null;
  search: string;
}

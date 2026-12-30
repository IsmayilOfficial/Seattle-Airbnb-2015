export type SentimentCategory = 'positive' | 'neutral' | 'negative';

export interface ReviewRecord {
  id: number | string;
  listingId: string;
  comment: string;
  positive: number;
  neutral: number;
  negative: number;
  compound: number;
  sentiment: SentimentCategory;
}

export interface ListingMetrics {
  listingId: string;
  title?: string;
  reviewCount: number;
  avgCompound: number;
  avgPos: number;
  avgNeu: number;
  avgNeg: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  topReview?: string;
}

export interface WordFrequency {
  text: string;
  count: number;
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
  avgPos: number;
  avgNeu: number;
  avgNeg: number;
  topListings: ListingMetrics[];
}

export type DatasetType = 'bundled' | 'seattle_airbnb' | 'custom';

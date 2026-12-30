import vader, { PolarityScores } from 'vader-sentiment';
import { SentimentCategory } from '../types';

export const POSITIVE_THRESHOLD = 0.4;
export const NEGATIVE_THRESHOLD = -0.4;

export interface DetailedSentimentAnalysis extends PolarityScores {
  sentiment: SentimentCategory;
  sentimentLabel: string;
  sentimentColor: string;
  intensityPct: number;
}

/**
 * Categorizes a compound polarity score according to the Project's NLP rules:
 * - compound > 0.4: Positive
 * - compound < -0.4: Negative
 * - -0.4 <= compound <= 0.4: Neutral
 */
export function getSentimentCategory(compound: number): SentimentCategory {
  if (compound > POSITIVE_THRESHOLD) {
    return 'positive';
  }
  if (compound < NEGATIVE_THRESHOLD) {
    return 'negative';
  }
  return 'neutral';
}

/**
 * Analyzes text using VADER (Valence Aware Dictionary and sEntiment Reasoner)
 */
export function analyzeSentiment(text: string): DetailedSentimentAnalysis {
  if (!text || !text.trim()) {
    return {
      neg: 0,
      neu: 1,
      pos: 0,
      compound: 0,
      sentiment: 'neutral',
      sentimentLabel: 'Neutral',
      sentimentColor: 'text-amber-400',
      intensityPct: 0,
    };
  }

  const scores = vader.SentimentIntensityAnalyzer.polarity_scores(text);
  const sentiment = getSentimentCategory(scores.compound);

  let sentimentLabel = 'Neutral';
  let sentimentColor = 'text-amber-400';
  if (sentiment === 'positive') {
    sentimentLabel = 'Positive';
    sentimentColor = 'text-emerald-400';
  } else if (sentiment === 'negative') {
    sentimentLabel = 'Negative';
    sentimentColor = 'text-rose-400';
  }

  const intensityPct = Math.round(Math.abs(scores.compound) * 100);

  return {
    ...scores,
    sentiment,
    sentimentLabel,
    sentimentColor,
    intensityPct,
  };
}

/**
 * Quick analysis for an array of items with { id, listingId, comment }
 */
export function processReviews(
  items: Array<{ id: number | string; listingId: string; comment: string }>
) {
  return items.map((item) => {
    const analysis = analyzeSentiment(item.comment);
    return {
      id: item.id,
      listingId: item.listingId,
      comment: item.comment,
      positive: analysis.pos,
      neutral: analysis.neu,
      negative: analysis.neg,
      compound: analysis.compound,
      sentiment: analysis.sentiment,
    };
  });
}

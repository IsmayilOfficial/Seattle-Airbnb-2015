import vader, { PolarityScores } from 'vader-sentiment';
import { SentimentCategory, SentimentThresholds } from '../types';

export const DEFAULT_THRESHOLDS: SentimentThresholds = {
  positive: 0.4,
  negative: -0.4,
};

export const THRESHOLD_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  thresholds: SentimentThresholds;
}> = [
  {
    id: 'strict',
    label: 'Strict (±0.40)',
    description: 'High-confidence positive and negative classification',
    thresholds: { positive: 0.4, negative: -0.4 },
  },
  {
    id: 'balanced',
    label: 'Balanced (±0.20)',
    description: 'Moderate sensitivity capturing mild praise and friction',
    thresholds: { positive: 0.2, negative: -0.2 },
  },
  {
    id: 'standard',
    label: 'Standard (±0.05)',
    description: 'Conventional VADER polarity cutoff',
    thresholds: { positive: 0.05, negative: -0.05 },
  },
];

export interface DetailedSentimentAnalysis extends PolarityScores {
  sentiment: SentimentCategory;
  sentimentLabel: string;
  intensityPct: number;
}

export function getSentimentCategory(
  compound: number,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): SentimentCategory {
  if (compound > thresholds.positive) {
    return 'positive';
  }
  if (compound < thresholds.negative) {
    return 'negative';
  }
  return 'neutral';
}

export function analyzeSentiment(
  text: string,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS
): DetailedSentimentAnalysis {
  if (!text || !text.trim()) {
    return {
      neg: 0,
      neu: 1,
      pos: 0,
      compound: 0,
      sentiment: 'neutral',
      sentimentLabel: 'Neutral',
      intensityPct: 0,
    };
  }

  const scores = vader.SentimentIntensityAnalyzer.polarity_scores(text);
  const sentiment = getSentimentCategory(scores.compound, thresholds);

  const sentimentLabel =
    sentiment === 'positive'
      ? 'Positive'
      : sentiment === 'negative'
      ? 'Negative'
      : 'Neutral';

  return {
    ...scores,
    sentiment,
    sentimentLabel,
    intensityPct: Math.round(Math.abs(scores.compound) * 100),
  };
}

export function scoreRawText(text: string): PolarityScores {
  if (!text || !text.trim()) {
    return { neg: 0, neu: 1, pos: 0, compound: 0 };
  }
  return vader.SentimentIntensityAnalyzer.polarity_scores(text);
}

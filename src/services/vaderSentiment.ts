import vader, { PolarityScores } from 'vader-sentiment';
import { CustomLexiconMap, SentimentCategory, SentimentThresholds } from '../types';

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

let activeCustomLexicon: CustomLexiconMap = {};

export function setActiveCustomLexicon(lexicon: CustomLexiconMap): void {
  const normalized: CustomLexiconMap = {};
  for (const [k, v] of Object.entries(lexicon)) {
    const clean = k.trim().toLowerCase();
    if (!clean || typeof v !== 'number' || Number.isNaN(v)) continue;
    normalized[clean] = Math.max(-1, Math.min(1, Number(v.toFixed(2))));
  }
  activeCustomLexicon = normalized;
}

export function getActiveCustomLexicon(): CustomLexiconMap {
  return activeCustomLexicon;
}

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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function applyLexiconOverrides(
  text: string,
  base: PolarityScores,
  lexicon: CustomLexiconMap
): PolarityScores {
  const entries = Object.entries(lexicon);
  if (entries.length === 0) return base;

  const lower = text.toLowerCase();
  const tokens = lower.match(/[a-z']+/g) ?? [];
  if (tokens.length === 0) return base;

  // Single-word exact match returns the configured override score cleanly
  if (tokens.length === 1) {
    const w = tokens[0].replace(/^'+|'+$/g, '');
    if (w in lexicon) {
      const target = lexicon[w];
      return {
        pos: target > 0 ? Number(Math.abs(target).toFixed(3)) : 0,
        neg: target < 0 ? Number(Math.abs(target).toFixed(3)) : 0,
        neu: Number(Math.max(0, 1 - Math.abs(target)).toFixed(3)),
        compound: Number(target.toFixed(4)),
      };
    }
  }

  let deltaSum = 0;
  let matchedCount = 0;

  for (const [term, overrideScore] of entries) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      const rawWord = vader.SentimentIntensityAnalyzer.polarity_scores(term).compound;
      deltaSum += overrideScore - rawWord;
      matchedCount += 1;
    }
  }

  if (matchedCount === 0) return base;

  // Dampened blend so multiple overrides shift sentiment intuitively without always saturating to ±1
  const shift = deltaSum * 0.65;
  const nextCompound = Number(clamp(base.compound + shift, -1, 1).toFixed(4));
  let pos = base.pos;
  let neg = base.neg;
  if (shift > 0) {
    pos = clamp(pos + shift * 0.35, 0, 1);
    neg = clamp(neg - shift * 0.2, 0, 1);
  } else {
    neg = clamp(neg + Math.abs(shift) * 0.35, 0, 1);
    pos = clamp(pos - Math.abs(shift) * 0.2, 0, 1);
  }
  const total = pos + neg;
  const neu = total >= 1 ? 0 : 1 - total;
  const norm = total >= 1 ? total : 1;

  return {
    pos: Number((pos / norm).toFixed(3)),
    neg: Number((neg / norm).toFixed(3)),
    neu: Number(neu.toFixed(3)),
    compound: nextCompound,
  };
}

export function analyzeSentiment(
  text: string,
  thresholds: SentimentThresholds = DEFAULT_THRESHOLDS,
  lexiconOverride?: CustomLexiconMap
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

  const base = vader.SentimentIntensityAnalyzer.polarity_scores(text);
  const scores = applyLexiconOverrides(text, base, lexiconOverride ?? activeCustomLexicon);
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

export function scoreRawText(
  text: string,
  lexiconOverride?: CustomLexiconMap
): PolarityScores {
  if (!text || !text.trim()) {
    return { neg: 0, neu: 1, pos: 0, compound: 0 };
  }
  const base = vader.SentimentIntensityAnalyzer.polarity_scores(text);
  return applyLexiconOverrides(text, base, lexiconOverride ?? activeCustomLexicon);
}

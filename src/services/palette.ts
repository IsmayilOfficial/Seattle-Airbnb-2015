import { PaletteMode, SentimentCategory } from '../types';

export interface SentimentPalette {
  positive: string;
  neutral: string;
  negative: string;
  accent: string;
  accentMuted: string;
  forecast: string;
  series: string[];
}

const DEFAULT_PALETTE: SentimentPalette = {
  positive: '#15803D',
  neutral: '#D97706',
  negative: '#BE123C',
  accent: '#1E5B4C',
  accentMuted: '#B7CBC3',
  forecast: '#2B5964',
  series: ['#1E5B4C', '#2B5964', '#D97706', '#BE123C', '#4F46E5'],
};

// Okabe-Ito colorblind-safe high-contrast palette
const COLORBLIND_PALETTE: SentimentPalette = {
  positive: '#0072B2',
  neutral: '#E69F00',
  negative: '#D55E00',
  accent: '#009E73',
  accentMuted: '#7AC7B3',
  forecast: '#56B4E9',
  series: ['#0072B2', '#D55E00', '#009E73', '#E69F00', '#CC79A7'],
};

export function getSentimentPalette(mode: PaletteMode = 'default'): SentimentPalette {
  return mode === 'colorblind' ? COLORBLIND_PALETTE : DEFAULT_PALETTE;
}

export function getSentimentColor(category: SentimentCategory, mode: PaletteMode = 'default'): string {
  const pal = getSentimentPalette(mode);
  if (category === 'positive') return pal.positive;
  if (category === 'negative') return pal.negative;
  return pal.neutral;
}

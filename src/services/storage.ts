import {
  RawReviewRecord,
  SavedCustomDataset,
  SentimentThresholds,
  TopicDefinition,
} from '../types';
import { DEFAULT_THRESHOLDS } from './vaderSentiment';
import { DEFAULT_TOPIC_DEFINITIONS } from './textAnalytics';

const KEYS = {
  CUSTOM_DATASETS: 'seattle_stays_custom_datasets_v1',
  ADDED_REVIEWS: 'seattle_stays_added_reviews_v1',
  THRESHOLDS: 'seattle_stays_thresholds_v1',
  TOPIC_DEFS: 'seattle_stays_topics_v1',
  CUSTOM_STOPWORDS: 'seattle_stays_stopwords_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or storage errors silently
  }
}

export function loadCustomDatasets(): SavedCustomDataset[] {
  const data = safeRead<SavedCustomDataset[]>(KEYS.CUSTOM_DATASETS, []);
  return Array.isArray(data) ? data : [];
}

export function saveCustomDatasets(datasets: SavedCustomDataset[]): void {
  safeWrite(KEYS.CUSTOM_DATASETS, datasets);
}

/**
 * Added reviews are stored keyed by datasetId so additions to Seattle Airbnb
 * or any uploaded CSV persist cleanly across reloads.
 */
export function loadAddedReviewsByDataset(): Record<string, RawReviewRecord[]> {
  const data = safeRead<Record<string, RawReviewRecord[]>>(KEYS.ADDED_REVIEWS, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveAddedReviewsByDataset(map: Record<string, RawReviewRecord[]>): void {
  safeWrite(KEYS.ADDED_REVIEWS, map);
}

export function loadThresholds(): SentimentThresholds {
  const data = safeRead<SentimentThresholds>(KEYS.THRESHOLDS, DEFAULT_THRESHOLDS);
  if (
    typeof data?.positive === 'number' &&
    typeof data?.negative === 'number' &&
    data.positive >= 0 &&
    data.positive <= 0.9 &&
    data.negative <= 0 &&
    data.negative >= -0.9
  ) {
    return data;
  }
  return DEFAULT_THRESHOLDS;
}

export function saveThresholds(thresholds: SentimentThresholds): void {
  safeWrite(KEYS.THRESHOLDS, thresholds);
}

export function loadTopicDefinitions(): TopicDefinition[] {
  const data = safeRead<TopicDefinition[] | null>(KEYS.TOPIC_DEFS, null);
  if (Array.isArray(data) && data.length > 0) {
    return data.filter(
      (t) => t && typeof t.key === 'string' && typeof t.label === 'string' && Array.isArray(t.terms)
    );
  }
  return DEFAULT_TOPIC_DEFINITIONS;
}

export function saveTopicDefinitions(topics: TopicDefinition[]): void {
  safeWrite(KEYS.TOPIC_DEFS, topics);
}

export function loadCustomStopwords(): string[] {
  const data = safeRead<string[]>(KEYS.CUSTOM_STOPWORDS, []);
  return Array.isArray(data)
    ? data.filter((w) => typeof w === 'string' && w.trim().length > 0)
    : [];
}

export function saveCustomStopwords(words: string[]): void {
  safeWrite(KEYS.CUSTOM_STOPWORDS, words);
}

export function clearAllLocalData(): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(KEYS.CUSTOM_DATASETS);
    window.localStorage.removeItem(KEYS.ADDED_REVIEWS);
    window.localStorage.removeItem(KEYS.THRESHOLDS);
    window.localStorage.removeItem(KEYS.TOPIC_DEFS);
    window.localStorage.removeItem(KEYS.CUSTOM_STOPWORDS);
  } catch {
    // ignore
  }
}

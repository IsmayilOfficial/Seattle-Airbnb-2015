import {
  AlertRule,
  AnalysisSnapshot,
  AutoTriageRule,
  ClusterStatusEntry,
  CustomLexiconMap,
  CustomReplyTemplate,
  DensityMode,
  InterventionEntry,
  ListingGoals,
  OverviewMode,
  OverviewSectionVisibility,
  PaletteMode,
  RawReviewRecord,
  ReviewAnnotation,
  ReviewFieldOverride,
  SavedBookmark,
  SavedCustomDataset,
  SavedQueryPreset,
  SentimentThresholds,
  SopChecklistItem,
  ThemeMode,
  TopicDefinition,
  WorkspaceBackupPayload,
} from '../types';
import { DEFAULT_THRESHOLDS } from './vaderSentiment';
import { DEFAULT_TOPIC_DEFINITIONS } from './textAnalytics';

const KEYS = {
  CUSTOM_DATASETS: 'seattle_stays_custom_datasets_v1',
  ADDED_REVIEWS: 'seattle_stays_added_reviews_v1',
  THRESHOLDS: 'seattle_stays_thresholds_v1',
  TOPIC_DEFS: 'seattle_stays_topics_v1',
  CUSTOM_STOPWORDS: 'seattle_stays_stopwords_v1',
  BOOKMARKS: 'seattle_stays_bookmarks_v1',
  DENSITY: 'seattle_stays_density_v1',
  OVERVIEW_SECTIONS: 'seattle_stays_overview_sections_v1',
  ANNOTATIONS: 'seattle_stays_annotations_v1',
  FIELD_OVERRIDES: 'seattle_stays_field_overrides_v1',
  CUSTOM_LEXICON: 'seattle_stays_custom_lexicon_v1',
  CUSTOM_TAGS: 'seattle_stays_custom_tags_v1',
  SUPPRESSED_DUPS: 'seattle_stays_suppressed_dups_v1',
  SNAPSHOTS: 'seattle_stays_snapshots_v1',
  REPLY_TEMPLATES: 'seattle_stays_reply_templates_v1',
  ALERT_RULES: 'seattle_stays_alert_rules_v1',
  LISTING_GOALS: 'seattle_stays_listing_goals_v1',
  COLLAPSED_GROUPS: 'seattle_stays_collapsed_groups_v1',
  CLUSTER_STATUSES: 'seattle_stays_cluster_statuses_v1',
  INTERVENTIONS: 'seattle_stays_interventions_v1',
  SAVED_QUERIES: 'seattle_stays_saved_queries_v1',
  THEME_MODE: 'seattle_stays_theme_mode_v1',
  OVERVIEW_MODE: 'seattle_stays_overview_mode_v1',
  AUTO_TRIAGE_RULES: 'seattle_stays_auto_triage_rules_v1',
  SOP_ITEMS: 'seattle_stays_sop_items_v1',
  SLA_TARGET_DAYS: 'seattle_stays_sla_target_days_v1',
  PALETTE_MODE: 'seattle_stays_palette_mode_v1',
  COHOST_ROSTER: 'seattle_stays_cohost_roster_v1',
};

export const DEFAULT_COHOST_ROSTER: string[] = [
  'Owner (You)',
  'Maya (Co-host)',
  'Apex Cleaners',
  'FixIt Handyman',
];

export const DEFAULT_AUTO_TRIAGE_RULES: AutoTriageRule[] = [
  {
    id: 'atr-negative-followup',
    name: 'Flag negative sentiment for Follow-up',
    enabled: true,
    maxCompound: -0.2,
    actionTag: 'Follow-up',
    actionStar: false,
    actionStatus: 'open',
  },
  {
    id: 'atr-low-star-star',
    name: 'Star & escalate ≤3★ reviews',
    enabled: true,
    maxRating: 3,
    actionTag: 'Follow-up',
    actionStar: true,
    actionStatus: 'working',
  },
  {
    id: 'atr-noise-watch',
    name: 'Escalate negative noise mentions',
    enabled: true,
    maxCompound: 0.1,
    topicKey: 'noise',
    actionTag: 'Follow-up',
    actionStar: false,
    actionStatus: 'open',
  },
];

export const DEFAULT_SOP_ITEMS: SopChecklistItem[] = [
  {
    id: 'sop-clean-check',
    title: 'Photo-verify bathroom grout, shower glass & fresh linen crispness',
    topicLabel: 'Cleanliness',
    frequency: 'Every turnover',
    completed: false,
  },
  {
    id: 'sop-noise-pack',
    title: 'Test white-noise machine & verify bedroom window seals',
    topicLabel: 'Noise',
    frequency: 'Weekly',
    completed: false,
  },
  {
    id: 'sop-lock-battery',
    title: 'Check smart-lock battery >40% & confirm check-in code message sent',
    topicLabel: 'Check-in',
    frequency: 'Every turnover',
    completed: false,
  },
];

export const DEFAULT_SAVED_QUERIES: SavedQueryPreset[] = [
  { id: 'q-noise', label: 'Noise w/o quiet', query: 'noise AND NOT quiet' },
  { id: 'q-clean', label: 'Spotless / clean', query: 'clean OR spotless' },
  { id: 'q-checkin', label: 'Check-in friction', query: '(checkin OR "check-in" OR keys) AND NOT easy' },
  { id: 'q-wifi', label: 'Remote work / WiFi', query: 'wifi OR desk OR remote' },
];

export const DEFAULT_INTERVENTIONS: InterventionEntry[] = [
  {
    id: 'int-soundproof',
    title: 'Added acoustic door seals & white-noise units',
    date: '2015-08-01',
    listingId: '',
    note: 'Baseline sample milestone to preview before vs. after sentiment shift.',
  },
];

export const DEFAULT_REVIEW_TAGS = ['Follow-up', 'Resolved', 'Highlight'];

export const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'rule-low-listing',
    name: 'Low listing sentiment',
    metric: 'listing_sentiment',
    comparator: 'lt',
    threshold: 0.25,
    enabled: true,
  },
  {
    id: 'rule-high-neg',
    name: 'High negative review share',
    metric: 'listing_negative_pct',
    comparator: 'gt',
    threshold: 25,
    enabled: true,
  },
  {
    id: 'rule-mismatches',
    name: 'Mismatch spike',
    metric: 'mismatch_count',
    comparator: 'gte',
    threshold: 3,
    enabled: true,
  },
];

export const DEFAULT_LISTING_GOALS: ListingGoals = {
  minAvgCompound: 0.45,
  minAvgRating: 4.5,
  maxNegativePct: 15,
  minPositivePct: 65,
};

export const DEFAULT_COLLAPSED_GROUPS: Record<string, boolean> = {
  trends: false,
  drivers: true,
  valueAndGoals: false,
  topicsAndClusters: false,
  dataAndListings: true,
};

export const DEFAULT_REPLY_TEMPLATES: CustomReplyTemplate[] = [
  {
    id: 'tpl-warm-welcome',
    name: 'Repeat-guest thank you',
    sentiment: 'positive',
    body: 'Hi {{guest}}, thank you so much for staying at {{listing}}! We are thrilled the {{topic}} stood out during your visit and would love to welcome you back to Seattle anytime.',
  },
  {
    id: 'tpl-noise-fix',
    name: 'Noise follow-up',
    sentiment: 'negative',
    body: 'Hi {{guest}}, thank you for candid feedback on {{listing}}. We are sorry the noise affected your rest and have added a white-noise machine plus extra acoustic sealing. Please reach out before your next Seattle trip.',
  },
];

export const DEFAULT_OVERVIEW_SECTIONS: OverviewSectionVisibility = {
  executiveTakeaway: true,
  metrics: true,
  distribution: true,
  mapAndRatings: true,
  trends: true,
  sparklines: true,
  seasonality: true,
  driverLiftAndStats: true,
  periodCompare: true,
  valueAndMismatches: true,
  breakdowns: true,
  topics: true,
  topicCoOccurrence: true,
  phraseContrast: true,
  listingsAndKeywords: true,
  healthAudit: true,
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

export function loadBookmarks(): SavedBookmark[] {
  const data = safeRead<SavedBookmark[]>(KEYS.BOOKMARKS, []);
  return Array.isArray(data) ? data.filter((b) => b && b.id && b.name && b.filters) : [];
}

export function saveBookmarks(bookmarks: SavedBookmark[]): void {
  safeWrite(KEYS.BOOKMARKS, bookmarks);
}

export function loadDensity(): DensityMode {
  const val = safeRead<DensityMode>(KEYS.DENSITY, 'comfortable');
  return val === 'compact' ? 'compact' : 'comfortable';
}

export function saveDensity(density: DensityMode): void {
  safeWrite(KEYS.DENSITY, density);
}

export function buildWorkspaceBackup(
  state: Omit<WorkspaceBackupPayload, 'version' | 'exportedAt'>
): WorkspaceBackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function parseWorkspaceBackup(jsonText: string): WorkspaceBackupPayload {
  const parsed = JSON.parse(jsonText) as Partial<WorkspaceBackupPayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must be a valid JSON object.');
  }
  return {
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    thresholds:
      parsed.thresholds &&
      typeof parsed.thresholds.positive === 'number' &&
      typeof parsed.thresholds.negative === 'number'
        ? parsed.thresholds
        : DEFAULT_THRESHOLDS,
    topicDefinitions:
      Array.isArray(parsed.topicDefinitions) && parsed.topicDefinitions.length > 0
        ? parsed.topicDefinitions
        : DEFAULT_TOPIC_DEFINITIONS,
    customStopwords: Array.isArray(parsed.customStopwords) ? parsed.customStopwords : [],
    customDatasets: Array.isArray(parsed.customDatasets) ? parsed.customDatasets : [],
    addedReviewsByDataset:
      parsed.addedReviewsByDataset && typeof parsed.addedReviewsByDataset === 'object'
        ? parsed.addedReviewsByDataset
        : {},
    bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
    density: parsed.density === 'compact' ? 'compact' : 'comfortable',
    overviewSections:
      parsed.overviewSections && typeof parsed.overviewSections === 'object'
        ? { ...DEFAULT_OVERVIEW_SECTIONS, ...parsed.overviewSections }
        : DEFAULT_OVERVIEW_SECTIONS,
    annotationsByDataset:
      parsed.annotationsByDataset && typeof parsed.annotationsByDataset === 'object'
        ? parsed.annotationsByDataset
        : {},
    fieldOverridesByDataset:
      parsed.fieldOverridesByDataset && typeof parsed.fieldOverridesByDataset === 'object'
        ? parsed.fieldOverridesByDataset
        : {},
    customLexicon:
      parsed.customLexicon && typeof parsed.customLexicon === 'object'
        ? parsed.customLexicon
        : {},
    customTags:
      Array.isArray(parsed.customTags) && parsed.customTags.length > 0
        ? parsed.customTags.filter((t) => typeof t === 'string' && t.trim())
        : DEFAULT_REVIEW_TAGS,
    suppressedDuplicatesByDataset:
      parsed.suppressedDuplicatesByDataset &&
      typeof parsed.suppressedDuplicatesByDataset === 'object'
        ? parsed.suppressedDuplicatesByDataset
        : {},
    snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    customReplyTemplates:
      Array.isArray(parsed.customReplyTemplates) && parsed.customReplyTemplates.length > 0
        ? parsed.customReplyTemplates
        : DEFAULT_REPLY_TEMPLATES,
    alertRules: Array.isArray(parsed.alertRules) ? parsed.alertRules : DEFAULT_ALERT_RULES,
    listingGoals:
      parsed.listingGoals && typeof parsed.listingGoals === 'object'
        ? { ...DEFAULT_LISTING_GOALS, ...parsed.listingGoals }
        : DEFAULT_LISTING_GOALS,
    collapsedGroups:
      parsed.collapsedGroups && typeof parsed.collapsedGroups === 'object'
        ? { ...DEFAULT_COLLAPSED_GROUPS, ...parsed.collapsedGroups }
        : DEFAULT_COLLAPSED_GROUPS,
    clusterStatusesByDataset:
      parsed.clusterStatusesByDataset && typeof parsed.clusterStatusesByDataset === 'object'
        ? parsed.clusterStatusesByDataset
        : {},
    interventions: Array.isArray(parsed.interventions)
      ? parsed.interventions
      : DEFAULT_INTERVENTIONS,
    savedQueries:
      Array.isArray(parsed.savedQueries) && parsed.savedQueries.length > 0
        ? parsed.savedQueries
        : DEFAULT_SAVED_QUERIES,
    themeMode: parsed.themeMode === 'dark' ? 'dark' : 'light',
    overviewMode:
      parsed.overviewMode === 'executive' ||
      parsed.overviewMode === 'ops' ||
      parsed.overviewMode === 'pricing' ||
      parsed.overviewMode === 'all'
        ? parsed.overviewMode
        : 'all',
    autoTriageRules: Array.isArray(parsed.autoTriageRules)
      ? parsed.autoTriageRules
      : DEFAULT_AUTO_TRIAGE_RULES,
    sopItems: Array.isArray(parsed.sopItems) ? parsed.sopItems : DEFAULT_SOP_ITEMS,
    slaTargetDays:
      typeof parsed.slaTargetDays === 'number' && parsed.slaTargetDays >= 1
        ? parsed.slaTargetDays
        : 3,
    paletteMode: parsed.paletteMode === 'colorblind' ? 'colorblind' : 'default',
    coHostRoster:
      Array.isArray(parsed.coHostRoster) && parsed.coHostRoster.length > 0
        ? parsed.coHostRoster.filter((n) => typeof n === 'string' && n.trim())
        : DEFAULT_COHOST_ROSTER,
  };
}

export function loadSnapshots(): AnalysisSnapshot[] {
  const data = safeRead<AnalysisSnapshot[]>(KEYS.SNAPSHOTS, []);
  return Array.isArray(data) ? data.filter((s) => s && s.id && s.name) : [];
}

export function saveSnapshots(snapshots: AnalysisSnapshot[]): void {
  safeWrite(KEYS.SNAPSHOTS, snapshots);
}

export function loadReplyTemplates(): CustomReplyTemplate[] {
  const data = safeRead<CustomReplyTemplate[] | null>(KEYS.REPLY_TEMPLATES, null);
  if (Array.isArray(data)) return data.filter((t) => t && t.id && t.name && t.body);
  return DEFAULT_REPLY_TEMPLATES;
}

export function saveReplyTemplates(templates: CustomReplyTemplate[]): void {
  safeWrite(KEYS.REPLY_TEMPLATES, templates);
}

export function loadAlertRules(): AlertRule[] {
  const data = safeRead<AlertRule[] | null>(KEYS.ALERT_RULES, null);
  if (Array.isArray(data)) return data.filter((r) => r && r.id && r.name && r.metric);
  return DEFAULT_ALERT_RULES;
}

export function saveAlertRules(rules: AlertRule[]): void {
  safeWrite(KEYS.ALERT_RULES, rules);
}

export function loadListingGoals(): ListingGoals {
  const data = safeRead<Partial<ListingGoals> | null>(KEYS.LISTING_GOALS, null);
  return data && typeof data === 'object'
    ? { ...DEFAULT_LISTING_GOALS, ...data }
    : DEFAULT_LISTING_GOALS;
}

export function saveListingGoals(goals: ListingGoals): void {
  safeWrite(KEYS.LISTING_GOALS, goals);
}

export function loadCollapsedGroups(): Record<string, boolean> {
  const data = safeRead<Record<string, boolean> | null>(KEYS.COLLAPSED_GROUPS, null);
  return data && typeof data === 'object'
    ? { ...DEFAULT_COLLAPSED_GROUPS, ...data }
    : DEFAULT_COLLAPSED_GROUPS;
}

export function saveCollapsedGroups(groups: Record<string, boolean>): void {
  safeWrite(KEYS.COLLAPSED_GROUPS, groups);
}

export function loadOverviewSections(): OverviewSectionVisibility {
  const data = safeRead<Partial<OverviewSectionVisibility> | null>(KEYS.OVERVIEW_SECTIONS, null);
  return data && typeof data === 'object'
    ? { ...DEFAULT_OVERVIEW_SECTIONS, ...data }
    : DEFAULT_OVERVIEW_SECTIONS;
}

export function saveOverviewSections(sections: OverviewSectionVisibility): void {
  safeWrite(KEYS.OVERVIEW_SECTIONS, sections);
}

export function loadAnnotationsByDataset(): Record<string, Record<string, ReviewAnnotation>> {
  const data = safeRead<Record<string, Record<string, ReviewAnnotation>>>(KEYS.ANNOTATIONS, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveAnnotationsByDataset(
  map: Record<string, Record<string, ReviewAnnotation>>
): void {
  safeWrite(KEYS.ANNOTATIONS, map);
}

export function loadFieldOverridesByDataset(): Record<string, Record<string, ReviewFieldOverride>> {
  const data = safeRead<Record<string, Record<string, ReviewFieldOverride>>>(
    KEYS.FIELD_OVERRIDES,
    {}
  );
  return data && typeof data === 'object' ? data : {};
}

export function saveFieldOverridesByDataset(
  map: Record<string, Record<string, ReviewFieldOverride>>
): void {
  safeWrite(KEYS.FIELD_OVERRIDES, map);
}

export function loadCustomLexicon(): CustomLexiconMap {
  const data = safeRead<CustomLexiconMap>(KEYS.CUSTOM_LEXICON, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveCustomLexicon(lexicon: CustomLexiconMap): void {
  safeWrite(KEYS.CUSTOM_LEXICON, lexicon);
}

export function loadCustomTags(): string[] {
  const data = safeRead<string[] | null>(KEYS.CUSTOM_TAGS, null);
  if (Array.isArray(data) && data.length > 0) {
    return data.filter((t) => typeof t === 'string' && t.trim().length > 0);
  }
  return DEFAULT_REVIEW_TAGS;
}

export function saveCustomTags(tags: string[]): void {
  safeWrite(KEYS.CUSTOM_TAGS, tags);
}

export function loadSuppressedDuplicatesByDataset(): Record<string, string[]> {
  const data = safeRead<Record<string, string[]>>(KEYS.SUPPRESSED_DUPS, {});
  return data && typeof data === 'object' ? data : {};
}

export function saveSuppressedDuplicatesByDataset(map: Record<string, string[]>): void {
  safeWrite(KEYS.SUPPRESSED_DUPS, map);
}

export function loadClusterStatusesByDataset(): Record<
  string,
  Record<string, ClusterStatusEntry>
> {
  const data = safeRead<Record<string, Record<string, ClusterStatusEntry>>>(
    KEYS.CLUSTER_STATUSES,
    {}
  );
  return data && typeof data === 'object' ? data : {};
}

export function saveClusterStatusesByDataset(
  map: Record<string, Record<string, ClusterStatusEntry>>
): void {
  safeWrite(KEYS.CLUSTER_STATUSES, map);
}

export function loadInterventions(): InterventionEntry[] {
  const data = safeRead<InterventionEntry[] | null>(KEYS.INTERVENTIONS, null);
  if (Array.isArray(data)) return data.filter((i) => i && i.id && i.title && i.date);
  return DEFAULT_INTERVENTIONS;
}

export function saveInterventions(items: InterventionEntry[]): void {
  safeWrite(KEYS.INTERVENTIONS, items);
}

export function loadSavedQueries(): SavedQueryPreset[] {
  const data = safeRead<SavedQueryPreset[] | null>(KEYS.SAVED_QUERIES, null);
  if (Array.isArray(data)) return data.filter((q) => q && q.id && q.label && q.query);
  return DEFAULT_SAVED_QUERIES;
}

export function saveSavedQueries(items: SavedQueryPreset[]): void {
  safeWrite(KEYS.SAVED_QUERIES, items);
}

export function loadThemeMode(): ThemeMode {
  const val = safeRead<ThemeMode>(KEYS.THEME_MODE, 'light');
  return val === 'dark' ? 'dark' : 'light';
}

export function saveThemeMode(mode: ThemeMode): void {
  safeWrite(KEYS.THEME_MODE, mode);
}

export function loadOverviewMode(): OverviewMode {
  const val = safeRead<OverviewMode>(KEYS.OVERVIEW_MODE, 'all');
  return val === 'executive' || val === 'ops' || val === 'pricing' || val === 'all' ? val : 'all';
}

export function saveOverviewMode(mode: OverviewMode): void {
  safeWrite(KEYS.OVERVIEW_MODE, mode);
}

export function loadAutoTriageRules(): AutoTriageRule[] {
  const data = safeRead<AutoTriageRule[] | null>(KEYS.AUTO_TRIAGE_RULES, null);
  if (Array.isArray(data)) return data.filter((r) => r && r.id && r.name);
  return DEFAULT_AUTO_TRIAGE_RULES;
}

export function saveAutoTriageRules(rules: AutoTriageRule[]): void {
  safeWrite(KEYS.AUTO_TRIAGE_RULES, rules);
}

export function loadSopItems(): SopChecklistItem[] {
  const data = safeRead<SopChecklistItem[] | null>(KEYS.SOP_ITEMS, null);
  if (Array.isArray(data)) return data.filter((i) => i && i.id && i.title);
  return DEFAULT_SOP_ITEMS;
}

export function saveSopItems(items: SopChecklistItem[]): void {
  safeWrite(KEYS.SOP_ITEMS, items);
}

export function loadSlaTargetDays(): number {
  const val = safeRead<number>(KEYS.SLA_TARGET_DAYS, 3);
  return typeof val === 'number' && val >= 1 && val <= 30 ? val : 3;
}

export function saveSlaTargetDays(days: number): void {
  safeWrite(KEYS.SLA_TARGET_DAYS, days);
}

export function loadPaletteMode(): PaletteMode {
  const val = safeRead<PaletteMode>(KEYS.PALETTE_MODE, 'default');
  return val === 'colorblind' ? 'colorblind' : 'default';
}

export function savePaletteMode(mode: PaletteMode): void {
  safeWrite(KEYS.PALETTE_MODE, mode);
}

export function loadCoHostRoster(): string[] {
  const data = safeRead<string[] | null>(KEYS.COHOST_ROSTER, null);
  if (Array.isArray(data) && data.length > 0) {
    return data.filter((n) => typeof n === 'string' && n.trim().length > 0);
  }
  return DEFAULT_COHOST_ROSTER;
}

export function saveCoHostRoster(roster: string[]): void {
  safeWrite(KEYS.COHOST_ROSTER, roster);
}

export function clearAllLocalData(): void {
  try {
    if (typeof window === 'undefined') return;
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore
  }
}

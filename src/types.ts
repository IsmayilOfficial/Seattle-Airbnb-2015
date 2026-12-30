export type SentimentCategory = 'positive' | 'neutral' | 'negative';

export type TopicKey = string;

export interface TopicDefinition {
  key: TopicKey;
  label: string;
  description: string;
  terms: string[];
  isCustom?: boolean;
}

export type TabKey = 'overview' | 'listings' | 'compare' | 'keywords' | 'reviews' | 'triage';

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
  neighborhood?: string;
  nightlyPrice?: number;
  isLocal?: boolean;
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

export interface NeighborhoodMetrics {
  neighborhood: string;
  listingCount: number;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  avgPrice: number | null;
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

export interface MonthlyTrendPoint {
  month: string; // e.g., '2015-05'
  label: string; // e.g., 'May 15'
  count: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
}

export interface MismatchReview {
  review: ReviewRecord;
  expectedSentiment: SentimentCategory;
  gap: number;
  mismatchType: 'rating_high_text_low' | 'rating_low_text_high';
}

export interface TopicInsight {
  key: TopicKey;
  label: string;
  description: string;
  isCustom?: boolean;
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
  listingMeta?: Record<string, ListingMeta>;
}

export interface ScoreRangeFilter {
  id: string;
  label: string;
  min: number;
  max: number;
}

export interface RatingDistributionPoint {
  star: number;
  label: string;
  count: number;
  pct: number;
  avgCompound: number;
}

export interface RoomTypeMetric {
  roomType: string;
  listingCount: number;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  avgPrice: number | null;
  positivePct: number;
}

export interface HostMetric {
  hostName: string;
  listingIds: string[];
  listingCount: number;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  negativePct: number;
}

export interface ListingBaselineDeltas {
  neighborhoodName: string;
  hoodSentimentDelta: number | null;
  citySentimentDelta: number;
  hoodRatingDelta: number | null;
  cityRatingDelta: number | null;
  hoodPriceDelta: number | null;
  cityPriceDelta: number | null;
}

export interface ListingScorecard {
  listing: ListingMetrics;
  grade: string;
  scoreOutOf100: number;
  strengths: string[];
  watchouts: string[];
  topPhrases: string[];
  mismatchCount: number;
  baselines?: ListingBaselineDeltas;
}

export type DensityMode = 'comfortable' | 'compact';

export interface DriverLiftItem {
  id: string;
  label: string;
  kind: 'topic' | 'term';
  countWith: number;
  countWithout: number;
  avgWith: number;
  avgWithout: number;
  lift: number;
}

export interface SummaryStats {
  count: number;
  mean: number;
  median: number;
  q1: number;
  q3: number;
  iqr: number;
  stdDev: number;
  skewness: number;
  min: number;
  max: number;
  avgWordCount: number;
  ratingCorrelation: number | null; // Pearson r between rating & compound
  ratedCount: number;
}

export interface PeriodBucketMetric {
  label: string;
  count: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  negativePct: number;
}

export interface PeriodComparisonResult {
  hasDates: boolean;
  splitLabel: string;
  firstHalf: PeriodBucketMetric & { rangeLabel: string };
  secondHalf: PeriodBucketMetric & { rangeLabel: string };
  compoundDelta: number;
  ratingDelta: number | null;
  volumeDeltaPct: number;
}

export interface DataHealthIssue {
  id: string;
  label: string;
  count: number;
  severity: 'ok' | 'info' | 'warning';
  description: string;
  sampleIds: Array<string | number>;
}

export interface OverviewSectionVisibility {
  executiveTakeaway: boolean;
  metrics: boolean;
  distribution: boolean;
  mapAndRatings: boolean;
  trends: boolean;
  sparklines: boolean;
  seasonality: boolean;
  driverLiftAndStats: boolean;
  periodCompare: boolean;
  valueAndMismatches: boolean;
  breakdowns: boolean;
  topics: boolean;
  topicCoOccurrence: boolean;
  phraseContrast: boolean;
  listingsAndKeywords: boolean;
  healthAudit: boolean;
}

export type TriageWorkflowStatus = 'open' | 'working' | 'resolved';

export interface HandoffLogEntry {
  at: string;
  actor: string;
  action: string;
}

export interface ReviewAnnotation {
  starred?: boolean;
  note?: string;
  tags?: string[];
  followUpSince?: string;
  workflowStatus?: TriageWorkflowStatus;
  repliedAt?: string;
  assignee?: string;
  handoffLog?: HandoffLogEntry[];
}

export interface ReviewFieldOverride {
  rating?: number | null;
  date?: string;
}

export type CustomLexiconMap = Record<string, number>; // word -> override score (-1.0 to +1.0)

export interface TopicCoOccurrenceCell {
  rowKey: TopicKey;
  colKey: TopicKey;
  count: number;
  pctOfRow: number;
  avgCompound: number | null;
}

export interface TopicCoOccurrenceMatrix {
  topics: Array<{ key: TopicKey; label: string; total: number }>;
  cells: TopicCoOccurrenceCell[][];
  maxOffDiagonal: number;
}

export interface PhraseContrastItem {
  phrase: string;
  count: number;
  avgCompound: number;
  side: 'positive' | 'negative';
}

export interface ExecutiveTakeaway {
  headline: string;
  bullets: Array<{ label: string; detail: string; tone: 'positive' | 'neutral' | 'warning' }>;
}

export interface ActiveFilters {
  sentiment: SentimentCategory | 'all';
  listingId: string;
  neighborhood: string;
  topic: TopicKey | '';
  topicB: TopicKey | '';
  keyword: string;
  month: string;
  dateFrom: string;
  dateTo: string;
  rating: number | null;
  mismatchOnly: boolean;
  starredOnly: boolean;
  tag: string;
  scoreRange: ScoreRangeFilter | null;
  search: string;
}

export interface SavedBookmark {
  id: string;
  name: string;
  filters: ActiveFilters;
  createdAt: string;
}

export interface AnalysisSnapshot {
  id: string;
  name: string;
  createdAt: string;
  datasetLabel: string;
  totalReviews: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  mismatchCount: number;
  thresholds: SentimentThresholds;
  lexiconCount: number;
  topNeighborhood: string;
  weakestNeighborhood: string;
}

export interface CustomReplyTemplate {
  id: string;
  name: string;
  sentiment: SentimentCategory | 'any';
  body: string;
}

export interface NeighborhoodSparklineItem {
  neighborhood: string;
  reviewCount: number;
  avgCompound: number;
  delta: number; // latest month minus earliest month
  points: Array<{ month: string; label: string; avgCompound: number; count: number }>;
}

export type AlertRuleMetric =
  | 'listing_sentiment'
  | 'neighborhood_sentiment'
  | 'listing_negative_pct'
  | 'listing_rating'
  | 'mismatch_count';

export interface AlertRule {
  id: string;
  name: string;
  metric: AlertRuleMetric;
  comparator: 'lt' | 'gt' | 'gte';
  threshold: number;
  enabled: boolean;
}

export interface TriggeredAlert {
  ruleId: string;
  ruleName: string;
  subjectLabel: string;
  subjectType: 'listing' | 'neighborhood' | 'dataset';
  subjectId: string;
  actualValue: number;
  threshold: number;
  metric: AlertRuleMetric;
  message: string;
}

export interface ListingGoals {
  minAvgCompound: number;
  minAvgRating: number;
  maxNegativePct: number;
  minPositivePct: number;
}

export interface ComplaintCluster {
  id: string;
  label: string;
  topicKey: TopicKey | 'general';
  phrase: string;
  count: number;
  shareOfCriticalPct: number;
  avgCompound: number;
  sampleComment: string;
  sampleListingId: string;
  reviewIds: Array<string | number>;
}

export interface LengthScatterPoint {
  id: string | number;
  listingId: string;
  wordCount: number;
  compound: number;
  rating: number | null;
  sentiment: SentimentCategory;
  excerpt: string;
}

export interface LengthCorrelationResult {
  points: LengthScatterPoint[];
  pearsonR: number | null;
  avgWordsPositive: number | null;
  avgWordsNegative: number | null;
}

export type OverviewGroupKey =
  | 'trends'
  | 'drivers'
  | 'valueAndGoals'
  | 'topicsAndClusters'
  | 'dataAndListings';

export interface SentenceSentiment {
  text: string;
  compound: number;
  sentiment: SentimentCategory;
  topics: TopicKey[];
}

export interface AspectSentiment {
  topicKey: TopicKey;
  label: string;
  compound: number;
  sentiment: SentimentCategory;
  sentenceCount: number;
}

export type ClusterStatus = 'open' | 'in_progress' | 'fixed';

export interface ClusterStatusEntry {
  status: ClusterStatus;
  note?: string;
  updatedAt: string;
}

export interface NearDuplicateGroup {
  id: string;
  similarity: number;
  reviewIds: Array<string | number>;
  primaryId: string | number;
  excerpt: string;
  listingIds: string[];
}

export interface TrendAnomaly {
  month: string;
  label: string;
  zScore: number;
  kind: 'drop' | 'spike';
  avgCompound: number;
  baselineMean: number;
}

export interface InterventionEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  listingId: string; // '' or 'all' for portfolio-wide
  note?: string;
}

export interface SavedQueryPreset {
  id: string;
  label: string;
  query: string;
}

export interface ForecastPoint {
  month: string;
  label: string;
  forecast: number;
  upper: number;
  lower: number;
}

export interface ChangePointResult {
  month: string;
  label: string;
  beforeMean: number;
  afterMean: number;
  delta: number;
  beforeCount: number;
  afterCount: number;
}

export interface MomentumPoint {
  listingId: string;
  title: string;
  neighborhood: string;
  avgCompound: number;
  momentum: number; // second half minus first half
  reviewCount: number;
  quadrant: 'star' | 'rising' | 'watch' | 'at_risk';
}

export interface HostPortfolioRow {
  hostName: string;
  listingCount: number;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  passCount: number;
  missCount: number;
  openFollowUps: number;
  worstTopic: string;
}

export type ThemeMode = 'light' | 'dark';

export type PersonaPresetKey = 'all' | 'at_risk' | 'mismatches' | 'recent';

export interface PriceBandMetric {
  id: string;
  label: string;
  minPrice: number;
  maxPrice: number;
  listingCount: number;
  reviewCount: number;
  avgCompound: number;
  avgRating: number | null;
  positivePct: number;
  valueScore: number; // sentiment per $100 normalized
  isSweetSpot: boolean;
}

export interface PricingElasticitySummary {
  bands: PriceBandMetric[];
  sweetSpot: PriceBandMetric | null;
  elasticitySlope: number | null; // compound change per +$100/night
  pearsonR: number | null;
  pricedListingCount: number;
}

export interface ActionChecklistItem {
  id: string;
  kind: 'win' | 'fix';
  title: string;
  detail: string;
  metric?: string;
  priority?: 'high' | 'medium';
}

export interface ListingActionChecklist {
  wins: ActionChecklistItem[];
  fixes: ActionChecklistItem[];
}

export interface ResponseSlaSummary {
  totalTracked: number;
  repliedCount: number;
  pendingCount: number;
  avgResponseDays: number | null;
  onTimePct: number | null;
  targetDays: number;
  overdueCount: number;
  byStatus: {
    open: number;
    working: number;
    resolved: number;
  };
}

export interface CalendarLoadCell {
  month: string; // e.g. '2015-08'
  monthLabel: string; // e.g. 'Aug 15'
  weekday: number; // 0=Sun..6=Sat
  count: number;
  avgCompound: number | null;
  negativeCount: number;
}

export interface ActivityTimelinePoint {
  month: string;
  label: string;
  count: number;
  avgCompound: number;
  interventions: InterventionEntry[];
}

export type OverviewMode = 'executive' | 'ops' | 'pricing' | 'all';

export interface RevenueRiskListing {
  listingId: string;
  title: string;
  neighborhood: string;
  nightlyPrice: number;
  avgRating: number | null;
  avgCompound: number;
  negativePct: number;
  reviewCount: number;
  superhostStatus: 'safe' | 'watch' | 'at_risk';
  monthlyRevenueAtRisk: number;
  riskReasons: string[];
}

export interface RevenueRiskSummary {
  totalMonthlyRisk: number;
  annualizedRisk: number;
  atRiskListingsCount: number;
  superhostAtRiskCount: number;
  superhostWatchCount: number;
  portfolioAvgRating: number | null;
  listings: RevenueRiskListing[];
}

export interface TopicVelocityItem {
  key: TopicKey;
  label: string;
  earlierCompound: number;
  recentCompound: number;
  deltaCompound: number;
  earlierCount: number;
  recentCount: number;
  direction: 'rising' | 'falling' | 'steady';
}

export interface NeighborhoodGapRow {
  neighborhood: string;
  listingCount: number;
  reviewCount: number;
  avgPrice: number | null;
  priceDeltaVsCity: number | null;
  avgCompound: number;
  sentimentDeltaVsCity: number;
  strongestTopic: string;
  weakestTopic: string;
  positioning: 'premium_leader' | 'value_gem' | 'overpriced_risk' | 'needs_polish';
}

export interface AutoTriageRule {
  id: string;
  name: string;
  enabled: boolean;
  maxCompound?: number;
  maxRating?: number;
  topicKey?: string;
  actionTag: string;
  actionStar: boolean;
  actionStatus: TriageWorkflowStatus;
}

export interface SopChecklistItem {
  id: string;
  title: string;
  topicLabel: string;
  frequency: 'Every turnover' | 'Weekly' | 'Monthly';
  completed: boolean;
  sourceClusterId?: string;
}

export type PaletteMode = 'default' | 'colorblind';

export type UrgencyCategory =
  | 'refund_risk'
  | 'lockout_access'
  | 'pest_hygiene'
  | 'safety_hazard';

export type UrgencySeverity = 'critical' | 'high' | 'medium';

export interface UrgencySignal {
  review: ReviewRecord;
  listingTitle: string;
  category: UrgencyCategory;
  categoryLabel: string;
  severity: UrgencySeverity;
  matchedTerms: string[];
}

export interface UrgencySummary {
  totalFlagged: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  byCategory: Record<UrgencyCategory, number>;
  signals: UrgencySignal[];
}

export interface WhatIfSimulationInput {
  listingId: string; // '' for portfolio-wide
  targetTopicKeys: TopicKey[];
  fixRatePct: number; // 25..100
  nightlyPriceDelta: number; // -30..+60
}

export interface WhatIfSimulationResult {
  scopeLabel: string;
  reviewCount: number;
  affectedNegativeCount: number;
  fixedCount: number;
  currentCompound: number;
  projectedCompound: number;
  currentNegativePct: number;
  projectedNegativePct: number;
  currentPositivePct: number;
  projectedPositivePct: number;
  currentRating: number | null;
  projectedRating: number | null;
  superhostBefore: 'safe' | 'watch' | 'at_risk';
  superhostAfter: 'safe' | 'watch' | 'at_risk';
  monthlyRevenueSaved: number;
  monthlyPriceUpside: number;
}

export interface TopicDriftTopicMeta {
  key: TopicKey;
  label: string;
  totalMentions: number;
  deltaSharePct: number;
}

export interface TopicDriftPoint {
  month: string;
  label: string;
  totalReviews: number;
  shares: Record<string, number>;
  sentiments: Record<string, number | null>;
}

export interface TopicDriftSeries {
  topics: TopicDriftTopicMeta[];
  points: TopicDriftPoint[];
}

export interface WorkspaceBackupPayload {
  version: 1;
  exportedAt: string;
  thresholds: SentimentThresholds;
  topicDefinitions: TopicDefinition[];
  customStopwords: string[];
  customDatasets: SavedCustomDataset[];
  addedReviewsByDataset: Record<string, RawReviewRecord[]>;
  bookmarks: SavedBookmark[];
  density: DensityMode;
  overviewSections?: OverviewSectionVisibility;
  annotationsByDataset?: Record<string, Record<string, ReviewAnnotation>>;
  fieldOverridesByDataset?: Record<string, Record<string, ReviewFieldOverride>>;
  customLexicon?: CustomLexiconMap;
  customTags?: string[];
  suppressedDuplicatesByDataset?: Record<string, string[]>;
  snapshots?: AnalysisSnapshot[];
  customReplyTemplates?: CustomReplyTemplate[];
  alertRules?: AlertRule[];
  listingGoals?: ListingGoals;
  collapsedGroups?: Record<string, boolean>;
  clusterStatusesByDataset?: Record<string, Record<string, ClusterStatusEntry>>;
  interventions?: InterventionEntry[];
  savedQueries?: SavedQueryPreset[];
  themeMode?: ThemeMode;
  overviewMode?: OverviewMode;
  autoTriageRules?: AutoTriageRule[];
  sopItems?: SopChecklistItem[];
  slaTargetDays?: number;
  paletteMode?: PaletteMode;
  coHostRoster?: string[];
}

export type JourneyStageKey = 'booking' | 'checkin' | 'stay' | 'checkout';

export interface GuestJourneyStageMetric {
  stage: JourneyStageKey;
  label: string;
  subtitle: string;
  mentionCount: number;
  positiveCount: number;
  negativeCount: number;
  positivePct: number;
  negativePct: number;
  avgCompound: number;
  delightIndex: number; // 0..100
  samplePraise?: ReviewRecord;
  sampleFriction?: ReviewRecord;
  reviewIds: Array<string | number>;
  searchQuery: string;
}

export interface AmenityGapMetric {
  key: string;
  label: string;
  mentionCount: number;
  negativeCount: number;
  negativePct: number;
  avgCompound: number;
  severity: 'high' | 'medium' | 'low';
  affectedListings: Array<{ listingId: string; title: string; negativeCount: number }>;
  sampleReview?: ReviewRecord;
  searchQuery: string;
}

export interface GeneratedDisclaimer {
  id: string;
  topicLabel: string;
  title: string;
  warmText: string;
  conciseText: string;
  mentionCount: number;
  avgCompound: number;
}

export interface ReplyQualityCheck {
  score: number; // 0..100
  verdict: 'Strong' | 'Good' | 'Needs polish';
  wordCount: number;
  replyCompound: number;
  hasEmpathy: boolean;
  hasActionPlan: boolean;
  hasSignOff: boolean;
  defensivePhrases: string[];
  tips: string[];
}


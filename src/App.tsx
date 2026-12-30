import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ActiveFilters,
  AlertRule,
  AnalysisSnapshot,
  AutoTriageRule,
  ClusterStatus,
  ClusterStatusEntry,
  ComplaintCluster,
  CustomLexiconMap,
  CustomReplyTemplate,
  DensityMode,
  DataHealthIssue,
  DriverLiftItem,
  InterventionEntry,
  ListingGoals,
  ListingMeta,
  NearDuplicateGroup,
  OverviewMode,
  OverviewSectionVisibility,
  PaletteMode,
  PersonaPresetKey,
  RawReviewRecord,
  ReviewAnnotation,
  ReviewFieldOverride,
  ReviewRecord,
  SavedBookmark,
  SavedCustomDataset,
  SavedQueryPreset,
  SentimentCategory,
  SentimentThresholds,
  SopChecklistItem,
  TabKey,
  ThemeMode,
  TopicDefinition,
  TopicKey,
  TriggeredAlert,
  WorkspaceBackupPayload,
} from './types';
import {
  SEATTLE_AIRBNB_REVIEWS,
  SEATTLE_LISTING_META,
} from './data/airbnbSampleReviews';
import { BUNDLED_REVIEWS } from './data/processedReviews';
import {
  applyThresholds,
  attachScorecardBaselines,
  buildListingScorecard,
  computeDatasetHealthAudit,
  computeDriverLift,
  computeExecutiveTakeaway,
  computeHistogramBins,
  computeHostMetrics,
  computeListingMetrics,
  computeMonthlyTrends,
  computeNeighborhoodMetrics,
  computeNeighborhoodSparklines,
  computePeriodComparison,
  computePhraseContrast,
  computeRatingDistribution,
  computeRatingMismatches,
  computeRoomTypeMetrics,
  computeSeasonalAndWeekdayMetrics,
  computeSentimentOverview,
  computeSummaryStats,
  computeTopicCoOccurrence,
  computeTopicInsights,
  DEFAULT_TOPIC_DEFINITIONS,
  enrichRawReviews,
  findDuplicateIdsToSuppress,
  resetWordScoreCache,
} from './services/textAnalytics';
import {
  buildWorkspaceBackup,
  clearAllLocalData,
  DEFAULT_ALERT_RULES,
  DEFAULT_AUTO_TRIAGE_RULES,
  DEFAULT_COHOST_ROSTER,
  DEFAULT_COLLAPSED_GROUPS,
  DEFAULT_INTERVENTIONS,
  DEFAULT_LISTING_GOALS,
  DEFAULT_OVERVIEW_SECTIONS,
  DEFAULT_REPLY_TEMPLATES,
  DEFAULT_REVIEW_TAGS,
  DEFAULT_SAVED_QUERIES,
  DEFAULT_SOP_ITEMS,
  loadAddedReviewsByDataset,
  loadAlertRules,
  loadAnnotationsByDataset,
  loadAutoTriageRules,
  loadBookmarks,
  loadClusterStatusesByDataset,
  loadCoHostRoster,
  loadCollapsedGroups,
  loadCustomDatasets,
  loadCustomLexicon,
  loadCustomStopwords,
  loadCustomTags,
  loadDensity,
  loadFieldOverridesByDataset,
  loadInterventions,
  loadListingGoals,
  loadOverviewMode,
  loadOverviewSections,
  loadPaletteMode,
  loadReplyTemplates,
  loadSavedQueries,
  loadSlaTargetDays,
  loadSnapshots,
  loadSopItems,
  loadSuppressedDuplicatesByDataset,
  loadThemeMode,
  loadThresholds,
  loadTopicDefinitions,
  saveAddedReviewsByDataset,
  saveAlertRules,
  saveAnnotationsByDataset,
  saveAutoTriageRules,
  saveBookmarks,
  saveClusterStatusesByDataset,
  saveCoHostRoster,
  saveCollapsedGroups,
  saveCustomDatasets,
  saveCustomLexicon,
  saveCustomStopwords,
  saveCustomTags,
  saveDensity,
  saveFieldOverridesByDataset,
  saveInterventions,
  saveListingGoals,
  saveOverviewMode,
  saveOverviewSections,
  savePaletteMode,
  saveReplyTemplates,
  saveSavedQueries,
  saveSlaTargetDays,
  saveSnapshots,
  saveSopItems,
  saveSuppressedDuplicatesByDataset,
  saveThemeMode,
  saveThresholds,
  saveTopicDefinitions,
} from './services/storage';
import {
  buildExecutiveDigestText,
  computeComplaintClusters,
  computeLengthCorrelation,
  computeNearDuplicates,
  evaluateAlertRules,
} from './services/insightsEngine';
import { compileBooleanQuery } from './services/queryParser';
import { exportStandaloneHtmlReport } from './services/htmlReportExport';
import {
  computeHostPortfolio,
  computeMomentumMatrix,
  detectChangePoint,
} from './services/forecastEngine';
import {
  DEFAULT_THRESHOLDS,
  getSentimentCategory,
  scoreRawText,
  setActiveCustomLexicon,
} from './services/vaderSentiment';
import { Header } from './components/Header';
import { WorkspaceBar } from './components/WorkspaceBar';
import { OverviewMetrics } from './components/OverviewMetrics';
import { ChartsRow } from './components/ChartsRow';
import { TrendChart } from './components/TrendChart';
import { ValueScatterChart } from './components/ValueScatterChart';
import { MismatchDetector } from './components/MismatchDetector';
import { SeattleMap } from './components/SeattleMap';
import { RatingDistributionChart } from './components/RatingDistributionChart';
import { BreakdownCharts } from './components/BreakdownCharts';
import { TopicInsights } from './components/TopicInsights';
import { TopListings } from './components/TopListings';
import { TopicHeatmap } from './components/TopicHeatmap';
import { ListingComparison } from './components/ListingComparison';
import { ListingScorecardModal } from './components/ListingScorecardModal';
import { WordCloudVisualizer } from './components/WordCloudVisualizer';
import { ReviewExplorer } from './components/ReviewExplorer';
import { LiveSentimentDrawer } from './components/LiveSentimentDrawer';
import { DataImporterModal } from './components/DataImporterModal';
import { TopicManagerModal } from './components/TopicManagerModal';
import { PrintReportModal } from './components/PrintReportModal';
import { CommandPalette } from './components/CommandPalette';
import { BackupModal } from './components/BackupModal';
import { DriverLiftChart } from './components/DriverLiftChart';
import { StatsSummaryPanel } from './components/StatsSummaryPanel';
import { SeasonalityChart } from './components/SeasonalityChart';
import { PeriodComparison } from './components/PeriodComparison';
import { DataHealthPanel } from './components/DataHealthPanel';
import { OverviewConfigModal } from './components/OverviewConfigModal';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { ExecutiveTakeawayBanner } from './components/ExecutiveTakeawayBanner';
import { TopicCoOccurrenceMatrixView } from './components/TopicCoOccurrenceMatrix';
import { PhraseContrastChart } from './components/PhraseContrastChart';
import { LexiconModal } from './components/LexiconModal';
import { StickyFilterBar } from './components/StickyFilterBar';
import { ActionQueue } from './components/ActionQueue';
import { SnapshotsModal } from './components/SnapshotsModal';
import { BriefingDeckModal } from './components/BriefingDeckModal';
import { ReplyTemplatesModal } from './components/ReplyTemplatesModal';
import { NeighborhoodSparklines } from './components/NeighborhoodSparklines';
import { WatchlistAlertsPanel } from './components/WatchlistAlertsPanel';
import { ListingGoalsPanel } from './components/ListingGoalsPanel';
import { LengthScatterChart } from './components/LengthScatterChart';
import { ComplaintClusters } from './components/ComplaintClusters';
import { CollapsibleGroup } from './components/CollapsibleGroup';
import { DatasetComparison, DatasetOptionSummary } from './components/DatasetComparison';
import { ListingDetailDrawer } from './components/ListingDetailDrawer';
import { PinnedListingTray } from './components/PinnedListingTray';
import { MomentumMatrix } from './components/MomentumMatrix';
import { InterventionTracker } from './components/InterventionTracker';
import { HostPortfolioPanel } from './components/HostPortfolioPanel';
import { ToastBanner, ToastPayload } from './components/ToastBanner';
import { CsvExportWizardModal } from './components/CsvExportWizardModal';
import { InsightTourModal } from './components/InsightTourModal';
import { PricingElasticityPanel } from './components/PricingElasticityPanel';
import { NeighborhoodRadarChart } from './components/NeighborhoodRadarChart';
import { SeasonalityHeatmap } from './components/SeasonalityHeatmap';
import { ActivityTimelineChart } from './components/ActivityTimelineChart';
import { MobileBottomNav } from './components/MobileBottomNav';
import { QuickSliceBar } from './components/QuickSliceBar';
import { OverviewModeBar } from './components/OverviewModeBar';
import { RevenueRiskPanel } from './components/RevenueRiskPanel';
import { TopicVelocityPanel } from './components/TopicVelocityPanel';
import { NeighborhoodGapBenchmarker } from './components/NeighborhoodGapBenchmarker';
import { TurnoverSopPanel } from './components/TurnoverSopPanel';
import { AutoTriagePanel } from './components/AutoTriagePanel';
import { computePricingElasticity } from './services/portfolioEngine';
import {
  computeNeighborhoodGaps,
  computeRevenueRisk,
  computeTopicVelocity,
  matchReviewsForAutoTriage,
} from './services/revenueOpsEngine';
import {
  computeSeasonalTopicDrift,
  detectUrgencySignals,
} from './services/simulatorAndUrgencyEngine';
import { WhatIfSimulatorPanel } from './components/WhatIfSimulatorPanel';
import { UrgencyDetectorPanel } from './components/UrgencyDetectorPanel';
import { TopicDriftChart } from './components/TopicDriftChart';
import { OwnerPacketModal } from './components/OwnerPacketModal';
import { WorkspaceSettingsDrawer } from './components/WorkspaceSettingsDrawer';
import {
  computeGuestJourneyStages,
  computeAmenityGaps,
  buildSlackNotionMarkdownDigest,
} from './services/guestJourneyAndAmenityEngine';
import { GuestJourneyPanel } from './components/GuestJourneyPanel';
import { AmenityGapPanel } from './components/AmenityGapPanel';
import { DisclaimerGeneratorPanel } from './components/DisclaimerGeneratorPanel';
import { CleanerDispatchModal } from './components/CleanerDispatchModal';
import { ReviewInspectorDrawer } from './components/ReviewInspectorDrawer';
import { OverviewJumpRail } from './components/OverviewJumpRail';

const VALID_TABS: TabKey[] = ['overview', 'listings', 'compare', 'keywords', 'reviews', 'triage'];

const EMPTY_FILTERS: ActiveFilters = {
  sentiment: 'all',
  listingId: '',
  neighborhood: '',
  topic: '',
  topicB: '',
  keyword: '',
  month: '',
  dateFrom: '',
  dateTo: '',
  rating: null,
  mismatchOnly: false,
  starredOnly: false,
  tag: '',
  scoreRange: null,
  search: '',
};

function readInitialUrlState(): {
  tab: TabKey;
  datasetId: string;
  filters: ActiveFilters;
} {
  if (typeof window === 'undefined') {
    return { tab: 'overview', datasetId: 'seattle_airbnb', filters: EMPTY_FILTERS };
  }
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as TabKey | null;
  const tab: TabKey = rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'overview';
  const datasetId = params.get('ds') || 'seattle_airbnb';
  const rawSent = params.get('sent');
  const sentiment: SentimentCategory | 'all' =
    rawSent === 'positive' || rawSent === 'neutral' || rawSent === 'negative' ? rawSent : 'all';
  const rawRating = params.get('rating');
  const parsedRating =
    rawRating && /^[1-5]$/.test(rawRating) ? Number(rawRating) : null;

  return {
    tab,
    datasetId,
    filters: {
      ...EMPTY_FILTERS,
      sentiment,
      listingId: params.get('listing') || '',
      neighborhood: params.get('hood') || '',
      topic: params.get('topic') || '',
      topicB: params.get('topicB') || '',
      keyword: params.get('kw') || '',
      month: params.get('month') || '',
      dateFrom: params.get('from') || '',
      dateTo: params.get('to') || '',
      rating: parsedRating,
      mismatchOnly: params.get('mismatch') === '1',
      starredOnly: params.get('starred') === '1',
      tag: params.get('tag') || '',
      search: params.get('q') || '',
    },
  };
}

function matchesKeyword(comment: string, keyword: string): boolean {
  const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return true;
  const regex = new RegExp(`\\b${escaped}\\b`, 'i');
  return regex.test(comment) || comment.toLowerCase().includes(keyword.trim().toLowerCase());
}

export function App() {
  const initialUrl = useMemo(() => readInitialUrlState(), []);
  const [activeTab, setActiveTab] = useState<TabKey>(initialUrl.tab);
  const [activeDatasetId, setActiveDatasetId] = useState<string>(initialUrl.datasetId);

  // Persisted local preferences & user data
  const [thresholds, setThresholds] = useState<SentimentThresholds>(() => loadThresholds());
  const [topicDefinitions, setTopicDefinitions] = useState<TopicDefinition[]>(() =>
    loadTopicDefinitions()
  );
  const [customStopwords, setCustomStopwords] = useState<string[]>(() => loadCustomStopwords());
  const [customDatasets, setCustomDatasets] = useState<SavedCustomDataset[]>(() =>
    loadCustomDatasets()
  );
  const [addedReviewsByDataset, setAddedReviewsByDataset] = useState<
    Record<string, RawReviewRecord[]>
  >(() => loadAddedReviewsByDataset());
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(() => loadBookmarks());
  const [density, setDensity] = useState<DensityMode>(() => loadDensity());
  const [overviewSections, setOverviewSections] = useState<OverviewSectionVisibility>(() =>
    loadOverviewSections()
  );
  const [annotationsByDataset, setAnnotationsByDataset] = useState<
    Record<string, Record<string, ReviewAnnotation>>
  >(() => loadAnnotationsByDataset());
  const [fieldOverridesByDataset, setFieldOverridesByDataset] = useState<
    Record<string, Record<string, ReviewFieldOverride>>
  >(() => loadFieldOverridesByDataset());
  const [customLexicon, setCustomLexicon] = useState<CustomLexiconMap>(() => {
    const loaded = loadCustomLexicon();
    setActiveCustomLexicon(loaded);
    return loaded;
  });
  const [customTags, setCustomTags] = useState<string[]>(() => loadCustomTags());
  const [suppressedDuplicatesByDataset, setSuppressedDuplicatesByDataset] = useState<
    Record<string, string[]>
  >(() => loadSuppressedDuplicatesByDataset());
  const [snapshots, setSnapshots] = useState<AnalysisSnapshot[]>(() => loadSnapshots());
  const [customReplyTemplates, setCustomReplyTemplates] = useState<CustomReplyTemplate[]>(() =>
    loadReplyTemplates()
  );
  const [alertRules, setAlertRules] = useState<AlertRule[]>(() => loadAlertRules());
  const [listingGoals, setListingGoals] = useState<ListingGoals>(() => loadListingGoals());
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() =>
    loadCollapsedGroups()
  );
  const [clusterStatusesByDataset, setClusterStatusesByDataset] = useState<
    Record<string, Record<string, ClusterStatusEntry>>
  >(() => loadClusterStatusesByDataset());
  const [interventions, setInterventions] = useState<InterventionEntry[]>(() =>
    loadInterventions()
  );
  const [savedQueries, setSavedQueries] = useState<SavedQueryPreset[]>(() =>
    loadSavedQueries()
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [overviewMode, setOverviewMode] = useState<OverviewMode>(() => loadOverviewMode());
  const [autoTriageRules, setAutoTriageRules] = useState<AutoTriageRule[]>(() =>
    loadAutoTriageRules()
  );
  const [sopItems, setSopItems] = useState<SopChecklistItem[]>(() => loadSopItems());
  const [slaTargetDays, setSlaTargetDays] = useState<number>(() => loadSlaTargetDays());
  const [paletteMode, setPaletteMode] = useState<PaletteMode>(() => loadPaletteMode());
  const [coHostRoster, setCoHostRoster] = useState<string[]>(() => loadCoHostRoster());
  const [pinnedListingIds, setPinnedListingIds] = useState<string[]>([]);
  const [detailListingId, setDetailListingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastPayload | null>(null);

  const showToast = useCallback(
    (
      message: string,
      opts?: { tone?: ToastPayload['tone']; actionLabel?: string; onAction?: () => void }
    ) => {
      setToast({
        id: Date.now() + Math.random(),
        message,
        tone: opts?.tone ?? 'success',
        actionLabel: opts?.actionLabel,
        onAction: opts?.onAction,
      });
    },
    []
  );

  type UndoState = {
    annotationsByDataset: Record<string, Record<string, ReviewAnnotation>>;
    fieldOverridesByDataset: Record<string, Record<string, ReviewFieldOverride>>;
    clusterStatusesByDataset: Record<string, Record<string, ClusterStatusEntry>>;
    alertRules: AlertRule[];
    listingGoals: ListingGoals;
    customLexicon: CustomLexiconMap;
    topicDefinitions: TopicDefinition[];
  };
  const [undoPast, setUndoPast] = useState<UndoState[]>([]);
  const [undoFuture, setUndoFuture] = useState<UndoState[]>([]);

  // Cross-filtering state
  const [filters, setFilters] = useState<ActiveFilters>(initialUrl.filters);
  const [shareCopied, setShareCopied] = useState(false);

  // Multi-item comparison state (supports 2 to 4 listings or neighborhoods, or dataset-to-dataset)
  const [compareMode, setCompareMode] = useState<'listings' | 'neighborhoods'>('listings');
  const [compareDatasetsView, setCompareDatasetsView] = useState(false);
  const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([
    'SEA-PIKE-101',
    'SEA-CAP-204',
  ]);

  // Modals / Drawers
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isLexiconOpen, setIsLexiconOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isOverviewConfigOpen, setIsOverviewConfigOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSnapshotsOpen, setIsSnapshotsOpen] = useState(false);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isExportWizardOpen, setIsExportWizardOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOwnerPacketOpen, setIsOwnerPacketOpen] = useState(false);
  const [isDispatchOpen, setIsDispatchOpen] = useState(false);
  const [scorecardListingId, setScorecardListingId] = useState<string | null>(null);
  const [inspectedReview, setInspectedReview] = useState<ReviewRecord | null>(null);

  // Persist updates to localStorage
  useEffect(() => {
    saveThresholds(thresholds);
  }, [thresholds]);

  useEffect(() => {
    saveTopicDefinitions(topicDefinitions);
  }, [topicDefinitions]);

  useEffect(() => {
    saveCustomStopwords(customStopwords);
  }, [customStopwords]);

  useEffect(() => {
    saveCustomDatasets(customDatasets);
  }, [customDatasets]);

  useEffect(() => {
    saveAddedReviewsByDataset(addedReviewsByDataset);
  }, [addedReviewsByDataset]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveDensity(density);
  }, [density]);

  useEffect(() => {
    saveOverviewSections(overviewSections);
  }, [overviewSections]);

  useEffect(() => {
    saveAnnotationsByDataset(annotationsByDataset);
  }, [annotationsByDataset]);

  useEffect(() => {
    saveFieldOverridesByDataset(fieldOverridesByDataset);
  }, [fieldOverridesByDataset]);

  useEffect(() => {
    setActiveCustomLexicon(customLexicon);
    resetWordScoreCache();
    saveCustomLexicon(customLexicon);
  }, [customLexicon]);

  useEffect(() => {
    saveCustomTags(customTags);
  }, [customTags]);

  useEffect(() => {
    saveSuppressedDuplicatesByDataset(suppressedDuplicatesByDataset);
  }, [suppressedDuplicatesByDataset]);

  useEffect(() => {
    saveSnapshots(snapshots);
  }, [snapshots]);

  useEffect(() => {
    saveReplyTemplates(customReplyTemplates);
  }, [customReplyTemplates]);

  useEffect(() => {
    saveAlertRules(alertRules);
  }, [alertRules]);

  useEffect(() => {
    saveListingGoals(listingGoals);
  }, [listingGoals]);

  useEffect(() => {
    saveCollapsedGroups(collapsedGroups);
  }, [collapsedGroups]);

  useEffect(() => {
    saveClusterStatusesByDataset(clusterStatusesByDataset);
  }, [clusterStatusesByDataset]);

  useEffect(() => {
    saveInterventions(interventions);
  }, [interventions]);

  useEffect(() => {
    saveSavedQueries(savedQueries);
  }, [savedQueries]);

  useEffect(() => {
    saveThemeMode(themeMode);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', themeMode === 'dark');
    }
  }, [themeMode]);

  useEffect(() => {
    saveOverviewMode(overviewMode);
  }, [overviewMode]);

  useEffect(() => {
    saveAutoTriageRules(autoTriageRules);
  }, [autoTriageRules]);

  useEffect(() => {
    saveSopItems(sopItems);
  }, [sopItems]);

  useEffect(() => {
    saveSlaTargetDays(slaTargetDays);
  }, [slaTargetDays]);

  useEffect(() => {
    savePaletteMode(paletteMode);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('palette-cb', paletteMode === 'colorblind');
    }
  }, [paletteMode]);

  useEffect(() => {
    saveCoHostRoster(coHostRoster);
  }, [coHostRoster]);

  // Sync URL query params gently with active view & filters
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (activeTab !== 'overview') params.set('tab', activeTab);
    if (activeDatasetId !== 'seattle_airbnb') params.set('ds', activeDatasetId);
    if (filters.sentiment !== 'all') params.set('sent', filters.sentiment);
    if (filters.neighborhood) params.set('hood', filters.neighborhood);
    if (filters.listingId) params.set('listing', filters.listingId);
    if (filters.topic) params.set('topic', filters.topic);
    if (filters.topicB) params.set('topicB', filters.topicB);
    if (filters.keyword) params.set('kw', filters.keyword);
    if (filters.month) params.set('month', filters.month);
    if (filters.dateFrom) params.set('from', filters.dateFrom);
    if (filters.dateTo) params.set('to', filters.dateTo);
    if (filters.rating !== null) params.set('rating', String(filters.rating));
    if (filters.mismatchOnly) params.set('mismatch', '1');
    if (filters.starredOnly) params.set('starred', '1');
    if (filters.tag) params.set('tag', filters.tag);
    if (filters.search.trim()) params.set('q', filters.search.trim());
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    try {
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // Ignore in restricted iframe contexts
    }
  }, [activeTab, activeDatasetId, filters]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
          return;
        }
        e.preventDefault();
        if (e.shiftKey) {
          document.dispatchEvent(new CustomEvent('seattle-stays-redo'));
        } else {
          document.dispatchEvent(new CustomEvent('seattle-stays-undo'));
        }
        return;
      }

      if (e.key === 'Escape') {
        setIsCommandOpen(false);
        setIsSandboxOpen(false);
        setIsImporterOpen(false);
        setIsTopicModalOpen(false);
        setIsLexiconOpen(false);
        setIsReportOpen(false);
        setIsBackupOpen(false);
        setIsOverviewConfigOpen(false);
        setIsShortcutsOpen(false);
        setIsSnapshotsOpen(false);
        setIsBriefingOpen(false);
        setIsTemplatesOpen(false);
        setIsExportWizardOpen(false);
        setIsTourOpen(false);
        setIsSettingsOpen(false);
        setIsOwnerPacketOpen(false);
        setIsDispatchOpen(false);
        setScorecardListingId(null);
        setDetailListingId(null);
        setInspectedReview(null);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case '1':
          setActiveTab('overview');
          break;
        case '2':
          setActiveTab('listings');
          break;
        case '3':
          setActiveTab('compare');
          break;
        case '4':
          setActiveTab('keywords');
          break;
        case '5':
          setActiveTab('reviews');
          break;
        case '6':
          setActiveTab('triage');
          break;
        case 'b':
        case 'B':
          setIsBriefingOpen((prev) => !prev);
          break;
        case 's':
        case 'S':
          setIsSandboxOpen((prev) => !prev);
          break;
        case 'r':
        case 'R':
          setIsReportOpen((prev) => !prev);
          break;
        case 'i':
        case 'I':
          setIsImporterOpen((prev) => !prev);
          break;
        case 'd':
        case 'D':
          setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
          break;
        case '?':
          setIsShortcutsOpen((prev) => !prev);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeCustomDataset = useMemo(
    () => customDatasets.find((d) => d.id === activeDatasetId) ?? null,
    [customDatasets, activeDatasetId]
  );

  const seattleCount =
    SEATTLE_AIRBNB_REVIEWS.length + (addedReviewsByDataset['seattle_airbnb']?.length ?? 0);
  const repoCount =
    BUNDLED_REVIEWS.length + (addedReviewsByDataset['repo_comments']?.length ?? 0);

  const localReviewIds = useMemo<Set<string | number>>(() => {
    const list = addedReviewsByDataset[activeDatasetId] ?? [];
    return new Set(list.map((r) => r.id));
  }, [addedReviewsByDataset, activeDatasetId]);

  const listingMetaMap = useMemo<Record<string, ListingMeta>>(() => {
    if (activeDatasetId === 'seattle_airbnb') return SEATTLE_LISTING_META;
    if (activeCustomDataset?.listingMeta) return activeCustomDataset.listingMeta;
    return {};
  }, [activeDatasetId, activeCustomDataset]);

  const activeAnnotations = useMemo<Record<string, ReviewAnnotation>>(
    () => annotationsByDataset[activeDatasetId] ?? {},
    [annotationsByDataset, activeDatasetId]
  );

  const activeFieldOverrides = useMemo<Record<string, ReviewFieldOverride>>(
    () => fieldOverridesByDataset[activeDatasetId] ?? {},
    [fieldOverridesByDataset, activeDatasetId]
  );

  const activeSuppressedDupIds = useMemo<string[]>(
    () => suppressedDuplicatesByDataset[activeDatasetId] ?? [],
    [suppressedDuplicatesByDataset, activeDatasetId]
  );

  const hasLexiconOverrides = Object.keys(customLexicon).length > 0;

  const scoredDatasetReviews = useMemo<ReviewRecord[]>(() => {
    setActiveCustomLexicon(customLexicon);
    const addedRaw = addedReviewsByDataset[activeDatasetId] ?? [];
    const enrichedAdded =
      addedRaw.length > 0 ? enrichRawReviews(addedRaw, thresholds, topicDefinitions) : [];

    let rawBase: ReviewRecord[];
    if (activeDatasetId === 'seattle_airbnb') {
      rawBase = hasLexiconOverrides
        ? enrichRawReviews(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions)
        : applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions, true);
    } else if (activeDatasetId === 'repo_comments') {
      rawBase = hasLexiconOverrides
        ? enrichRawReviews(BUNDLED_REVIEWS, thresholds, topicDefinitions)
        : applyThresholds(BUNDLED_REVIEWS, thresholds, topicDefinitions, true);
    } else if (activeCustomDataset) {
      rawBase = enrichRawReviews(activeCustomDataset.reviews, thresholds, topicDefinitions);
    } else {
      rawBase = hasLexiconOverrides
        ? enrichRawReviews(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions)
        : applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions, true);
    }
    return [...rawBase, ...enrichedAdded];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDatasetId, activeCustomDataset, addedReviewsByDataset, customLexicon, hasLexiconOverrides]);

  const datasetReviews = useMemo<ReviewRecord[]>(() => {
    const suppressedSet = new Set(activeSuppressedDupIds);
    const rescored = applyThresholds(scoredDatasetReviews, thresholds, topicDefinitions, true);
    return rescored
      .filter((r) => !suppressedSet.has(String(r.id)))
      .map((r) => {
        const ov = activeFieldOverrides[String(r.id)];
        if (!ov) return r;
        return {
          ...r,
          rating: ov.rating === null ? undefined : ov.rating !== undefined ? ov.rating : r.rating,
          date: ov.date !== undefined ? ov.date : r.date,
        };
      });
  }, [scoredDatasetReviews, thresholds, topicDefinitions, activeSuppressedDupIds, activeFieldOverrides]);

  const allListingIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of datasetReviews) set.add(r.listingId);
    return Array.from(set).sort();
  }, [datasetReviews]);

  const listingTitleMap = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const id of allListingIds) {
      map[id] = listingMetaMap[id]?.title ?? id;
    }
    return map;
  }, [allListingIds, listingMetaMap]);

  const availableListingsForDrawer = useMemo(
    () => allListingIds.map((id) => ({ id, label: listingTitleMap[id] ?? id })),
    [allListingIds, listingTitleMap]
  );

  const allListings = useMemo(
    () =>
      computeListingMetrics(datasetReviews, listingMetaMap, thresholds, topicDefinitions),
    [datasetReviews, listingMetaMap, thresholds, topicDefinitions]
  );

  const allNeighborhoods = useMemo(
    () =>
      computeNeighborhoodMetrics(
        datasetReviews,
        listingMetaMap,
        thresholds,
        topicDefinitions
      ),
    [datasetReviews, listingMetaMap, thresholds, topicDefinitions]
  );

  const allMismatches = useMemo(
    () => computeRatingMismatches(datasetReviews, thresholds),
    [datasetReviews, thresholds]
  );

  const mismatchIdSet = useMemo(
    () => new Set(allMismatches.map((m) => m.review.id)),
    [allMismatches]
  );

  // Apply interactive cross-filters across all dimensions (including boolean search query)
  const filteredReviews = useMemo<ReviewRecord[]>(() => {
    const hasSearch = Boolean(filters.search.trim());
    const compiledQuery = hasSearch ? compileBooleanQuery(filters.search) : null;

    return datasetReviews.filter((r) => {
      if (filters.sentiment !== 'all' && r.sentiment !== filters.sentiment) {
        return false;
      }
      if (filters.rating !== null) {
        if (typeof r.rating !== 'number' || Math.round(r.rating) !== filters.rating) {
          return false;
        }
      }
      if (filters.listingId && r.listingId !== filters.listingId) {
        return false;
      }
      if (filters.neighborhood) {
        const hood = listingMetaMap[r.listingId]?.neighborhood ?? r.neighborhood ?? '';
        if (hood !== filters.neighborhood) return false;
      }
      if (filters.topic && !r.topics.includes(filters.topic)) {
        return false;
      }
      if (filters.topicB && !r.topics.includes(filters.topicB)) {
        return false;
      }
      if (filters.starredOnly && !activeAnnotations[String(r.id)]?.starred) {
        return false;
      }
      if (filters.tag && !(activeAnnotations[String(r.id)]?.tags ?? []).includes(filters.tag)) {
        return false;
      }
      if (filters.month && !(r.date ?? '').startsWith(filters.month)) {
        return false;
      }
      if (filters.dateFrom) {
        const d = (r.date ?? '').slice(0, 10);
        if (!d || d < filters.dateFrom) return false;
      }
      if (filters.dateTo) {
        const d = (r.date ?? '').slice(0, 10);
        if (!d || d > filters.dateTo) return false;
      }
      if (filters.mismatchOnly && !mismatchIdSet.has(r.id)) {
        return false;
      }
      if (filters.keyword && !matchesKeyword(r.comment, filters.keyword)) {
        return false;
      }
      if (filters.scoreRange) {
        const { min, max } = filters.scoreRange;
        const isTopBin = max >= 1;
        const inRange = isTopBin
          ? r.compound >= min && r.compound <= max
          : r.compound >= min && r.compound < max;
        if (!inRange) return false;
      }
      if (compiledQuery) {
        const title = listingMetaMap[r.listingId]?.title ?? '';
        const hood = listingMetaMap[r.listingId]?.neighborhood ?? r.neighborhood ?? '';
        const reviewer = r.reviewerName ?? '';
        const note = activeAnnotations[String(r.id)]?.note ?? '';
        const haystack = `${r.comment} ${r.listingId} ${title} ${hood} ${reviewer} ${note}`;
        if (!compiledQuery.test(haystack)) return false;
      }
      return true;
    });
  }, [datasetReviews, filters, listingMetaMap, mismatchIdSet, activeAnnotations]);

  const overview = useMemo(
    () =>
      computeSentimentOverview(
        filteredReviews,
        listingMetaMap,
        thresholds,
        topicDefinitions
      ),
    [filteredReviews, listingMetaMap, thresholds, topicDefinitions]
  );

  const histogramBins = useMemo(
    () => computeHistogramBins(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const topicInsights = useMemo(
    () => computeTopicInsights(filteredReviews, thresholds, topicDefinitions),
    [filteredReviews, thresholds, topicDefinitions]
  );

  const reviewsForTrends = useMemo(() => {
    if (!filters.month) return filteredReviews;
    return datasetReviews.filter((r) => {
      if (filters.sentiment !== 'all' && r.sentiment !== filters.sentiment) return false;
      if (filters.listingId && r.listingId !== filters.listingId) return false;
      if (filters.neighborhood) {
        const hood = listingMetaMap[r.listingId]?.neighborhood ?? r.neighborhood ?? '';
        if (hood !== filters.neighborhood) return false;
      }
      if (filters.topic && !r.topics.includes(filters.topic)) return false;
      if (filters.mismatchOnly && !mismatchIdSet.has(r.id)) return false;
      return true;
    });
  }, [datasetReviews, filteredReviews, filters, listingMetaMap, mismatchIdSet]);

  const monthlyTrends = useMemo(
    () => computeMonthlyTrends(reviewsForTrends, thresholds),
    [reviewsForTrends, thresholds]
  );

  const pricingElasticity = useMemo(
    () => computePricingElasticity(allListings, thresholds),
    [allListings, thresholds]
  );

  const revenueRiskSummary = useMemo(
    () => computeRevenueRisk(allListings, thresholds),
    [allListings, thresholds]
  );

  const topicVelocityItems = useMemo(
    () => computeTopicVelocity(filteredReviews, topicDefinitions),
    [filteredReviews, topicDefinitions]
  );

  const neighborhoodGapSummary = useMemo(
    () => computeNeighborhoodGaps(allNeighborhoods, topicDefinitions),
    [allNeighborhoods, topicDefinitions]
  );

  const urgencySummary = useMemo(
    () => detectUrgencySignals(filteredReviews, listingTitleMap),
    [filteredReviews, listingTitleMap]
  );

  const seasonalTopicDrift = useMemo(
    () => computeSeasonalTopicDrift(reviewsForTrends, topicDefinitions),
    [reviewsForTrends, topicDefinitions]
  );

  const guestJourneyStages = useMemo(
    () => computeGuestJourneyStages(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const amenityGaps = useMemo(
    () => computeAmenityGaps(filteredReviews, listingMetaMap, thresholds),
    [filteredReviews, listingMetaMap, thresholds]
  );

  const hasActiveFilters = useMemo(
    () =>
      filters.sentiment !== 'all' ||
      Boolean(filters.listingId) ||
      Boolean(filters.neighborhood) ||
      Boolean(filters.topic) ||
      Boolean(filters.topicB) ||
      Boolean(filters.keyword) ||
      Boolean(filters.month) ||
      Boolean(filters.dateFrom) ||
      Boolean(filters.dateTo) ||
      filters.rating !== null ||
      filters.mismatchOnly ||
      filters.starredOnly ||
      Boolean(filters.tag) ||
      Boolean(filters.scoreRange) ||
      Boolean(filters.search.trim()),
    [filters]
  );

  const recentCutoffDate = useMemo(() => {
    let maxDate = '';
    for (const r of datasetReviews) {
      const d = (r.date ?? '').slice(0, 10);
      if (d && d > maxDate) maxDate = d;
    }
    if (!maxDate) return '';
    const ms = Date.parse(`${maxDate}T12:00:00Z`);
    if (Number.isNaN(ms)) return '';
    const cutoff = new Date(ms - 90 * 86400000);
    return cutoff.toISOString().slice(0, 10);
  }, [datasetReviews]);

  const quickSliceCounts = useMemo(() => {
    const atRisk = datasetReviews.filter(
      (r) => r.sentiment === 'negative' || r.compound <= thresholds.negative
    ).length;
    const recent = recentCutoffDate
      ? datasetReviews.filter((r) => (r.date ?? '').slice(0, 10) >= recentCutoffDate).length
      : 0;
    return {
      all: datasetReviews.length,
      atRisk,
      mismatches: allMismatches.length,
      recent,
    };
  }, [datasetReviews, thresholds.negative, recentCutoffDate, allMismatches.length]);

  const activePersonaPreset: PersonaPresetKey = useMemo(() => {
    if (filters.mismatchOnly) return 'mismatches';
    if (filters.sentiment === 'negative') return 'at_risk';
    if (recentCutoffDate && filters.dateFrom === recentCutoffDate && !filters.dateTo) {
      return 'recent';
    }
    return 'all';
  }, [filters.mismatchOnly, filters.sentiment, filters.dateFrom, filters.dateTo, recentCutoffDate]);

  const ratingDistribution = useMemo(() => {
    const base = filters.rating === null ? filteredReviews : datasetReviews;
    return computeRatingDistribution(base);
  }, [filteredReviews, datasetReviews, filters.rating]);

  const roomTypeMetrics = useMemo(
    () => computeRoomTypeMetrics(filteredReviews, listingMetaMap, thresholds),
    [filteredReviews, listingMetaMap, thresholds]
  );

  const hostMetrics = useMemo(
    () => computeHostMetrics(filteredReviews, listingMetaMap, thresholds),
    [filteredReviews, listingMetaMap, thresholds]
  );

  const momentumPoints = useMemo(
    () => computeMomentumMatrix(allListings, filteredReviews, thresholds),
    [allListings, filteredReviews, thresholds]
  );

  const detectedChangePoint = useMemo(
    () => detectChangePoint(monthlyTrends),
    [monthlyTrends]
  );

  const hostPortfolioRows = useMemo(
    () =>
      computeHostPortfolio(
        hostMetrics,
        allListings,
        filteredReviews,
        listingGoals,
        activeAnnotations,
        topicDefinitions
      ),
    [hostMetrics, allListings, filteredReviews, listingGoals, activeAnnotations, topicDefinitions]
  );

  const filteredMismatches = useMemo(
    () => computeRatingMismatches(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const driverLift = useMemo(
    () => computeDriverLift(filteredReviews, topicDefinitions, customStopwords),
    [filteredReviews, topicDefinitions, customStopwords]
  );

  const summaryStats = useMemo(
    () => computeSummaryStats(filteredReviews),
    [filteredReviews]
  );

  const seasonalData = useMemo(
    () => computeSeasonalAndWeekdayMetrics(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const periodComparison = useMemo(
    () => computePeriodComparison(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const healthIssues = useMemo(
    () => computeDatasetHealthAudit(filteredReviews),
    [filteredReviews]
  );

  const topicCoOccurrence = useMemo(
    () => computeTopicCoOccurrence(filteredReviews, topicDefinitions),
    [filteredReviews, topicDefinitions]
  );

  const phraseContrast = useMemo(
    () => computePhraseContrast(filteredReviews, thresholds, customStopwords),
    [filteredReviews, thresholds, customStopwords]
  );

  const executiveTakeaway = useMemo(() => {
    let starredCount = 0;
    let followUpCount = 0;
    for (const r of filteredReviews) {
      const ann = activeAnnotations[String(r.id)];
      if (ann?.starred) starredCount += 1;
      if (ann?.tags?.includes('Follow-up')) followUpCount += 1;
    }
    const dupCount = healthIssues.find((i) => i.id === 'duplicates')?.count ?? 0;
    return computeExecutiveTakeaway({
      overview,
      neighborhoods: allNeighborhoods,
      driverLift,
      summaryStats,
      mismatchCount: filteredMismatches.length,
      starredCount,
      followUpCount,
      duplicateCount: dupCount,
    });
  }, [
    filteredReviews,
    activeAnnotations,
    healthIssues,
    overview,
    allNeighborhoods,
    driverLift,
    summaryStats,
    filteredMismatches.length,
  ]);

  const neighborhoodSparklines = useMemo(
    () => computeNeighborhoodSparklines(filteredReviews, listingMetaMap, thresholds),
    [filteredReviews, listingMetaMap, thresholds]
  );

  const { openFollowUpCount, starredReviewCount } = useMemo(() => {
    let followUps = 0;
    let starred = 0;
    for (const r of datasetReviews) {
      const ann = activeAnnotations[String(r.id)];
      if (!ann) continue;
      if (ann.starred) starred += 1;
      const tags = ann.tags ?? [];
      if (tags.includes('Follow-up') && !tags.includes('Resolved')) followUps += 1;
    }
    return { openFollowUpCount: followUps, starredReviewCount: starred };
  }, [datasetReviews, activeAnnotations]);

  const lexiconImpact = useMemo(() => {
    if (!hasLexiconOverrides || datasetReviews.length === 0) {
      return {
        flippedCount: 0,
        affectedCount: 0,
        avgDelta: 0,
        totalReviews: datasetReviews.length,
      };
    }
    let flippedCount = 0;
    let affectedCount = 0;
    let deltaSum = 0;
    for (const r of datasetReviews) {
      const baseScores = scoreRawText(r.comment, {});
      const baseCat = getSentimentCategory(baseScores.compound, thresholds);
      const currCat = getSentimentCategory(r.compound, thresholds);
      const delta = r.compound - baseScores.compound;
      if (Math.abs(delta) > 0.001) affectedCount += 1;
      if (baseCat !== currCat) flippedCount += 1;
      deltaSum += delta;
    }
    return {
      flippedCount,
      affectedCount,
      avgDelta: Number((deltaSum / datasetReviews.length).toFixed(4)),
      totalReviews: datasetReviews.length,
    };
  }, [hasLexiconOverrides, datasetReviews, thresholds]);

  const activeScorecard = useMemo(() => {
    if (!scorecardListingId) return null;
    const listing = allListings.find((l) => l.listingId === scorecardListingId);
    if (!listing) return null;
    const lReviews = datasetReviews.filter((r) => r.listingId === scorecardListingId);
    const baseCard = buildListingScorecard(listing, lReviews, topicDefinitions, thresholds);
    return attachScorecardBaselines(baseCard, allNeighborhoods, overview, allListings);
  }, [
    scorecardListingId,
    allListings,
    datasetReviews,
    topicDefinitions,
    thresholds,
    allNeighborhoods,
    overview,
  ]);

  const datasetLabel =
    activeDatasetId === 'seattle_airbnb'
      ? 'Seattle Airbnb sample'
      : activeDatasetId === 'repo_comments'
      ? 'Repo CSV comments'
      : activeCustomDataset?.name ?? 'Custom upload';

  const totalAddedReviews = useMemo(
    () => Object.values(addedReviewsByDataset).reduce((sum, arr) => sum + arr.length, 0),
    [addedReviewsByDataset]
  );

  const hasLocalData =
    customDatasets.length > 0 ||
    totalAddedReviews > 0 ||
    customStopwords.length > 0 ||
    bookmarks.length > 0;

  // Handlers
  const handleUpdateFilters = useCallback((patch: Partial<ActiveFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleSelectDataset = useCallback((datasetId: string) => {
    setActiveDatasetId(datasetId);
    setFilters(EMPTY_FILTERS);
    setCompareMode('listings');
  }, []);

  const handleRenameCustomDataset = useCallback((datasetId: string, nextName: string) => {
    setCustomDatasets((prev) =>
      prev.map((d) => (d.id === datasetId ? { ...d, name: nextName } : d))
    );
  }, []);

  const handleDeleteCustomDataset = useCallback(
    (datasetId: string) => {
      setCustomDatasets((prev) => prev.filter((d) => d.id !== datasetId));
      setAddedReviewsByDataset((prev) => {
        if (!(datasetId in prev)) return prev;
        const copy = { ...prev };
        delete copy[datasetId];
        return copy;
      });
      if (activeDatasetId === datasetId) {
        setActiveDatasetId('seattle_airbnb');
        setFilters(EMPTY_FILTERS);
      }
    },
    [activeDatasetId]
  );

  const handleImportReviews = useCallback(
    (rows: RawReviewRecord[], name: string, listingMeta?: Record<string, ListingMeta>) => {
      const id = `custom-${Date.now()}`;
      const newDataset: SavedCustomDataset = {
        id,
        name,
        createdAt: new Date().toISOString(),
        reviews: rows,
        listingMeta,
      };
      setCustomDatasets((prev) => [...prev, newDataset]);
      setActiveDatasetId(id);
      setFilters(EMPTY_FILTERS);
      setCompareMode('listings');
      setActiveTab('overview');
    },
    []
  );

  const handleAddReview = useCallback(
    (payload: {
      comment: string;
      listingId: string;
      rating?: number;
      reviewerName?: string;
    }) => {
      const today = new Date().toISOString().slice(0, 10);
      const newRecord: RawReviewRecord = {
        id: `local-${Date.now()}`,
        listingId: payload.listingId,
        comment: payload.comment,
        rating: payload.rating,
        reviewerName: payload.reviewerName,
        date: today,
        isLocal: true,
      };
      setAddedReviewsByDataset((prev) => ({
        ...prev,
        [activeDatasetId]: [newRecord, ...(prev[activeDatasetId] ?? [])],
      }));
    },
    [activeDatasetId]
  );

  const handleEditLocalReview = useCallback(
    (
      id: string | number,
      patch: { comment: string; rating?: number; reviewerName?: string }
    ) => {
      setAddedReviewsByDataset((prev) => {
        const list = prev[activeDatasetId] ?? [];
        return {
          ...prev,
          [activeDatasetId]: list.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        };
      });
    },
    [activeDatasetId]
  );

  const handleDeleteLocalReview = useCallback(
    (id: string | number) => {
      setAddedReviewsByDataset((prev) => {
        const list = prev[activeDatasetId] ?? [];
        return {
          ...prev,
          [activeDatasetId]: list.filter((r) => r.id !== id),
        };
      });
    },
    [activeDatasetId]
  );

  const handleBulkDeleteLocalReviews = useCallback(
    (ids: Array<string | number>) => {
      const removeSet = new Set(ids);
      setAddedReviewsByDataset((prev) => {
        const list = prev[activeDatasetId] ?? [];
        return {
          ...prev,
          [activeDatasetId]: list.filter((r) => !removeSet.has(r.id)),
        };
      });
    },
    [activeDatasetId]
  );

  const handleAddStopword = useCallback((word: string) => {
    const clean = word.trim().toLowerCase();
    if (!clean) return;
    setCustomStopwords((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  }, []);

  const handleRemoveStopword = useCallback((word: string) => {
    setCustomStopwords((prev) => prev.filter((w) => w !== word));
  }, []);

  const handleResetStopwords = useCallback(() => {
    setCustomStopwords([]);
  }, []);

  const handleSaveBookmark = useCallback(
    (name: string) => {
      const bm: SavedBookmark = {
        id: `bm-${Date.now()}`,
        name,
        filters: { ...filters },
        createdAt: new Date().toISOString(),
      };
      setBookmarks((prev) => [bm, ...prev]);
    },
    [filters]
  );

  const handleApplyBookmark = useCallback((bm: SavedBookmark) => {
    setFilters({ ...EMPTY_FILTERS, ...bm.filters });
  }, []);

  const handleDeleteBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleClearLocalData = useCallback(() => {
    clearAllLocalData();
    setCustomDatasets([]);
    setAddedReviewsByDataset({});
    setThresholds(DEFAULT_THRESHOLDS);
    setTopicDefinitions(DEFAULT_TOPIC_DEFINITIONS);
    setCustomStopwords([]);
    setBookmarks([]);
    setDensity('comfortable');
    setOverviewSections(DEFAULT_OVERVIEW_SECTIONS);
    setAnnotationsByDataset({});
    setFieldOverridesByDataset({});
    setCustomLexicon({});
    setCustomTags(DEFAULT_REVIEW_TAGS);
    setSuppressedDuplicatesByDataset({});
    setSnapshots([]);
    setCustomReplyTemplates(DEFAULT_REPLY_TEMPLATES);
    setAlertRules(DEFAULT_ALERT_RULES);
    setListingGoals(DEFAULT_LISTING_GOALS);
    setCollapsedGroups(DEFAULT_COLLAPSED_GROUPS);
    setClusterStatusesByDataset({});
    setInterventions(DEFAULT_INTERVENTIONS);
    setSavedQueries(DEFAULT_SAVED_QUERIES);
    setThemeMode('light');
    setOverviewMode('all');
    setAutoTriageRules(DEFAULT_AUTO_TRIAGE_RULES);
    setSopItems(DEFAULT_SOP_ITEMS);
    setSlaTargetDays(3);
    setPaletteMode('default');
    setCoHostRoster(DEFAULT_COHOST_ROSTER);
    setPinnedListingIds([]);
    setUndoPast([]);
    setUndoFuture([]);
    setActiveDatasetId('seattle_airbnb');
    setFilters(EMPTY_FILTERS);
    showToast('Cleared local workspace data', { tone: 'info' });
  }, [showToast]);

  const handleBuildBackup = useCallback(
    () =>
      buildWorkspaceBackup({
        thresholds,
        topicDefinitions,
        customStopwords,
        customDatasets,
        addedReviewsByDataset,
        bookmarks,
        density,
        overviewSections,
        annotationsByDataset,
        fieldOverridesByDataset,
        customLexicon,
        customTags,
        suppressedDuplicatesByDataset,
        snapshots,
        customReplyTemplates,
        alertRules,
        listingGoals,
        collapsedGroups,
        clusterStatusesByDataset,
        interventions,
        savedQueries,
        themeMode,
        overviewMode,
        autoTriageRules,
        sopItems,
        slaTargetDays,
        paletteMode,
        coHostRoster,
      }),
    [
      thresholds,
      topicDefinitions,
      customStopwords,
      customDatasets,
      addedReviewsByDataset,
      bookmarks,
      density,
      overviewSections,
      annotationsByDataset,
      fieldOverridesByDataset,
      customLexicon,
      customTags,
      suppressedDuplicatesByDataset,
      snapshots,
      customReplyTemplates,
      alertRules,
      listingGoals,
      collapsedGroups,
      clusterStatusesByDataset,
      interventions,
      savedQueries,
      themeMode,
      overviewMode,
      autoTriageRules,
      sopItems,
      slaTargetDays,
      paletteMode,
      coHostRoster,
    ]
  );

  const handleRestoreBackup = useCallback((payload: WorkspaceBackupPayload) => {
    setThresholds(payload.thresholds);
    setTopicDefinitions(payload.topicDefinitions);
    setCustomStopwords(payload.customStopwords);
    setCustomDatasets(payload.customDatasets);
    setAddedReviewsByDataset(payload.addedReviewsByDataset);
    setBookmarks(payload.bookmarks);
    setDensity(payload.density);
    if (payload.overviewSections) {
      setOverviewSections({ ...DEFAULT_OVERVIEW_SECTIONS, ...payload.overviewSections });
    }
    if (payload.annotationsByDataset) setAnnotationsByDataset(payload.annotationsByDataset);
    if (payload.fieldOverridesByDataset) {
      setFieldOverridesByDataset(payload.fieldOverridesByDataset);
    }
    if (payload.customLexicon) setCustomLexicon(payload.customLexicon);
    if (payload.customTags) setCustomTags(payload.customTags);
    if (payload.suppressedDuplicatesByDataset) {
      setSuppressedDuplicatesByDataset(payload.suppressedDuplicatesByDataset);
    }
    if (payload.snapshots) setSnapshots(payload.snapshots);
    if (payload.customReplyTemplates) setCustomReplyTemplates(payload.customReplyTemplates);
    if (payload.alertRules) setAlertRules(payload.alertRules);
    if (payload.listingGoals) setListingGoals(payload.listingGoals);
    if (payload.collapsedGroups) setCollapsedGroups(payload.collapsedGroups);
    if (payload.clusterStatusesByDataset) {
      setClusterStatusesByDataset(payload.clusterStatusesByDataset);
    }
    if (payload.interventions) setInterventions(payload.interventions);
    if (payload.savedQueries) setSavedQueries(payload.savedQueries);
    if (payload.themeMode) setThemeMode(payload.themeMode);
    if (payload.overviewMode) setOverviewMode(payload.overviewMode);
    if (payload.autoTriageRules) setAutoTriageRules(payload.autoTriageRules);
    if (payload.sopItems) setSopItems(payload.sopItems);
    if (typeof payload.slaTargetDays === 'number') setSlaTargetDays(payload.slaTargetDays);
    if (payload.paletteMode) setPaletteMode(payload.paletteMode);
    if (payload.coHostRoster) setCoHostRoster(payload.coHostRoster);
    setFilters(EMPTY_FILTERS);
    showToast('Restored workspace backup');
  }, [showToast]);

  const handleCaptureSnapshot = useCallback(
    (name: string) => {
      const sortedHoods = [...allNeighborhoods].sort((a, b) => b.avgCompound - a.avgCompound);
      const snap: AnalysisSnapshot = {
        id: `snap-${Date.now()}`,
        name,
        createdAt: new Date().toISOString(),
        datasetLabel,
        totalReviews: overview.total,
        avgCompound: overview.avgCompound,
        avgRating: overview.avgRating,
        positivePct: overview.positivePct,
        neutralPct: overview.neutralPct,
        negativePct: overview.negativePct,
        mismatchCount: filteredMismatches.length,
        thresholds: { ...thresholds },
        lexiconCount: Object.keys(customLexicon).length,
        topNeighborhood: sortedHoods[0]?.neighborhood ?? '',
        weakestNeighborhood: sortedHoods[sortedHoods.length - 1]?.neighborhood ?? '',
      };
      setSnapshots((prev) => [snap, ...prev]);
    },
    [allNeighborhoods, datasetLabel, overview, filteredMismatches.length, thresholds, customLexicon]
  );

  const handleDeleteSnapshot = useCallback((id: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const snap: UndoState = {
      annotationsByDataset,
      fieldOverridesByDataset,
      clusterStatusesByDataset,
      alertRules,
      listingGoals,
      customLexicon,
      topicDefinitions,
    };
    setUndoPast((prev) => [...prev.slice(-24), snap]);
    setUndoFuture([]);
  }, [
    annotationsByDataset,
    fieldOverridesByDataset,
    clusterStatusesByDataset,
    alertRules,
    listingGoals,
    customLexicon,
    topicDefinitions,
  ]);

  const handleUndo = useCallback(() => {
    setUndoPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      const current: UndoState = {
        annotationsByDataset,
        fieldOverridesByDataset,
        clusterStatusesByDataset,
        alertRules,
        listingGoals,
        customLexicon,
        topicDefinitions,
      };
      setUndoFuture((f) => [current, ...f.slice(0, 24)]);
      setAnnotationsByDataset(last.annotationsByDataset);
      setFieldOverridesByDataset(last.fieldOverridesByDataset);
      setClusterStatusesByDataset(last.clusterStatusesByDataset);
      setAlertRules(last.alertRules);
      setListingGoals(last.listingGoals);
      setCustomLexicon(last.customLexicon);
      setTopicDefinitions(last.topicDefinitions);
      showToast('Undid last change', { tone: 'undo' });
      return prev.slice(0, -1);
    });
  }, [
    annotationsByDataset,
    fieldOverridesByDataset,
    clusterStatusesByDataset,
    alertRules,
    listingGoals,
    customLexicon,
    topicDefinitions,
    showToast,
  ]);

  const handleRedo = useCallback(() => {
    setUndoFuture((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[0];
      const current: UndoState = {
        annotationsByDataset,
        fieldOverridesByDataset,
        clusterStatusesByDataset,
        alertRules,
        listingGoals,
        customLexicon,
        topicDefinitions,
      };
      setUndoPast((p) => [...p.slice(-24), current]);
      setAnnotationsByDataset(next.annotationsByDataset);
      setFieldOverridesByDataset(next.fieldOverridesByDataset);
      setClusterStatusesByDataset(next.clusterStatusesByDataset);
      setAlertRules(next.alertRules);
      setListingGoals(next.listingGoals);
      setCustomLexicon(next.customLexicon);
      setTopicDefinitions(next.topicDefinitions);
      showToast('Redid change', { tone: 'undo' });
      return prev.slice(1);
    });
  }, [
    annotationsByDataset,
    fieldOverridesByDataset,
    clusterStatusesByDataset,
    alertRules,
    listingGoals,
    customLexicon,
    topicDefinitions,
    showToast,
  ]);

  useEffect(() => {
    const onUndo = () => handleUndo();
    const onRedo = () => handleRedo();
    document.addEventListener('seattle-stays-undo', onUndo);
    document.addEventListener('seattle-stays-redo', onRedo);
    return () => {
      document.removeEventListener('seattle-stays-undo', onUndo);
      document.removeEventListener('seattle-stays-redo', onRedo);
    };
  }, [handleUndo, handleRedo]);

  const handleUpdateAnnotation = useCallback(
    (reviewId: string | number, patch: Partial<ReviewAnnotation>) => {
      pushUndoSnapshot();
      const key = String(reviewId);
      setAnnotationsByDataset((prev) => {
        const dsMap = prev[activeDatasetId] ?? {};
        const existing = dsMap[key] ?? {};
        const nextTags = patch.tags ?? existing.tags ?? [];
        const hadFollowUp = (existing.tags ?? []).includes('Follow-up');
        const hasFollowUp = nextTags.includes('Follow-up');
        const followUpSince =
          hasFollowUp && !hadFollowUp && !patch.followUpSince && !existing.followUpSince
            ? new Date().toISOString().slice(0, 10)
            : hasFollowUp
            ? patch.followUpSince ?? existing.followUpSince
            : undefined;
        return {
          ...prev,
          [activeDatasetId]: {
            ...dsMap,
            [key]: { ...existing, ...patch, followUpSince },
          },
        };
      });
      if (patch.starred !== undefined) {
        showToast(patch.starred ? 'Starred review' : 'Removed star', {
          actionLabel: 'Undo',
          onAction: () => document.dispatchEvent(new CustomEvent('seattle-stays-undo')),
        });
      }
    },
    [activeDatasetId, pushUndoSnapshot, showToast]
  );

  const handleBulkUpdateAnnotations = useCallback(
    (
      reviewIds: Array<string | number>,
      updater: (existing: ReviewAnnotation) => Partial<ReviewAnnotation>,
      summaryLabel: string
    ) => {
      if (reviewIds.length === 0) return;
      pushUndoSnapshot();
      const today = new Date().toISOString().slice(0, 10);
      setAnnotationsByDataset((prev) => {
        const dsMap = { ...(prev[activeDatasetId] ?? {}) };
        for (const id of reviewIds) {
          const key = String(id);
          const existing = dsMap[key] ?? {};
          const patch = updater(existing);
          const nextTags = patch.tags ?? existing.tags ?? [];
          const hadFollowUp = (existing.tags ?? []).includes('Follow-up');
          const hasFollowUp = nextTags.includes('Follow-up');
          const followUpSince =
            hasFollowUp && !hadFollowUp && !patch.followUpSince && !existing.followUpSince
              ? today
              : hasFollowUp
              ? patch.followUpSince ?? existing.followUpSince
              : undefined;
          dsMap[key] = { ...existing, ...patch, followUpSince };
        }
        return { ...prev, [activeDatasetId]: dsMap };
      });
      showToast(summaryLabel, {
        actionLabel: 'Undo',
        onAction: () => document.dispatchEvent(new CustomEvent('seattle-stays-undo')),
      });
    },
    [activeDatasetId, pushUndoSnapshot, showToast]
  );

  const handleSelectPersonaPreset = useCallback(
    (preset: PersonaPresetKey) => {
      if (preset === 'all') {
        setFilters(EMPTY_FILTERS);
        showToast('Showing all reviews', { tone: 'info' });
      } else if (preset === 'at_risk') {
        setFilters({ ...EMPTY_FILTERS, sentiment: 'negative' });
        showToast('Sliced to At-Risk negative reviews', { tone: 'info' });
      } else if (preset === 'mismatches') {
        setFilters({ ...EMPTY_FILTERS, mismatchOnly: true });
        showToast('Sliced to rating vs. sentiment mismatches', { tone: 'info' });
      } else if (preset === 'recent' && recentCutoffDate) {
        setFilters({ ...EMPTY_FILTERS, dateFrom: recentCutoffDate });
        showToast(`Sliced to recent 90 days (since ${recentCutoffDate})`, { tone: 'info' });
      }
    },
    [recentCutoffDate, showToast]
  );

  const handleAddIntervention = useCallback(
    (entry: Omit<InterventionEntry, 'id'>) => {
      const next: InterventionEntry = { ...entry, id: `int-${Date.now()}` };
      setInterventions((prev) => [next, ...prev]);
      showToast(`Logged intervention: ${next.title}`);
    },
    [showToast]
  );

  const handleDeleteIntervention = useCallback(
    (id: string) => {
      setInterventions((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed intervention milestone', { tone: 'info' });
    },
    [showToast]
  );

  const handleSaveQueryPreset = useCallback(
    (label: string, query: string) => {
      const cleanLabel = label.trim();
      const cleanQuery = query.trim();
      if (!cleanLabel || !cleanQuery) return;
      const preset: SavedQueryPreset = {
        id: `q-${Date.now()}`,
        label: cleanLabel,
        query: cleanQuery,
      };
      setSavedQueries((prev) => [preset, ...prev]);
      showToast(`Saved search preset "${cleanLabel}"`);
    },
    [showToast]
  );

  const handleDeleteQueryPreset = useCallback(
    (id: string) => {
      setSavedQueries((prev) => prev.filter((q) => q.id !== id));
      showToast('Deleted search preset', { tone: 'info' });
    },
    [showToast]
  );

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      showToast(next === 'dark' ? 'Slate-pine dark mode enabled' : 'Light reading mode enabled', {
        tone: 'info',
      });
      return next;
    });
  }, [showToast]);

  const handleAddCustomTag = useCallback((tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setCustomTags((prev) =>
      prev.some((t) => t.toLowerCase() === clean.toLowerCase()) ? prev : [...prev, clean]
    );
  }, []);

  const handleUpdateFieldOverride = useCallback(
    (reviewId: string | number, patch: ReviewFieldOverride) => {
      pushUndoSnapshot();
      const key = String(reviewId);
      setFieldOverridesByDataset((prev) => {
        const dsMap = prev[activeDatasetId] ?? {};
        return {
          ...prev,
          [activeDatasetId]: {
            ...dsMap,
            [key]: { ...(dsMap[key] ?? {}), ...patch },
          },
        };
      });
    },
    [activeDatasetId, pushUndoSnapshot]
  );

  const handleUpdateClusterStatus = useCallback(
    (clusterId: string, status: ClusterStatus, note?: string) => {
      pushUndoSnapshot();
      setClusterStatusesByDataset((prev) => {
        const dsMap = prev[activeDatasetId] ?? {};
        return {
          ...prev,
          [activeDatasetId]: {
            ...dsMap,
            [clusterId]: {
              status,
              note: note !== undefined ? note : dsMap[clusterId]?.note,
              updatedAt: new Date().toISOString().slice(0, 10),
            },
          },
        };
      });
    },
    [activeDatasetId, pushUndoSnapshot]
  );

  const handleTogglePinListing = useCallback((listingId: string) => {
    setPinnedListingIds((prev) => {
      if (prev.includes(listingId)) return prev.filter((id) => id !== listingId);
      if (prev.length >= 3) return [...prev.slice(1), listingId];
      return [...prev, listingId];
    });
  }, []);

  const handleComparePinned = useCallback((ids: string[]) => {
    setCompareMode('listings');
    setCompareDatasetsView(false);
    setCompareSelectedIds(ids);
    setActiveTab('compare');
  }, []);

  const handleDeduplicateDataset = useCallback(() => {
    const dupIds = findDuplicateIdsToSuppress(datasetReviews);
    if (dupIds.length === 0) return;
    setSuppressedDuplicatesByDataset((prev) => {
      const existing = new Set(prev[activeDatasetId] ?? []);
      for (const id of dupIds) existing.add(id);
      return { ...prev, [activeDatasetId]: Array.from(existing) };
    });
  }, [datasetReviews, activeDatasetId]);

  const handleRestoreSuppressedDuplicates = useCallback(() => {
    setSuppressedDuplicatesByDataset((prev) => {
      const copy = { ...prev };
      delete copy[activeDatasetId];
      return copy;
    });
  }, [activeDatasetId]);

  const handleSelectCoOccurrencePair = useCallback(
    (topicA: TopicKey, topicB: TopicKey) => {
      setFilters((prev) => {
        if (prev.topic === topicA && prev.topicB === topicB) {
          return { ...prev, topic: '', topicB: '' };
        }
        return { ...prev, topic: topicA, topicB };
      });
    },
    []
  );

  const handleShareView = useCallback(() => {
    if (typeof window === 'undefined') return;
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2000);
  }, []);

  const handleSelectDriver = useCallback((driver: DriverLiftItem) => {
    if (driver.kind === 'topic') {
      setFilters((prev) => ({ ...prev, topic: driver.id }));
    } else {
      setFilters((prev) => ({ ...prev, keyword: driver.id }));
    }
    setActiveTab('reviews');
  }, []);

  const handleInspectHealthIssue = useCallback((issue: DataHealthIssue) => {
    if (issue.id === 'extreme_outliers') {
      setFilters((prev) => ({
        ...prev,
        scoreRange: { id: 'extreme-pos', label: '0.85 to 1.00', min: 0.85, max: 1 },
      }));
      setActiveTab('reviews');
      return;
    }
    if (issue.id === 'duplicates' || issue.id === 'short_reviews') {
      setActiveTab('reviews');
    }
  }, []);

  const handleCompareListing = useCallback((listingId: string) => {
    setCompareMode('listings');
    setCompareSelectedIds((prev) => {
      if (prev.includes(listingId)) return prev;
      if (prev.length < 4) return [...prev, listingId];
      return [...prev.slice(0, 3), listingId];
    });
    setActiveTab('compare');
  }, []);

  const handleCompareNeighborhood = useCallback(
    (neighborhood: string) => {
      setCompareMode('neighborhoods');
      setCompareSelectedIds((prev) => {
        const valid = prev.filter((id) => allNeighborhoods.some((n) => n.neighborhood === id));
        if (valid.includes(neighborhood)) return valid;
        if (valid.length < 2) {
          const fallback = allNeighborhoods.find((n) => n.neighborhood !== neighborhood)?.neighborhood;
          return fallback ? [fallback, neighborhood] : [neighborhood];
        }
        if (valid.length < 4) return [...valid, neighborhood];
        return [...valid.slice(0, 3), neighborhood];
      });
      setActiveTab('compare');
    },
    [allNeighborhoods]
  );

  const handleChangeCompareMode = useCallback(
    (mode: 'listings' | 'neighborhoods') => {
      setCompareMode(mode);
      if (mode === 'neighborhoods') {
        setCompareSelectedIds(allNeighborhoods.slice(0, 2).map((n) => n.neighborhood));
      } else {
        setCompareSelectedIds(allListings.slice(0, 2).map((l) => l.listingId));
      }
    },
    [allListings, allNeighborhoods]
  );

  const handleFilterListingReviews = useCallback((listingId: string) => {
    setFilters({ ...EMPTY_FILTERS, listingId });
    setActiveTab('reviews');
  }, []);

  const handleFilterNeighborhoodReviews = useCallback((neighborhood: string) => {
    setFilters({ ...EMPTY_FILTERS, neighborhood });
    setActiveTab('reviews');
  }, []);

  const handleHeatmapSelectCell = useCallback((listingId: string, topicKey: string) => {
    setFilters({ ...EMPTY_FILTERS, listingId, topic: topicKey });
    setActiveTab('reviews');
  }, []);

  const handleSelectSentiment = useCallback(
    (sentiment: SentimentCategory | 'all') => handleUpdateFilters({ sentiment }),
    [handleUpdateFilters]
  );

  const handleSelectTopic = useCallback(
    (topic: TopicKey | '') => handleUpdateFilters({ topic }),
    [handleUpdateFilters]
  );

  const triggeredAlerts = useMemo<TriggeredAlert[]>(
    () => evaluateAlertRules(alertRules, allListings, allNeighborhoods, filteredMismatches.length),
    [alertRules, allListings, allNeighborhoods, filteredMismatches.length]
  );

  const lengthCorrelation = useMemo(
    () => computeLengthCorrelation(filteredReviews),
    [filteredReviews]
  );

  const complaintClusters = useMemo<ComplaintCluster[]>(
    () => computeComplaintClusters(filteredReviews, topicDefinitions, thresholds, customStopwords),
    [filteredReviews, topicDefinitions, thresholds, customStopwords]
  );

  const nearDuplicates = useMemo<NearDuplicateGroup[]>(
    () => computeNearDuplicates(filteredReviews),
    [filteredReviews]
  );

  const activeClusterStatuses = useMemo(
    () => clusterStatusesByDataset[activeDatasetId] ?? {},
    [clusterStatusesByDataset, activeDatasetId]
  );

  const pinnedListings = useMemo(
    () =>
      pinnedListingIds
        .map((id) => allListings.find((l) => l.listingId === id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l)),
    [pinnedListingIds, allListings]
  );

  const detailListing = useMemo(
    () => (detailListingId ? allListings.find((l) => l.listingId === detailListingId) ?? null : null),
    [detailListingId, allListings]
  );

  const handleInspectNearDuplicate = useCallback((group: NearDuplicateGroup) => {
    const snippet = group.excerpt.split(/\s+/).slice(0, 4).join(' ');
    setFilters({ ...EMPTY_FILTERS, search: snippet ? `"${snippet}"` : '' });
    setActiveTab('reviews');
  }, []);

  const handleExportHtmlReport = useCallback(() => {
    exportStandaloneHtmlReport({
      datasetLabel,
      overview,
      thresholds,
      listings: allListings,
      neighborhoods: allNeighborhoods,
      monthlyTrends,
      complaintClusters,
      clusterStatuses: activeClusterStatuses,
      reviews: filteredReviews,
      listingTitleMap,
    });
  }, [
    datasetLabel,
    overview,
    thresholds,
    allListings,
    allNeighborhoods,
    monthlyTrends,
    complaintClusters,
    activeClusterStatuses,
    filteredReviews,
    listingTitleMap,
  ]);

  const datasetComparisonOptions = useMemo<DatasetOptionSummary[]>(() => {
    const buildSummary = (
      id: string,
      label: string,
      raw: RawReviewRecord[],
      meta: Record<string, ListingMeta>,
      alreadyScored: boolean
    ): DatasetOptionSummary => {
      const scored = alreadyScored
        ? applyThresholds(raw as ReviewRecord[], thresholds, topicDefinitions, true)
        : enrichRawReviews(raw, thresholds, topicDefinitions);
      return {
        id,
        label,
        overview: computeSentimentOverview(scored, meta, thresholds, topicDefinitions),
        topics: computeTopicInsights(scored, thresholds, topicDefinitions),
        mismatchCount: computeRatingMismatches(scored, thresholds).length,
      };
    };

    const list: DatasetOptionSummary[] = [
      buildSummary(
        'seattle_airbnb',
        'Seattle Airbnb',
        SEATTLE_AIRBNB_REVIEWS,
        SEATTLE_LISTING_META,
        !hasLexiconOverrides
      ),
      buildSummary('repo_comments', 'Repo CSV Comments', BUNDLED_REVIEWS, {}, !hasLexiconOverrides),
      ...customDatasets.map((ds) =>
        buildSummary(ds.id, ds.name, ds.reviews, ds.listingMeta ?? {}, false)
      ),
    ];
    return list;
  }, [thresholds, topicDefinitions, customDatasets, hasLexiconOverrides]);

  const handleCopyDigest = useCallback(() => {
    const text = buildExecutiveDigestText({
      datasetLabel,
      overview,
      takeaway: executiveTakeaway,
      triggeredAlerts,
      openFollowUpCount,
      mismatchCount: filteredMismatches.length,
    });
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }, [
    datasetLabel,
    overview,
    executiveTakeaway,
    triggeredAlerts,
    openFollowUpCount,
    filteredMismatches.length,
  ]);

  const handleCopyMarkdownSummary = useCallback(() => {
    const md = buildSlackNotionMarkdownDigest({
      datasetLabel,
      overview,
      takeaway: executiveTakeaway,
      urgency: urgencySummary,
      triggeredAlerts,
      revenueRisk: revenueRiskSummary,
      clusters: complaintClusters,
      topListings: allListings,
      openFollowUpCount,
    });
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(md).catch(() => {});
    }
    showToast('Copied Slack / Notion Markdown brief');
  }, [
    datasetLabel,
    overview,
    executiveTakeaway,
    urgencySummary,
    triggeredAlerts,
    revenueRiskSummary,
    complaintClusters,
    allListings,
    openFollowUpCount,
    showToast,
  ]);

  const handleInspectAlert = useCallback((alert: TriggeredAlert) => {
    if (alert.subjectType === 'listing') {
      setFilters({ ...EMPTY_FILTERS, listingId: alert.subjectId });
      setActiveTab('reviews');
    } else if (alert.subjectType === 'neighborhood') {
      setFilters({ ...EMPTY_FILTERS, neighborhood: alert.subjectId });
      setActiveTab('overview');
    } else if (alert.metric === 'mismatch_count') {
      setFilters({ ...EMPTY_FILTERS, mismatchOnly: true });
      setActiveTab('reviews');
    }
  }, []);

  const handleSelectComplaintCluster = useCallback((cluster: ComplaintCluster) => {
    setFilters({
      ...EMPTY_FILTERS,
      sentiment: 'negative',
      topic: cluster.topicKey === 'general' ? '' : cluster.topicKey,
      keyword: cluster.phrase,
    });
    setActiveTab('reviews');
  }, []);

  const handleRunAutoTriage = useCallback(() => {
    const matched = matchReviewsForAutoTriage(datasetReviews, autoTriageRules, activeAnnotations);
    if (matched.length === 0) return;
    pushUndoSnapshot();
    const today = new Date().toISOString().slice(0, 10);
    setAnnotationsByDataset((prev) => {
      const dsMap = { ...(prev[activeDatasetId] ?? {}) };
      for (const { review, rule } of matched) {
        const key = String(review.id);
        const existing = dsMap[key] ?? {};
        const tagSet = new Set(existing.tags ?? []);
        if (rule.actionTag) {
          tagSet.add(rule.actionTag);
          if (rule.actionTag === 'Follow-up') tagSet.delete('Resolved');
        }
        const nextTags = Array.from(tagSet);
        const followUpSince =
          nextTags.includes('Follow-up') && !existing.followUpSince
            ? today
            : existing.followUpSince;
        dsMap[key] = {
          ...existing,
          tags: nextTags,
          starred: rule.actionStar ? true : existing.starred,
          workflowStatus: rule.actionStatus,
          followUpSince,
        };
      }
      return { ...prev, [activeDatasetId]: dsMap };
    });
    showToast(`Auto-triaged ${matched.length} review${matched.length === 1 ? '' : 's'}`, {
      actionLabel: 'Undo',
      onAction: () => document.dispatchEvent(new CustomEvent('seattle-stays-undo')),
    });
  }, [datasetReviews, autoTriageRules, activeAnnotations, activeDatasetId, pushUndoSnapshot, showToast]);

  const handleToggleSopItem = useCallback((id: string) => {
    setSopItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  }, []);

  const handleAddSopItem = useCallback(
    (item: Omit<SopChecklistItem, 'id' | 'completed'>) => {
      const next: SopChecklistItem = {
        ...item,
        id: `sop-${Date.now()}`,
        completed: false,
      };
      setSopItems((prev) => [next, ...prev]);
      showToast(`Added SOP check: ${next.title}`);
    },
    [showToast]
  );

  const handleDeleteSopItem = useCallback(
    (id: string) => {
      setSopItems((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed SOP check', { tone: 'info' });
    },
    [showToast]
  );

  const handleSyncSopFromClusters = useCallback(() => {
    const existingClusterIds = new Set(
      sopItems.map((i) => i.sourceClusterId).filter((id): id is string => Boolean(id))
    );
    const additions: SopChecklistItem[] = [];
    for (const cluster of complaintClusters.slice(0, 5)) {
      if (existingClusterIds.has(cluster.id)) continue;
      additions.push({
        id: `sop-${cluster.id}-${Date.now()}`,
        title: `Audit & resolve "${cluster.phrase}" feedback (${cluster.count} mentions)`,
        topicLabel: cluster.label,
        frequency: 'Every turnover',
        completed: false,
        sourceClusterId: cluster.id,
      });
    }
    if (additions.length === 0) {
      showToast('All active complaint clusters already have SOP checks', { tone: 'info' });
      return;
    }
    setSopItems((prev) => [...additions, ...prev]);
    showToast(`Added ${additions.length} SOP check${additions.length === 1 ? '' : 's'} from clusters`);
  }, [complaintClusters, sopItems, showToast]);

  const handleEscalateUrgentReviews = useCallback(
    (reviewIds: Array<string | number>, label: string) => {
      const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
      handleBulkUpdateAnnotations(
        reviewIds,
        (existing) => {
          const tags = new Set(existing.tags ?? []);
          tags.add('Follow-up');
          tags.delete('Resolved');
          const nextLog = [
            { at: stamp, actor: 'Urgency Detector', action: 'Escalated to Follow-up queue' },
            ...(existing.handoffLog ?? []),
          ].slice(0, 20);
          return {
            tags: Array.from(tags),
            workflowStatus: 'open',
            handoffLog: nextLog,
          };
        },
        `Escalated ${label} to Triage queue`
      );
    },
    [handleBulkUpdateAnnotations]
  );

  const handleToggleGroup = useCallback((groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  }, []);

  const handleSetAllGroups = useCallback((collapsed: boolean) => {
    setCollapsedGroups({
      trends: collapsed,
      drivers: collapsed,
      valueAndGoals: collapsed,
      topicsAndClusters: collapsed,
      dataAndListings: collapsed,
    });
  }, []);

  const showExecSection = overviewMode === 'all' || overviewMode === 'executive';
  const showOpsSection = overviewMode === 'all' || overviewMode === 'ops';
  const showPricingSection = overviewMode === 'all' || overviewMode === 'pricing';

  const sectionGap = density === 'compact' ? 'space-y-4' : 'space-y-6';
  const mainPad = density === 'compact' ? 'py-5' : 'py-7';

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#14231F] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenImporter={() => setIsImporterOpen(true)}
        followUpCount={openFollowUpCount}
        triggeredAlerts={triggeredAlerts}
        criticalUrgencySignals={urgencySummary.signals.filter((s) => s.severity === 'critical')}
        onInspectAlert={handleInspectAlert}
        onInspectReview={setInspectedReview}
      />

      <StickyFilterBar
        filters={filters}
        filteredCount={filteredReviews.length}
        totalCount={datasetReviews.length}
        topicDefinitions={topicDefinitions}
        listingTitleMap={listingTitleMap}
        onUpdateFilters={handleUpdateFilters}
        onClearAllFilters={handleClearAllFilters}
      />

      <main
        className={`flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 ${mainPad} pb-24 md:pb-8 ${sectionGap} ${
          isReportOpen ? 'no-print' : ''
        }`}
      >
        <WorkspaceBar
          activeDatasetId={activeDatasetId}
          onSelectDataset={handleSelectDataset}
          seattleCount={seattleCount}
          repoCount={repoCount}
          customDatasets={customDatasets}
          onRenameCustomDataset={handleRenameCustomDataset}
          onDeleteCustomDataset={handleDeleteCustomDataset}
          thresholds={thresholds}
          onChangeThresholds={setThresholds}
          onOpenSandbox={() => setIsSandboxOpen(true)}
          onOpenReport={() => setIsReportOpen(true)}
          onOpenCommand={() => setIsCommandOpen(true)}
          onOpenCustomizeOverview={() => setIsOverviewConfigOpen(true)}
          onOpenLexicon={() => setIsLexiconOpen(true)}
          lexiconOverrideCount={Object.keys(customLexicon).length}
          onOpenSnapshots={() => setIsSnapshotsOpen(true)}
          snapshotsCount={snapshots.length}
          onOpenBriefing={() => setIsBriefingOpen(true)}
          onShareView={handleShareView}
          onExportHtmlReport={handleExportHtmlReport}
          onOpenExportWizard={() => setIsExportWizardOpen(true)}
          onOpenTour={() => setIsTourOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenOwnerPacket={() => setIsOwnerPacketOpen(true)}
          onOpenDispatchSheet={() => setIsDispatchOpen(true)}
          onCopyMarkdownSummary={handleCopyMarkdownSummary}
          themeMode={themeMode}
          onToggleTheme={handleToggleTheme}
          canUndo={undoPast.length > 0}
          canRedo={undoFuture.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          shareCopied={shareCopied}
          density={density}
          onToggleDensity={() =>
            setDensity((prev) => (prev === 'comfortable' ? 'compact' : 'comfortable'))
          }
          bookmarks={bookmarks}
          onSaveBookmark={handleSaveBookmark}
          onApplyBookmark={handleApplyBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          topicDefinitions={topicDefinitions}
          filters={filters}
          onUpdateFilters={handleUpdateFilters}
          onClearAllFilters={handleClearAllFilters}
          filteredCount={filteredReviews.length}
          totalCount={datasetReviews.length}
          listingTitleMap={listingTitleMap}
        />

        {activeTab === 'overview' && (
          <div className={sectionGap}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-1">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#14231F]">
                  {activeDatasetId === 'seattle_airbnb'
                    ? 'Seattle Airbnb sentiment'
                    : activeDatasetId === 'repo_comments'
                    ? 'Repository CSV comments'
                    : datasetLabel}
                </h1>
                <p className="text-sm text-[#475550] mt-1.5 max-w-[70ch]">
                  {activeDatasetId === 'seattle_airbnb'
                    ? 'Explore guest sentiment across 12 Seattle neighborhoods, watchlist alerts, listing goals, trends, and recurring themes. Press ⌘K to jump anywhere.'
                    : activeDatasetId === 'repo_comments'
                    ? 'Bundled comment sample from the repository CSV scored with VADER polarity. Switch back to Seattle Airbnb for map, trends, pricing, and host insights.'
                    : 'Custom CSV dataset stored locally in your browser with full VADER polarity scoring and interactive cross-filtering.'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => handleSetAllGroups(false)}
                  className="text-[#475550] hover:text-[#1E5B4C] hover:underline cursor-pointer"
                >
                  Expand all
                </button>
                <span aria-hidden="true" className="text-[#CBD3CE]">·</span>
                <button
                  type="button"
                  onClick={() => handleSetAllGroups(true)}
                  className="text-[#475550] hover:text-[#1E5B4C] hover:underline cursor-pointer"
                >
                  Collapse all
                </button>
              </div>
            </div>

            <OverviewModeBar mode={overviewMode} onChangeMode={setOverviewMode} />

            <QuickSliceBar
              activePreset={activePersonaPreset}
              onSelectPreset={handleSelectPersonaPreset}
              counts={quickSliceCounts}
            />

            <OverviewJumpRail overviewMode={overviewMode} hasActiveFilters={hasActiveFilters} />

            {(showExecSection || showOpsSection) && (
              <div id="sec-overview-alerts" className={`scroll-mt-28 ${sectionGap}`}>
                {showExecSection && overviewSections.executiveTakeaway && (
                  <ExecutiveTakeawayBanner
                    takeaway={executiveTakeaway}
                    onJumpToReviews={() => setActiveTab('reviews')}
                    onCopyDigest={handleCopyDigest}
                  />
                )}

                <WatchlistAlertsPanel
                  rules={alertRules}
                  triggeredAlerts={triggeredAlerts}
                  onChangeRules={(next) => {
                    pushUndoSnapshot();
                    setAlertRules(next);
                  }}
                  onInspectAlert={handleInspectAlert}
                />

                <UrgencyDetectorPanel
                  summary={urgencySummary}
                  annotations={activeAnnotations}
                  onInspectReviewListing={handleFilterListingReviews}
                  onInspectReview={setInspectedReview}
                  onEscalateToTriage={handleEscalateUrgentReviews}
                />
              </div>
            )}

            {(showExecSection || showOpsSection) && (
              <div id="sec-overview-journey" className={`scroll-mt-28 ${sectionGap}`}>
                {showExecSection && overviewSections.metrics && (
                  <OverviewMetrics
                    overview={overview}
                    thresholds={thresholds}
                    datasetLabel={datasetLabel}
                  />
                )}

                {showExecSection && (
                  <RevenueRiskPanel
                    summary={revenueRiskSummary}
                    onInspectListing={(id) => setDetailListingId(id)}
                  />
                )}

                <GuestJourneyPanel
                  stages={guestJourneyStages}
                  thresholds={thresholds}
                  onFilterStageQuery={(q) => {
                    handleUpdateFilters({ search: q });
                    setActiveTab('reviews');
                  }}
                  onInspectReview={setInspectedReview}
                />

                {showExecSection && overviewSections.distribution && (
                  <ChartsRow
                    overview={overview}
                    histogramBins={histogramBins}
                    thresholds={thresholds}
                    activeSentiment={filters.sentiment}
                    onSelectSentiment={handleSelectSentiment}
                    activeScoreRange={filters.scoreRange}
                    onSelectScoreRange={(scoreRange) => handleUpdateFilters({ scoreRange })}
                    activeListingId={filters.listingId}
                    onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                    listings={allListings}
                    paletteMode={paletteMode}
                  />
                )}

                {/* Interactive Seattle Map + Star Rating Distribution */}
                {showExecSection &&
                  overviewSections.mapAndRatings &&
                  (activeDatasetId === 'seattle_airbnb' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                      <div className="lg:col-span-7 flex flex-col">
                        <SeattleMap
                          neighborhoods={allNeighborhoods}
                          thresholds={thresholds}
                          activeNeighborhood={filters.neighborhood}
                          onSelectNeighborhood={(neighborhood) =>
                            handleUpdateFilters({ neighborhood })
                          }
                        />
                      </div>
                      <div className="lg:col-span-5 flex flex-col">
                        <RatingDistributionChart
                          points={ratingDistribution}
                          thresholds={thresholds}
                          activeRating={filters.rating}
                          onSelectRating={(rating) => handleUpdateFilters({ rating })}
                        />
                      </div>
                    </div>
                  ) : (
                    <RatingDistributionChart
                      points={ratingDistribution}
                      thresholds={thresholds}
                      activeRating={filters.rating}
                      onSelectRating={(rating) => handleUpdateFilters({ rating })}
                    />
                  ))}

                {showOpsSection && (
                  <AutoTriagePanel
                    rules={autoTriageRules}
                    reviews={datasetReviews}
                    annotations={activeAnnotations}
                    topicDefinitions={topicDefinitions}
                    customTags={customTags}
                    onChangeRules={setAutoTriageRules}
                    onRunAutoTriage={handleRunAutoTriage}
                  />
                )}

                {showOpsSection && (
                  <TurnoverSopPanel
                    items={sopItems}
                    clusters={complaintClusters}
                    onToggleItem={handleToggleSopItem}
                    onAddItem={handleAddSopItem}
                    onDeleteItem={handleDeleteSopItem}
                    onSyncFromClusters={handleSyncSopFromClusters}
                    onOpenDispatchSheet={() => setIsDispatchOpen(true)}
                  />
                )}
              </div>
            )}

            {(showExecSection || showOpsSection) && (
              <div id="sec-overview-trends" className="scroll-mt-28">
              <CollapsibleGroup
                id="trends"
                title="Trends, trajectories & momentum"
                subtitle="Monthly volume & sentiment with 3-mo MA, neighborhood sparklines, H1/H2 comparison, and seasonality"
                summary={`${monthlyTrends.length} months · ${neighborhoodSparklines.length} neighborhoods`}
                collapsed={Boolean(collapsedGroups.trends)}
                onToggle={handleToggleGroup}
              >
                {overviewSections.trends && (
                  <TrendChart
                    points={monthlyTrends}
                    thresholds={thresholds}
                    activeMonth={filters.month}
                    onSelectMonth={(month) => handleUpdateFilters({ month })}
                    paletteMode={paletteMode}
                  />
                )}

                <TopicDriftChart
                  drift={seasonalTopicDrift}
                  paletteMode={paletteMode}
                  onSelectTopic={(topic) => handleUpdateFilters({ topic })}
                />

                {overviewSections.sparklines && neighborhoodSparklines.length > 0 && (
                  <NeighborhoodSparklines
                    items={neighborhoodSparklines}
                    activeNeighborhood={filters.neighborhood}
                    onSelectNeighborhood={(neighborhood) =>
                      handleUpdateFilters({ neighborhood })
                    }
                  />
                )}

                {momentumPoints.length > 0 && (
                  <MomentumMatrix
                    points={momentumPoints}
                    thresholds={thresholds}
                    onSelectListing={(id) => setDetailListingId(id)}
                  />
                )}

                <InterventionTracker
                  interventions={interventions}
                  listings={allListings}
                  reviews={datasetReviews}
                  thresholds={thresholds}
                  onAddIntervention={handleAddIntervention}
                  onDeleteIntervention={handleDeleteIntervention}
                />

                {overviewSections.periodCompare && (
                  <PeriodComparison
                    comparison={periodComparison}
                    dateFrom={filters.dateFrom}
                    dateTo={filters.dateTo}
                    onChangeDateRange={(dateFrom, dateTo) =>
                      handleUpdateFilters({ dateFrom, dateTo })
                    }
                  />
                )}

                {overviewSections.seasonality && (
                  <SeasonalityChart
                    seasons={seasonalData.seasons}
                    weekdays={seasonalData.weekdays}
                    thresholds={thresholds}
                  />
                )}

                <ActivityTimelineChart
                  reviews={filteredReviews}
                  interventions={interventions}
                  onSelectMonth={(month) => handleUpdateFilters({ month })}
                />

                <SeasonalityHeatmap
                  reviews={filteredReviews}
                  thresholds={thresholds}
                  onSelectMonth={(month) => handleUpdateFilters({ month })}
                />

                <NeighborhoodRadarChart
                  neighborhoods={allNeighborhoods}
                  topicDefinitions={topicDefinitions}
                />
              </CollapsibleGroup>
              </div>
            )}

            {showExecSection && (
              <CollapsibleGroup
                id="drivers"
                title="Drivers, review length & statistical rigor"
                subtitle="Term/topic lift impact, quartile distribution, and word-count correlation scatter"
                summary={
                  lengthCorrelation.pearsonR !== null
                    ? `Length r = ${lengthCorrelation.pearsonR.toFixed(2)} · Median ${summaryStats.median.toFixed(2)}`
                    : `Median ${summaryStats.median.toFixed(2)}`
                }
                collapsed={Boolean(collapsedGroups.drivers)}
                onToggle={handleToggleGroup}
              >
                {overviewSections.driverLiftAndStats && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7 flex flex-col">
                      <DriverLiftChart
                        drivers={driverLift}
                        onSelectDriver={handleSelectDriver}
                      />
                    </div>
                    <div className="lg:col-span-5 flex flex-col">
                      <StatsSummaryPanel stats={summaryStats} />
                    </div>
                  </div>
                )}

                <LengthScatterChart
                  data={lengthCorrelation}
                  onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                />
              </CollapsibleGroup>
            )}

            {(showPricingSection || showOpsSection) && (
              <div id="sec-overview-simulator" className="scroll-mt-28">
              <CollapsibleGroup
                id="valueAndGoals"
                title="Price value, mismatches & SLA goals"
                subtitle="Value discovery scatter, rating mismatch detector, neighborhood benchmarks, listing target scorecard, and host breakdowns"
                summary={`${filteredMismatches.length} mismatch${filteredMismatches.length === 1 ? '' : 'es'} · ${allListings.length} listings`}
                collapsed={Boolean(collapsedGroups.valueAndGoals)}
                onToggle={handleToggleGroup}
              >
                {overviewSections.valueAndMismatches && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7 flex flex-col">
                      <ValueScatterChart
                        listings={allListings}
                        thresholds={thresholds}
                        activeListingId={filters.listingId}
                        onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                      />
                    </div>
                    <div className="lg:col-span-5 flex flex-col">
                      <MismatchDetector
                        mismatches={filters.mismatchOnly ? allMismatches : filteredMismatches}
                        listingTitleMap={listingTitleMap}
                        activeMismatchOnly={filters.mismatchOnly}
                        onToggleMismatchFilter={() =>
                          handleUpdateFilters({ mismatchOnly: !filters.mismatchOnly })
                        }
                        onSelectReviewListing={handleFilterListingReviews}
                        onInspectReview={setInspectedReview}
                      />
                    </div>
                  </div>
                )}

                {showPricingSection && (
                  <NeighborhoodGapBenchmarker
                    cityAvgPrice={neighborhoodGapSummary.cityAvgPrice}
                    cityAvgCompound={neighborhoodGapSummary.cityAvgCompound}
                    rows={neighborhoodGapSummary.rows}
                    onSelectNeighborhood={(neighborhood) =>
                      handleUpdateFilters({ neighborhood })
                    }
                  />
                )}

                {showPricingSection && (
                  <PricingElasticityPanel summary={pricingElasticity} />
                )}

                <WhatIfSimulatorPanel
                  reviews={filteredReviews}
                  listings={allListings}
                  topicDefinitions={topicDefinitions}
                  thresholds={thresholds}
                  onOpenScorecard={(id) => setScorecardListingId(id)}
                />

                <ListingGoalsPanel
                  listings={allListings}
                  goals={listingGoals}
                  onChangeGoals={(next) => {
                    pushUndoSnapshot();
                    setListingGoals(next);
                  }}
                  onOpenScorecard={(id) => setScorecardListingId(id)}
                />

                {overviewSections.breakdowns && (
                  <BreakdownCharts
                    roomTypes={roomTypeMetrics}
                    hosts={hostMetrics}
                    thresholds={thresholds}
                    onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                  />
                )}

                {hostPortfolioRows.length > 0 && (
                  <HostPortfolioPanel
                    rows={hostPortfolioRows}
                    thresholds={thresholds}
                    onFilterHost={(hostName) => {
                      const match = allListings.find((l) => l.hostName === hostName);
                      if (match) handleUpdateFilters({ listingId: match.listingId });
                    }}
                  />
                )}
              </CollapsibleGroup>
              </div>
            )}

            {showOpsSection && (
              <div id="sec-overview-topics" className="scroll-mt-28">
              <CollapsibleGroup
                id="topicsAndClusters"
                title="Topics, velocity, complaint clusters & phrase contrast"
                subtitle="Cross-filterable themes, fastest rising/cooling topics, auto-grouped negative clusters, amenity gaps, and listing disclaimers"
                summary={`${topicInsights.length} topics · ${complaintClusters.length} clusters`}
                collapsed={Boolean(collapsedGroups.topicsAndClusters)}
                onToggle={handleToggleGroup}
              >
                <TopicVelocityPanel
                  items={topicVelocityItems}
                  onSelectTopic={(topicKey) => handleUpdateFilters({ topic: topicKey })}
                />

                {overviewSections.topics && (
                  <TopicInsights
                    topics={topicInsights}
                    thresholds={thresholds}
                    activeTopic={filters.topic}
                    onSelectTopic={handleSelectTopic}
                    onEditTopics={() => setIsTopicModalOpen(true)}
                  />
                )}

                <ComplaintClusters
                  clusters={complaintClusters}
                  clusterStatuses={activeClusterStatuses}
                  listingTitleMap={listingTitleMap}
                  onUpdateClusterStatus={handleUpdateClusterStatus}
                  onSelectCluster={handleSelectComplaintCluster}
                  onCopiedWorkOrder={(cluster) =>
                    showToast(`Copied cleaner work order for "${cluster.phrase}"`)
                  }
                />

                {(overviewSections.topicCoOccurrence || overviewSections.phraseContrast) && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    {overviewSections.topicCoOccurrence && (
                      <div
                        className={`${
                          overviewSections.phraseContrast ? 'lg:col-span-6' : 'lg:col-span-12'
                        } flex flex-col`}
                      >
                        <TopicCoOccurrenceMatrixView
                          matrix={topicCoOccurrence}
                          activeTopic={filters.topic}
                          activeTopicB={filters.topicB}
                          onSelectPair={handleSelectCoOccurrencePair}
                        />
                      </div>
                    )}
                    {overviewSections.phraseContrast && (
                      <div
                        className={`${
                          overviewSections.topicCoOccurrence ? 'lg:col-span-6' : 'lg:col-span-12'
                        } flex flex-col`}
                      >
                        <PhraseContrastChart
                          positive={phraseContrast.positive}
                          negative={phraseContrast.negative}
                          activeKeyword={filters.keyword}
                          onSelectPhrase={(keyword) => handleUpdateFilters({ keyword })}
                        />
                      </div>
                    )}
                  </div>
                )}

                <AmenityGapPanel
                  gaps={amenityGaps}
                  onFilterAmenityQuery={(q) => {
                    handleUpdateFilters({ search: q });
                    setActiveTab('reviews');
                  }}
                  onInspectListing={(id) => setDetailListingId(id)}
                  onInspectReview={setInspectedReview}
                />

                <DisclaimerGeneratorPanel
                  reviews={datasetReviews}
                  listings={allListings}
                  clusters={complaintClusters}
                  onCopied={(msg) => showToast(msg)}
                />
              </CollapsibleGroup>
              </div>
            )}

            {(overviewMode === 'all' || showPricingSection) && (
              <div id="sec-overview-listings" className="scroll-mt-28">
              <CollapsibleGroup
                id="dataAndListings"
                title="Listings table, keywords & dataset health"
                subtitle="Compact rollup table, frequent phrases cloud, and duplicate/outlier health audit"
                summary={`${allListings.length} listings · ${healthIssues.filter((i) => i.count > 0).length} audit flags`}
                collapsed={Boolean(collapsedGroups.dataAndListings)}
                onToggle={handleToggleGroup}
              >
                {overviewSections.listingsAndKeywords && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-7">
                      <TopListings
                        listings={allListings}
                        neighborhoodsRollup={allNeighborhoods}
                        thresholds={thresholds}
                        activeListingId={filters.listingId}
                        activeNeighborhood={filters.neighborhood}
                        density={density}
                        pinnedListingIds={pinnedListingIds}
                        onTogglePinListing={handleTogglePinListing}
                        onOpenDetail={(id) => setDetailListingId(id)}
                        onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                        onSelectNeighborhood={(neighborhood) =>
                          handleUpdateFilters({ neighborhood })
                        }
                        onCompareListing={handleCompareListing}
                        onCompareNeighborhood={handleCompareNeighborhood}
                        onOpenScorecard={(id) => setScorecardListingId(id)}
                        compact
                        onViewAll={() => setActiveTab('listings')}
                      />
                    </div>
                    <div className="lg:col-span-5">
                      <WordCloudVisualizer
                        reviews={filteredReviews}
                        thresholds={thresholds}
                        activeKeyword={filters.keyword}
                        onSelectKeyword={(keyword) => handleUpdateFilters({ keyword })}
                        customStopwords={customStopwords}
                        onAddStopword={handleAddStopword}
                        onRemoveStopword={handleRemoveStopword}
                        onResetStopwords={handleResetStopwords}
                        compact
                        onViewAll={() => setActiveTab('keywords')}
                      />
                    </div>
                  </div>
                )}

                {overviewSections.healthAudit && (
                  <DataHealthPanel
                    issues={healthIssues}
                    totalReviews={filteredReviews.length}
                    suppressedDuplicateCount={activeSuppressedDupIds.length}
                    nearDuplicates={nearDuplicates}
                    onInspectIssue={handleInspectHealthIssue}
                    onInspectNearDuplicate={handleInspectNearDuplicate}
                    onDeduplicate={handleDeduplicateDataset}
                    onRestoreSuppressed={handleRestoreSuppressedDuplicates}
                  />
                )}
              </CollapsibleGroup>
              </div>
            )}
          </div>
        )}

        {activeTab === 'listings' && (
          <div className={sectionGap}>
            <TopListings
              listings={allListings}
              neighborhoodsRollup={allNeighborhoods}
              thresholds={thresholds}
              activeListingId={filters.listingId}
              activeNeighborhood={filters.neighborhood}
              density={density}
              pinnedListingIds={pinnedListingIds}
              onTogglePinListing={handleTogglePinListing}
              onOpenDetail={(id) => setDetailListingId(id)}
              onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
              onSelectNeighborhood={(neighborhood) => handleUpdateFilters({ neighborhood })}
              onCompareListing={handleCompareListing}
              onCompareNeighborhood={handleCompareNeighborhood}
              onOpenScorecard={(id) => setScorecardListingId(id)}
            />

            <TopicHeatmap
              listings={allListings}
              topicDefinitions={topicDefinitions}
              thresholds={thresholds}
              onSelectCell={handleHeatmapSelectCell}
            />
          </div>
        )}

        {activeTab === 'compare' && (
          <div className={sectionGap}>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAECE9]">
              <button
                type="button"
                onClick={() => setCompareDatasetsView(false)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  !compareDatasetsView
                    ? 'bg-white text-[#14231F] shadow-sm'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                Listings &amp; neighborhoods
              </button>
              <button
                type="button"
                onClick={() => setCompareDatasetsView(true)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  compareDatasetsView
                    ? 'bg-white text-[#14231F] shadow-sm'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                Datasets ({datasetComparisonOptions.length})
              </button>
            </div>

            {compareDatasetsView ? (
              <DatasetComparison
                datasets={datasetComparisonOptions}
                topicDefinitions={topicDefinitions}
                thresholds={thresholds}
              />
            ) : (
              <ListingComparison
                mode={compareMode}
                onChangeMode={handleChangeCompareMode}
                listings={allListings}
                neighborhoods={allNeighborhoods}
                selectedIds={compareSelectedIds}
                onChangeSelectedIds={setCompareSelectedIds}
                topicDefinitions={topicDefinitions}
                thresholds={thresholds}
                onFilterListingReviews={handleFilterListingReviews}
                onFilterNeighborhoodReviews={handleFilterNeighborhoodReviews}
              />
            )}
          </div>
        )}

        {activeTab === 'keywords' && (
          <WordCloudVisualizer
            reviews={filteredReviews}
            thresholds={thresholds}
            activeKeyword={filters.keyword}
            onSelectKeyword={(keyword) => handleUpdateFilters({ keyword })}
            customStopwords={customStopwords}
            onAddStopword={handleAddStopword}
            onRemoveStopword={handleRemoveStopword}
            onResetStopwords={handleResetStopwords}
          />
        )}

        {activeTab === 'reviews' && (
          <ReviewExplorer
            reviews={filteredReviews}
            allListingIds={allListingIds}
            listingTitleMap={listingTitleMap}
            topicDefinitions={topicDefinitions}
            filters={filters}
            thresholds={thresholds}
            localReviewIds={localReviewIds}
            density={density}
            onUpdateFilters={handleUpdateFilters}
            onClearAllFilters={handleClearAllFilters}
            onEditLocalReview={handleEditLocalReview}
            onDeleteLocalReview={handleDeleteLocalReview}
            onBulkDeleteLocalReviews={handleBulkDeleteLocalReviews}
            annotations={activeAnnotations}
            customTags={customTags}
            customTemplates={customReplyTemplates}
            onOpenTemplates={() => setIsTemplatesOpen(true)}
            onUpdateAnnotation={handleUpdateAnnotation}
            onAddCustomTag={handleAddCustomTag}
            onUpdateFieldOverride={handleUpdateFieldOverride}
            savedQueries={savedQueries}
            onSaveQueryPreset={handleSaveQueryPreset}
            onDeleteQueryPreset={handleDeleteQueryPreset}
            onOpenExportWizard={() => setIsExportWizardOpen(true)}
            onBulkUpdateAnnotations={handleBulkUpdateAnnotations}
          />
        )}

        {activeTab === 'triage' && (
          <ActionQueue
            reviews={datasetReviews}
            mismatches={allMismatches}
            annotations={activeAnnotations}
            listingTitleMap={listingTitleMap}
            topicDefinitions={topicDefinitions}
            customTemplates={customReplyTemplates}
            coHostRoster={coHostRoster}
            slaTargetDays={slaTargetDays}
            onChangeSlaTargetDays={(days) => {
              setSlaTargetDays(days);
              showToast(`Reply SLA target set to ${days} day${days === 1 ? '' : 's'}`, {
                tone: 'info',
              });
            }}
            onUpdateAnnotation={handleUpdateAnnotation}
            onOpenTemplates={() => setIsTemplatesOpen(true)}
            onOpenDispatchSheet={() => setIsDispatchOpen(true)}
            onJumpToReviews={(listingId) => {
              if (listingId) setFilters({ ...EMPTY_FILTERS, listingId });
              setActiveTab('reviews');
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6E3] bg-white mt-10 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64726D]">
          <span>Seattle Stays · VADER Sentiment Analytics</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              className="text-[#475550] hover:text-[#1E5B4C] hover:underline font-medium cursor-pointer"
            >
              Shortcuts (?)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="text-[#1E5B4C] hover:underline font-medium cursor-pointer"
            >
              Backup / restore JSON
            </button>
            <span aria-hidden="true">·</span>
            <span>MIT License</span>
          </div>
        </div>
      </footer>

      <LiveSentimentDrawer
        key={`${activeDatasetId}-${Object.entries(customLexicon).map(([k, v]) => `${k}:${v}`).join(',')}`}
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
        thresholds={thresholds}
        topicDefinitions={topicDefinitions}
        availableListings={availableListingsForDrawer}
        onAddReview={handleAddReview}
      />

      <DataImporterModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImportReviews={handleImportReviews}
        hasLocalData={hasLocalData}
        onClearLocalData={handleClearLocalData}
      />

      <TopicManagerModal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        topics={topicDefinitions}
        onSaveTopics={(next) => {
          pushUndoSnapshot();
          setTopicDefinitions(next);
          if (filters.topic && !next.some((t) => t.key === filters.topic)) {
            handleUpdateFilters({ topic: '' });
          }
        }}
      />

      <PrintReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        datasetLabel={datasetLabel}
        thresholds={thresholds}
        overview={overview}
        histogramBins={histogramBins}
        topics={topicInsights}
        listings={allListings}
        neighborhoods={allNeighborhoods}
        mismatches={filteredMismatches}
      />

      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        listings={allListings}
        neighborhoods={allNeighborhoods}
        topics={topicDefinitions}
        bookmarks={bookmarks}
        onSelectTab={setActiveTab}
        onSelectListing={(id) => {
          handleUpdateFilters({ listingId: id });
          setActiveTab('reviews');
        }}
        onSelectNeighborhood={(hood) => {
          handleUpdateFilters({ neighborhood: hood });
          setActiveTab('overview');
        }}
        onSelectTopic={(topicKey) => {
          handleUpdateFilters({ topic: topicKey });
          setActiveTab('reviews');
        }}
        onApplyBookmark={handleApplyBookmark}
        onOpenImporter={() => setIsImporterOpen(true)}
        onOpenSandbox={() => setIsSandboxOpen(true)}
        onOpenReport={() => setIsReportOpen(true)}
        onOpenBackup={() => setIsBackupOpen(true)}
        onOpenTopics={() => setIsTopicModalOpen(true)}
        onOpenLexicon={() => setIsLexiconOpen(true)}
        onOpenSnapshots={() => setIsSnapshotsOpen(true)}
        onOpenBriefing={() => setIsBriefingOpen(true)}
        onOpenTemplates={() => setIsTemplatesOpen(true)}
        onOpenCustomizeOverview={() => setIsOverviewConfigOpen(true)}
        onShareView={handleShareView}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        buildBackup={handleBuildBackup}
        onRestoreBackup={handleRestoreBackup}
        summary={{
          customDatasets: customDatasets.length,
          addedReviews: totalAddedReviews,
          customTopics: topicDefinitions.length,
          customStopwords: customStopwords.length,
          bookmarks: bookmarks.length,
        }}
      />

      <LexiconModal
        isOpen={isLexiconOpen}
        onClose={() => setIsLexiconOpen(false)}
        lexicon={customLexicon}
        onChangeLexicon={(next) => {
          pushUndoSnapshot();
          setCustomLexicon(next);
        }}
        impactSummary={lexiconImpact}
      />

      <SnapshotsModal
        isOpen={isSnapshotsOpen}
        onClose={() => setIsSnapshotsOpen(false)}
        snapshots={snapshots}
        currentDatasetLabel={datasetLabel}
        currentTotal={overview.total}
        currentAvgCompound={overview.avgCompound}
        onCaptureSnapshot={handleCaptureSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />

      <BriefingDeckModal
        isOpen={isBriefingOpen}
        onClose={() => setIsBriefingOpen(false)}
        datasetLabel={datasetLabel}
        takeaway={executiveTakeaway}
        overview={overview}
        thresholds={thresholds}
        neighborhoods={allNeighborhoods}
        driverLift={driverLift}
        summaryStats={summaryStats}
        mismatchCount={filteredMismatches.length}
        openFollowUpCount={openFollowUpCount}
        starredCount={starredReviewCount}
        onOpenTriage={() => setActiveTab('triage')}
        onCopyDigest={handleCopyDigest}
        onCopyMarkdown={handleCopyMarkdownSummary}
      />

      <ReplyTemplatesModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        templates={customReplyTemplates}
        onChangeTemplates={setCustomReplyTemplates}
      />

      <OverviewConfigModal
        isOpen={isOverviewConfigOpen}
        onClose={() => setIsOverviewConfigOpen(false)}
        sections={overviewSections}
        onChangeSections={setOverviewSections}
      />

      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <ListingScorecardModal
        scorecard={activeScorecard}
        onClose={() => setScorecardListingId(null)}
        thresholds={thresholds}
        topicDefinitions={topicDefinitions}
        onFilterReviews={handleFilterListingReviews}
        onCompareListing={handleCompareListing}
      />

      <ListingDetailDrawer
        listing={detailListing}
        reviews={datasetReviews}
        topicDefinitions={topicDefinitions}
        thresholds={thresholds}
        isPinned={detailListing ? pinnedListingIds.includes(detailListing.listingId) : false}
        onClose={() => setDetailListingId(null)}
        onTogglePin={handleTogglePinListing}
        onOpenScorecard={(id) => setScorecardListingId(id)}
        onCompareListing={handleCompareListing}
        onFilterToListing={handleFilterListingReviews}
      />

      <PinnedListingTray
        pinnedListings={pinnedListings}
        thresholds={thresholds}
        onUnpin={(id) => setPinnedListingIds((prev) => prev.filter((x) => x !== id))}
        onClearAll={() => setPinnedListingIds([])}
        onOpenDetail={(id) => setDetailListingId(id)}
        onComparePinned={handleComparePinned}
      />

      <CsvExportWizardModal
        isOpen={isExportWizardOpen}
        onClose={() => setIsExportWizardOpen(false)}
        reviews={filteredReviews}
        listingTitleMap={listingTitleMap}
        topicDefinitions={topicDefinitions}
        annotations={activeAnnotations}
        onExported={(rows, cols) => showToast(`Exported ${rows} rows × ${cols} columns to CSV`)}
      />

      <InsightTourModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        datasetLabel={datasetLabel}
        reviewCount={overview.total}
        meanCompound={overview.avgCompound}
        positiveShare={overview.positivePct}
        mismatchCount={filteredMismatches.length}
        openFollowUpCount={openFollowUpCount}
        momentumPoints={momentumPoints}
        changePoint={detectedChangePoint}
        onSelectTab={setActiveTab}
        onOpenBriefing={() => setIsBriefingOpen(true)}
      />

      <WorkspaceSettingsDrawer
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        thresholds={thresholds}
        onChangeThresholds={setThresholds}
        reviews={datasetReviews}
        listingTitleMap={listingTitleMap}
        themeMode={themeMode}
        onToggleTheme={handleToggleTheme}
        paletteMode={paletteMode}
        onChangePaletteMode={(mode) => {
          setPaletteMode(mode);
          showToast(
            mode === 'colorblind'
              ? 'Colorblind-safe Okabe-Ito chart palette enabled'
              : 'Default botanical palette enabled',
            { tone: 'info' }
          );
        }}
        density={density}
        onToggleDensity={() =>
          setDensity((prev) => (prev === 'comfortable' ? 'compact' : 'comfortable'))
        }
        coHostRoster={coHostRoster}
        onChangeCoHostRoster={setCoHostRoster}
        lexiconCount={Object.keys(customLexicon).length}
        topicCount={topicDefinitions.length}
        onOpenTopics={() => setIsTopicModalOpen(true)}
        onOpenLexicon={() => setIsLexiconOpen(true)}
        onOpenTemplates={() => setIsTemplatesOpen(true)}
        onOpenCustomizeOverview={() => setIsOverviewConfigOpen(true)}
        onOpenImporter={() => setIsImporterOpen(true)}
        onOpenBackup={() => setIsBackupOpen(true)}
      />

      <OwnerPacketModal
        isOpen={isOwnerPacketOpen}
        onClose={() => setIsOwnerPacketOpen(false)}
        listings={allListings}
        reviews={datasetReviews}
        topicDefinitions={topicDefinitions}
        thresholds={thresholds}
        riskListings={revenueRiskSummary.listings}
        sopItems={sopItems}
        listingTitleMap={listingTitleMap}
        datasetLabel={datasetLabel}
      />

      <CleanerDispatchModal
        isOpen={isDispatchOpen}
        onClose={() => setIsDispatchOpen(false)}
        listings={allListings}
        coHostRoster={coHostRoster}
        sopItems={sopItems}
        clusters={complaintClusters}
        amenityGaps={amenityGaps}
        urgencySignals={urgencySummary.signals}
      />

      <ReviewInspectorDrawer
        review={inspectedReview}
        listingTitle={
          inspectedReview
            ? listingTitleMap[inspectedReview.listingId] ?? inspectedReview.listingId
            : ''
        }
        neighborhood={
          inspectedReview
            ? listingMetaMap[inspectedReview.listingId]?.neighborhood ??
              inspectedReview.neighborhood
            : undefined
        }
        annotation={
          inspectedReview ? activeAnnotations[String(inspectedReview.id)] : undefined
        }
        thresholds={thresholds}
        topicDefinitions={topicDefinitions}
        coHostRoster={coHostRoster}
        onClose={() => setInspectedReview(null)}
        onUpdateAnnotation={handleUpdateAnnotation}
        onJumpToReviews={(listingId) => {
          setInspectedReview(null);
          handleFilterListingReviews(listingId);
        }}
        onOpenListingDetail={(listingId) => setDetailListingId(listingId)}
      />

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        followUpCount={openFollowUpCount}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;

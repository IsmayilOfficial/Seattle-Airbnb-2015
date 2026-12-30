import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ActiveFilters,
  ListingMeta,
  RawReviewRecord,
  ReviewRecord,
  SavedCustomDataset,
  SentimentCategory,
  SentimentThresholds,
  TabKey,
  TopicDefinition,
  TopicKey,
} from './types';
import {
  SEATTLE_AIRBNB_REVIEWS,
  SEATTLE_LISTING_META,
} from './data/airbnbSampleReviews';
import { BUNDLED_REVIEWS } from './data/processedReviews';
import {
  applyThresholds,
  computeHistogramBins,
  computeListingMetrics,
  computeMonthlyTrends,
  computeNeighborhoodMetrics,
  computeRatingMismatches,
  computeSentimentOverview,
  computeTopicInsights,
  DEFAULT_TOPIC_DEFINITIONS,
  enrichRawReviews,
} from './services/textAnalytics';
import {
  clearAllLocalData,
  loadAddedReviewsByDataset,
  loadCustomDatasets,
  loadCustomStopwords,
  loadThresholds,
  loadTopicDefinitions,
  saveAddedReviewsByDataset,
  saveCustomDatasets,
  saveCustomStopwords,
  saveThresholds,
  saveTopicDefinitions,
} from './services/storage';
import { DEFAULT_THRESHOLDS } from './services/vaderSentiment';
import { Header } from './components/Header';
import { WorkspaceBar } from './components/WorkspaceBar';
import { OverviewMetrics } from './components/OverviewMetrics';
import { ChartsRow } from './components/ChartsRow';
import { TrendChart } from './components/TrendChart';
import { ValueScatterChart } from './components/ValueScatterChart';
import { MismatchDetector } from './components/MismatchDetector';
import { TopicInsights } from './components/TopicInsights';
import { TopListings } from './components/TopListings';
import { ListingComparison } from './components/ListingComparison';
import { WordCloudVisualizer } from './components/WordCloudVisualizer';
import { ReviewExplorer } from './components/ReviewExplorer';
import { LiveSentimentDrawer } from './components/LiveSentimentDrawer';
import { DataImporterModal } from './components/DataImporterModal';
import { TopicManagerModal } from './components/TopicManagerModal';
import { PrintReportModal } from './components/PrintReportModal';

const EMPTY_FILTERS: ActiveFilters = {
  sentiment: 'all',
  listingId: '',
  neighborhood: '',
  topic: '',
  keyword: '',
  month: '',
  mismatchOnly: false,
  scoreRange: null,
  search: '',
};

function matchesKeyword(comment: string, keyword: string): boolean {
  const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return true;
  const regex = new RegExp(`\\b${escaped}\\b`, 'i');
  return regex.test(comment) || comment.toLowerCase().includes(keyword.trim().toLowerCase());
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [activeDatasetId, setActiveDatasetId] = useState<string>('seattle_airbnb');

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

  // Cross-filtering state
  const [filters, setFilters] = useState<ActiveFilters>(EMPTY_FILTERS);

  // Multi-item comparison state (supports 2 to 4 listings or neighborhoods)
  const [compareMode, setCompareMode] = useState<'listings' | 'neighborhoods'>('listings');
  const [compareSelectedIds, setCompareSelectedIds] = useState<string[]>([
    'SEA-PIKE-101',
    'SEA-CAP-204',
  ]);

  // Modals / Drawers
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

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

  // Listing metadata map (built-in Seattle metadata OR uploaded CSV metadata)
  const listingMetaMap = useMemo<Record<string, ListingMeta>>(() => {
    if (activeDatasetId === 'seattle_airbnb') return SEATTLE_LISTING_META;
    if (activeCustomDataset?.listingMeta) return activeCustomDataset.listingMeta;
    return {};
  }, [activeDatasetId, activeCustomDataset]);

  // Score base reviews once per dataset / addition change
  const scoredDatasetReviews = useMemo<ReviewRecord[]>(() => {
    const addedRaw = addedReviewsByDataset[activeDatasetId] ?? [];
    const enrichedAdded =
      addedRaw.length > 0 ? enrichRawReviews(addedRaw, thresholds, topicDefinitions) : [];

    if (activeDatasetId === 'seattle_airbnb') {
      return [
        ...applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions, true),
        ...enrichedAdded,
      ];
    }
    if (activeDatasetId === 'repo_comments') {
      return [
        ...applyThresholds(BUNDLED_REVIEWS, thresholds, topicDefinitions, true),
        ...enrichedAdded,
      ];
    }
    if (activeCustomDataset) {
      return [
        ...enrichRawReviews(activeCustomDataset.reviews, thresholds, topicDefinitions),
        ...enrichedAdded,
      ];
    }
    return applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds, topicDefinitions, true);
    // Re-applying thresholds & topic definitions happens below without re-running VADER tokenization
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDatasetId, activeCustomDataset, addedReviewsByDataset]);

  // Live classification under active VADER thresholds & editable topic definitions
  const datasetReviews = useMemo<ReviewRecord[]>(
    () => applyThresholds(scoredDatasetReviews, thresholds, topicDefinitions, true),
    [scoredDatasetReviews, thresholds, topicDefinitions]
  );

  // Listing metadata helpers
  const allListingIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of datasetReviews) {
      set.add(r.listingId);
    }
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

  // Full-dataset listing & neighborhood rollups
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

  // Full-dataset rating mismatch IDs for quick mismatch cross-filtering
  const allMismatches = useMemo(
    () => computeRatingMismatches(datasetReviews, thresholds),
    [datasetReviews, thresholds]
  );

  const mismatchIdSet = useMemo(
    () => new Set(allMismatches.map((m) => m.review.id)),
    [allMismatches]
  );

  // Apply interactive cross-filters across all dimensions
  const filteredReviews = useMemo<ReviewRecord[]>(() => {
    const q = filters.search.trim().toLowerCase();

    return datasetReviews.filter((r) => {
      if (filters.sentiment !== 'all' && r.sentiment !== filters.sentiment) {
        return false;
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
      if (filters.month && !(r.date ?? '').startsWith(filters.month)) {
        return false;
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
      if (q) {
        const title = (listingMetaMap[r.listingId]?.title ?? '').toLowerCase();
        const hood = (
          listingMetaMap[r.listingId]?.neighborhood ??
          r.neighborhood ??
          ''
        ).toLowerCase();
        const reviewer = (r.reviewerName ?? '').toLowerCase();
        const match =
          r.comment.toLowerCase().includes(q) ||
          r.listingId.toLowerCase().includes(q) ||
          title.includes(q) ||
          hood.includes(q) ||
          reviewer.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [datasetReviews, filters, listingMetaMap, mismatchIdSet]);

  // Derived analytics for active filtered scope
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

  // Trend chart uses datasetReviews filtered by everything EXCEPT month so users can click other months smoothly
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

  const filteredMismatches = useMemo(
    () => computeRatingMismatches(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const datasetLabel =
    activeDatasetId === 'seattle_airbnb'
      ? 'Seattle Airbnb sample'
      : activeDatasetId === 'repo_comments'
      ? 'Repo CSV comments'
      : activeCustomDataset?.name ?? 'Custom upload';

  const hasLocalData =
    customDatasets.length > 0 ||
    Object.values(addedReviewsByDataset).some((list) => list.length > 0) ||
    customStopwords.length > 0;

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

  const handleClearLocalData = useCallback(() => {
    clearAllLocalData();
    setCustomDatasets([]);
    setAddedReviewsByDataset({});
    setThresholds(DEFAULT_THRESHOLDS);
    setTopicDefinitions(DEFAULT_TOPIC_DEFINITIONS);
    setCustomStopwords([]);
    setActiveDatasetId('seattle_airbnb');
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleCompareListing = useCallback(
    (listingId: string) => {
      setCompareMode('listings');
      setCompareSelectedIds((prev) => {
        if (prev.includes(listingId)) return prev;
        if (prev.length < 4) return [...prev, listingId];
        return [...prev.slice(0, 3), listingId];
      });
      setActiveTab('compare');
    },
    []
  );

  const handleCompareNeighborhood = useCallback((neighborhood: string) => {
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
  }, [allNeighborhoods]);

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

  const handleSelectSentiment = useCallback(
    (sentiment: SentimentCategory | 'all') => handleUpdateFilters({ sentiment }),
    [handleUpdateFilters]
  );

  const handleSelectTopic = useCallback(
    (topic: TopicKey | '') => handleUpdateFilters({ topic }),
    [handleUpdateFilters]
  );

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#14231F] flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenImporter={() => setIsImporterOpen(true)}
      />

      <main
        className={`flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6 ${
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
          topicDefinitions={topicDefinitions}
          filters={filters}
          onUpdateFilters={handleUpdateFilters}
          onClearAllFilters={handleClearAllFilters}
          filteredCount={filteredReviews.length}
          totalCount={datasetReviews.length}
          listingTitleMap={listingTitleMap}
        />

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-1">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#14231F]">
                  {activeDatasetId === 'seattle_airbnb'
                    ? 'Seattle Airbnb sentiment'
                    : activeDatasetId === 'repo_comments'
                    ? 'Repository CSV comments'
                    : datasetLabel}
                </h1>
                <p className="text-sm text-[#475550] mt-1.5 max-w-[68ch]">
                  {activeDatasetId === 'seattle_airbnb'
                    ? 'Explore guest sentiment across 12 Seattle neighborhoods, inspect seasonal trends and price value, edit custom topics, and click any chart to cross-filter.'
                    : activeDatasetId === 'repo_comments'
                    ? 'Bundled comment sample from the repository CSV scored with VADER polarity. Switch back to Seattle Airbnb for trend, pricing, and rating mismatch insights.'
                    : 'Custom CSV dataset stored locally in your browser with full VADER polarity scoring and interactive cross-filtering.'}
                </p>
              </div>
            </div>

            <OverviewMetrics
              overview={overview}
              thresholds={thresholds}
              datasetLabel={datasetLabel}
            />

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
            />

            <TrendChart
              points={monthlyTrends}
              thresholds={thresholds}
              activeMonth={filters.month}
              onSelectMonth={(month) => handleUpdateFilters({ month })}
            />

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
                />
              </div>
            </div>

            <TopicInsights
              topics={topicInsights}
              thresholds={thresholds}
              activeTopic={filters.topic}
              onSelectTopic={handleSelectTopic}
              onEditTopics={() => setIsTopicModalOpen(true)}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <TopListings
                  listings={allListings}
                  neighborhoodsRollup={allNeighborhoods}
                  thresholds={thresholds}
                  activeListingId={filters.listingId}
                  activeNeighborhood={filters.neighborhood}
                  onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                  onSelectNeighborhood={(neighborhood) =>
                    handleUpdateFilters({ neighborhood })
                  }
                  onCompareListing={handleCompareListing}
                  onCompareNeighborhood={handleCompareNeighborhood}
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
          </div>
        )}

        {activeTab === 'listings' && (
          <TopListings
            listings={allListings}
            neighborhoodsRollup={allNeighborhoods}
            thresholds={thresholds}
            activeListingId={filters.listingId}
            activeNeighborhood={filters.neighborhood}
            onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
            onSelectNeighborhood={(neighborhood) => handleUpdateFilters({ neighborhood })}
            onCompareListing={handleCompareListing}
            onCompareNeighborhood={handleCompareNeighborhood}
          />
        )}

        {activeTab === 'compare' && (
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
            onUpdateFilters={handleUpdateFilters}
            onClearAllFilters={handleClearAllFilters}
            onEditLocalReview={handleEditLocalReview}
            onDeleteLocalReview={handleDeleteLocalReview}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6E3] bg-white mt-10 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64726D]">
          <span>Seattle Stays · VADER Sentiment Analytics</span>
          <span>Custom uploads, topics, stopwords &amp; edits stay in your browser · MIT License</span>
        </div>
      </footer>

      <LiveSentimentDrawer
        key={activeDatasetId}
        isOpen={isSandboxOpen}
        onClose={() => setIsSandboxOpen(false)}
        thresholds={thresholds}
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
        topics={topicInsights}
        listings={allListings}
        neighborhoods={allNeighborhoods}
        mismatches={filteredMismatches}
      />
    </div>
  );
}

export default App;

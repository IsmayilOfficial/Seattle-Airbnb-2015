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
  computeSentimentOverview,
  computeTopicInsights,
  enrichRawReviews,
} from './services/textAnalytics';
import {
  clearAllLocalData,
  loadAddedReviewsByDataset,
  loadCustomDatasets,
  loadThresholds,
  saveAddedReviewsByDataset,
  saveCustomDatasets,
  saveThresholds,
} from './services/storage';
import { DEFAULT_THRESHOLDS } from './services/vaderSentiment';
import { Header } from './components/Header';
import { WorkspaceBar } from './components/WorkspaceBar';
import { OverviewMetrics } from './components/OverviewMetrics';
import { ChartsRow } from './components/ChartsRow';
import { TopicInsights } from './components/TopicInsights';
import { TopListings } from './components/TopListings';
import { ListingComparison } from './components/ListingComparison';
import { WordCloudVisualizer } from './components/WordCloudVisualizer';
import { ReviewExplorer } from './components/ReviewExplorer';
import { LiveSentimentDrawer } from './components/LiveSentimentDrawer';
import { DataImporterModal } from './components/DataImporterModal';

const EMPTY_FILTERS: ActiveFilters = {
  sentiment: 'all',
  listingId: '',
  neighborhood: '',
  topic: '',
  keyword: '',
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
  const [customDatasets, setCustomDatasets] = useState<SavedCustomDataset[]>(() =>
    loadCustomDatasets()
  );
  const [addedReviewsByDataset, setAddedReviewsByDataset] = useState<
    Record<string, RawReviewRecord[]>
  >(() => loadAddedReviewsByDataset());

  // Cross-filtering state
  const [filters, setFilters] = useState<ActiveFilters>(EMPTY_FILTERS);

  // Listing comparison selection
  const [compareLeftId, setCompareLeftId] = useState<string>('SEA-PIKE-101');
  const [compareRightId, setCompareRightId] = useState<string>('SEA-CAP-204');

  // Modals / Drawers
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const [isImporterOpen, setIsImporterOpen] = useState(false);

  // Persist updates to localStorage
  useEffect(() => {
    saveThresholds(thresholds);
  }, [thresholds]);

  useEffect(() => {
    saveCustomDatasets(customDatasets);
  }, [customDatasets]);

  useEffect(() => {
    saveAddedReviewsByDataset(addedReviewsByDataset);
  }, [addedReviewsByDataset]);

  // If the currently selected custom dataset was deleted, fall back to Seattle Airbnb
  const activeCustomDataset = useMemo(
    () => customDatasets.find((d) => d.id === activeDatasetId) ?? null,
    [customDatasets, activeDatasetId]
  );

  // Count totals per dataset (including locally added reviews)
  const seattleCount =
    SEATTLE_AIRBNB_REVIEWS.length + (addedReviewsByDataset['seattle_airbnb']?.length ?? 0);
  const repoCount =
    BUNDLED_REVIEWS.length + (addedReviewsByDataset['repo_comments']?.length ?? 0);

  // Listing metadata map (populated for the built-in Seattle Airbnb dataset)
  const listingMetaMap = useMemo<Record<string, ListingMeta>>(
    () => (activeDatasetId === 'seattle_airbnb' ? SEATTLE_LISTING_META : {}),
    [activeDatasetId]
  );

  // Base reviews enriched with VADER scores and topic tags (re-scored only when dataset/additions change)
  const scoredDatasetReviews = useMemo<ReviewRecord[]>(() => {
    const addedRaw = addedReviewsByDataset[activeDatasetId] ?? [];
    const enrichedAdded = addedRaw.length > 0 ? enrichRawReviews(addedRaw, thresholds) : [];

    if (activeDatasetId === 'seattle_airbnb') {
      return [...applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds), ...enrichedAdded];
    }
    if (activeDatasetId === 'repo_comments') {
      return [...applyThresholds(BUNDLED_REVIEWS, thresholds), ...enrichedAdded];
    }
    if (activeCustomDataset) {
      return [...enrichRawReviews(activeCustomDataset.reviews, thresholds), ...enrichedAdded];
    }
    return applyThresholds(SEATTLE_AIRBNB_REVIEWS, thresholds);
    // Note: thresholds are applied below via applyThresholds so we keep VADER scoring fast
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDatasetId, activeCustomDataset, addedReviewsByDataset]);

  // Live classification under active VADER thresholds
  const datasetReviews = useMemo<ReviewRecord[]>(
    () => applyThresholds(scoredDatasetReviews, thresholds),
    [scoredDatasetReviews, thresholds]
  );

  // Metadata helpers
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

  // Full-dataset listing metrics for leaderboards, compare selectors, and bar chart
  const allListings = useMemo(
    () => computeListingMetrics(datasetReviews, listingMetaMap, thresholds),
    [datasetReviews, listingMetaMap, thresholds]
  );

  // Ensure compareLeftId / compareRightId point to valid listings in the active dataset
  useEffect(() => {
    if (allListings.length === 0) return;
    const ids = new Set(allListings.map((l) => l.listingId));
    const nextLeft = ids.has(compareLeftId) ? compareLeftId : allListings[0].listingId;
    const nextRight =
      ids.has(compareRightId) && compareRightId !== nextLeft
        ? compareRightId
        : allListings.find((l) => l.listingId !== nextLeft)?.listingId ?? nextLeft;

    if (nextLeft !== compareLeftId) setCompareLeftId(nextLeft);
    if (nextRight !== compareRightId) setCompareRightId(nextRight);
  }, [allListings, compareLeftId, compareRightId]);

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
        const hood = listingMetaMap[r.listingId]?.neighborhood ?? '';
        if (hood !== filters.neighborhood) return false;
      }
      if (filters.topic && !r.topics.includes(filters.topic)) {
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
        const hood = (listingMetaMap[r.listingId]?.neighborhood ?? '').toLowerCase();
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
  }, [datasetReviews, filters, listingMetaMap]);

  // Derived analytics for active filtered scope
  const overview = useMemo(
    () => computeSentimentOverview(filteredReviews, listingMetaMap, thresholds),
    [filteredReviews, listingMetaMap, thresholds]
  );

  const histogramBins = useMemo(
    () => computeHistogramBins(filteredReviews, thresholds),
    [filteredReviews, thresholds]
  );

  const topicInsights = useMemo(
    () => computeTopicInsights(filteredReviews, thresholds),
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
    Object.values(addedReviewsByDataset).some((list) => list.length > 0);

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

  const handleImportReviews = useCallback((rows: RawReviewRecord[], name: string) => {
    const id = `custom-${Date.now()}`;
    const newDataset: SavedCustomDataset = {
      id,
      name,
      createdAt: new Date().toISOString(),
      reviews: rows,
    };
    setCustomDatasets((prev) => [...prev, newDataset]);
    setActiveDatasetId(id);
    setFilters(EMPTY_FILTERS);
    setActiveTab('overview');
  }, []);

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
      };
      setAddedReviewsByDataset((prev) => ({
        ...prev,
        [activeDatasetId]: [newRecord, ...(prev[activeDatasetId] ?? [])],
      }));
    },
    [activeDatasetId]
  );

  const handleClearLocalData = useCallback(() => {
    clearAllLocalData();
    setCustomDatasets([]);
    setAddedReviewsByDataset({});
    setThresholds(DEFAULT_THRESHOLDS);
    setActiveDatasetId('seattle_airbnb');
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleCompareListing = useCallback(
    (listingId: string) => {
      if (listingId === compareLeftId) {
        setActiveTab('compare');
        return;
      }
      setCompareRightId(listingId);
      setActiveTab('compare');
    },
    [compareLeftId]
  );

  const handleFilterListingReviews = useCallback((listingId: string) => {
    setFilters({ ...EMPTY_FILTERS, listingId });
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

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <WorkspaceBar
          activeDatasetId={activeDatasetId}
          onSelectDataset={handleSelectDataset}
          seattleCount={seattleCount}
          repoCount={repoCount}
          customDatasets={customDatasets}
          onDeleteCustomDataset={handleDeleteCustomDataset}
          thresholds={thresholds}
          onChangeThresholds={setThresholds}
          onOpenSandbox={() => setIsSandboxOpen(true)}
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
                    ? 'Explore guest sentiment across 12 Seattle neighborhoods, adjust VADER cutoffs live, and click any chart, topic, or keyword to cross-filter reviews.'
                    : activeDatasetId === 'repo_comments'
                    ? 'Bundled comment sample from the repository CSV scored with VADER polarity. Switch back to Seattle Airbnb for hospitality topic and rating analysis.'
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

            <TopicInsights
              topics={topicInsights}
              thresholds={thresholds}
              activeTopic={filters.topic}
              onSelectTopic={handleSelectTopic}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7">
                <TopListings
                  listings={allListings}
                  thresholds={thresholds}
                  activeListingId={filters.listingId}
                  activeNeighborhood={filters.neighborhood}
                  onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
                  onSelectNeighborhood={(neighborhood) =>
                    handleUpdateFilters({ neighborhood })
                  }
                  onCompareListing={handleCompareListing}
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
            thresholds={thresholds}
            activeListingId={filters.listingId}
            activeNeighborhood={filters.neighborhood}
            onSelectListing={(listingId) => handleUpdateFilters({ listingId })}
            onSelectNeighborhood={(neighborhood) => handleUpdateFilters({ neighborhood })}
            onCompareListing={handleCompareListing}
          />
        )}

        {activeTab === 'compare' && (
          <ListingComparison
            listings={allListings}
            leftId={compareLeftId}
            rightId={compareRightId}
            onChangeLeft={setCompareLeftId}
            onChangeRight={setCompareRightId}
            thresholds={thresholds}
            onFilterListingReviews={handleFilterListingReviews}
          />
        )}

        {activeTab === 'keywords' && (
          <WordCloudVisualizer
            reviews={filteredReviews}
            thresholds={thresholds}
            activeKeyword={filters.keyword}
            onSelectKeyword={(keyword) => handleUpdateFilters({ keyword })}
          />
        )}

        {activeTab === 'reviews' && (
          <ReviewExplorer
            reviews={filteredReviews}
            allListingIds={allListingIds}
            listingTitleMap={listingTitleMap}
            filters={filters}
            thresholds={thresholds}
            onUpdateFilters={handleUpdateFilters}
            onClearAllFilters={handleClearAllFilters}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E6E3] bg-white mt-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64726D]">
          <span>Seattle Stays · VADER Sentiment Analytics</span>
          <span>Custom uploads &amp; added reviews stay in your browser · MIT License</span>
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
    </div>
  );
}

export default App;

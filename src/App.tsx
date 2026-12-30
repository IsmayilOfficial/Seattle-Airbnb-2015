import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { OverviewMetrics } from './components/OverviewMetrics';
import { KeyQuestionsCard } from './components/KeyQuestionsCard';
import { SentimentDistribution } from './components/SentimentDistribution';
import { TopListings } from './components/TopListings';
import { WordCloudVisualizer } from './components/WordCloudVisualizer';
import { ReviewExplorer } from './components/ReviewExplorer';
import { LiveSentimentTester } from './components/LiveSentimentTester';
import { DataImporterModal } from './components/DataImporterModal';
import { ReviewRecord, DatasetType, SentimentCategory } from './types';
import { computeSentimentOverview, computeWordFrequencies } from './services/textAnalytics';
import { analyzeSentiment } from './services/vaderSentiment';

// Bundled preprocessed reviews from commedy_comment.csv
import { BUNDLED_REVIEWS } from './data/processedReviews';
// Curated Seattle Airbnb sample reviews
import { SEATTLE_AIRBNB_REVIEWS } from './data/airbnbSampleReviews';

export function App() {
  const [currentDataset, setCurrentDataset] = useState<DatasetType>('bundled');
  const [customReviews, setCustomReviews] = useState<ReviewRecord[]>([]);
  const [customDatasetName, setCustomDatasetName] = useState<string>('Custom Dataset');

  const [activeTab, setActiveTab] = useState<'overview' | 'wordcloud' | 'listings' | 'explorer' | 'tester'>('overview');
  const [selectedCategory, setSelectedCategory] = useState<SentimentCategory | 'all'>('all');
  const [selectedListing, setSelectedListing] = useState<string>('');
  const [selectedWord, setSelectedWord] = useState<string>('');

  const [isImporterOpen, setIsImporterOpen] = useState(false);

  // Active reviews based on selected dataset
  const activeReviews: ReviewRecord[] = useMemo(() => {
    if (currentDataset === 'seattle_airbnb') {
      return SEATTLE_AIRBNB_REVIEWS;
    }
    if (currentDataset === 'custom') {
      return customReviews.length > 0 ? customReviews : BUNDLED_REVIEWS;
    }
    return BUNDLED_REVIEWS;
  }, [currentDataset, customReviews]);

  // Overall metrics
  const overview = useMemo(() => {
    return computeSentimentOverview(activeReviews);
  }, [activeReviews]);

  // Top words
  const topWords = useMemo(() => {
    return computeWordFrequencies(activeReviews, { maxWords: 100 });
  }, [activeReviews]);

  // Total word counts
  const { totalWordsCount, uniqueWordsCount } = useMemo(() => {
    let totalWords = 0;
    const unique = new Set<string>();
    for (const r of activeReviews) {
      const tokens = r.comment.toLowerCase().split(/\s+/).filter(Boolean);
      totalWords += tokens.length;
      for (const t of tokens) unique.add(t);
    }
    return { totalWordsCount: totalWords, uniqueWordsCount: unique.size };
  }, [activeReviews]);

  const datasetDisplayName = useMemo(() => {
    if (currentDataset === 'seattle_airbnb') return 'Seattle Airbnb Stays (Curated)';
    if (currentDataset === 'custom') return customDatasetName;
    return 'Repository Dataset (commedy_comment.csv)';
  }, [currentDataset, customDatasetName]);

  // Handle adding custom review in live tester
  const handleAddReview = (comment: string, listingId: string) => {
    const analysis = analyzeSentiment(comment);
    const newRecord: ReviewRecord = {
      id: `user-${Date.now()}`,
      listingId: listingId || 'USER-ADDED',
      comment,
      positive: analysis.pos,
      neutral: analysis.neu,
      negative: analysis.neg,
      compound: analysis.compound,
      sentiment: analysis.sentiment,
    };

    if (currentDataset === 'custom') {
      setCustomReviews((prev) => [newRecord, ...prev]);
    } else {
      setCustomReviews([newRecord, ...activeReviews]);
      setCurrentDataset('custom');
      setCustomDatasetName('Modified Dataset');
    }
  };

  const handleImportNewReviews = (newReviews: ReviewRecord[], name: string) => {
    setCustomReviews(newReviews);
    setCustomDatasetName(name);
    setCurrentDataset('custom');
    setActiveTab('overview');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Sticky Header */}
      <Header
        currentDataset={currentDataset}
        onSelectDataset={(d) => {
          setCurrentDataset(d);
          setSelectedListing('');
          setSelectedWord('');
        }}
        overview={overview}
        onOpenImporter={() => setIsImporterOpen(true)}
        onOpenTester={() => setActiveTab('tester')}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Analytics Cards (Always accessible) */}
        <OverviewMetrics
          overview={overview}
          totalWordsCount={totalWordsCount}
          uniqueWordsCount={uniqueWordsCount}
          datasetName={datasetDisplayName}
        />

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* The 3 Core Research Questions Card from Notebook */}
            <KeyQuestionsCard
              overview={overview}
              topWords={topWords}
              onViewListings={() => setActiveTab('listings')}
              onViewWordCloud={() => setActiveTab('wordcloud')}
              onViewExplorer={() => setActiveTab('explorer')}
            />

            {/* Sentiment Donut & Dimensional Distribution */}
            <SentimentDistribution
              overview={overview}
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => {
                setSelectedCategory(cat);
                setActiveTab('explorer');
              }}
            />

            {/* Side-by-side previews */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Top 5 Listings preview */}
              <TopListings
                listings={overview.topListings.slice(0, 5)}
                onSelectListing={(lid) => {
                  setSelectedListing(lid);
                  setActiveTab('explorer');
                }}
                activeListingFilter={selectedListing}
              />

              {/* WordCloud preview */}
              <WordCloudVisualizer
                reviews={activeReviews}
                onSelectWord={(word) => {
                  setSelectedWord(word);
                  setActiveTab('explorer');
                }}
                activeWordFilter={selectedWord}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Top Listings */}
        {activeTab === 'listings' && (
          <div className="space-y-6">
            <TopListings
              listings={overview.topListings}
              onSelectListing={(lid) => {
                setSelectedListing(lid);
                setActiveTab('explorer');
              }}
              activeListingFilter={selectedListing}
            />
          </div>
        )}

        {/* Tab 3: WordCloud & Popular Words */}
        {activeTab === 'wordcloud' && (
          <div className="space-y-6">
            <WordCloudVisualizer
              reviews={activeReviews}
              onSelectWord={(word) => {
                setSelectedWord(word);
                setActiveTab('explorer');
              }}
              activeWordFilter={selectedWord}
            />
          </div>
        )}

        {/* Tab 4: Review Explorer Data Table */}
        {activeTab === 'explorer' && (
          <div className="space-y-6">
            <ReviewExplorer
              reviews={activeReviews}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              selectedListing={selectedListing}
              onSelectListing={setSelectedListing}
              selectedWord={selectedWord}
              onSelectWord={setSelectedWord}
            />
          </div>
        )}

        {/* Tab 5: Live Polarity Sandbox */}
        {activeTab === 'tester' && (
          <div className="space-y-6">
            <LiveSentimentTester onAddReview={handleAddReview} />
          </div>
        )}
      </main>

      {/* CSV Importer Modal */}
      <DataImporterModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImportReviews={handleImportNewReviews}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            Seattle Airbnb &amp; Reviews Sentiment Analyzer &middot; Migrated from Python/Jupyter Notebook to Web
          </p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Udacity Data Science Nanodegree Project 1</span>
            <span>&middot;</span>
            <span className="font-mono">MIT License</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
export default App;

import React from 'react';
import { Sparkles, Database, Upload, PlayCircle, BarChart3, HelpCircle } from 'lucide-react';
import { DatasetType, SentimentOverview } from '../types';

interface HeaderProps {
  currentDataset: DatasetType;
  onSelectDataset: (type: DatasetType) => void;
  overview: SentimentOverview;
  onOpenImporter: () => void;
  onOpenTester: () => void;
  activeTab: 'overview' | 'wordcloud' | 'listings' | 'explorer' | 'tester';
  setActiveTab: (tab: 'overview' | 'wordcloud' | 'listings' | 'explorer' | 'tester') => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentDataset,
  onSelectDataset,
  overview,
  onOpenImporter,
  onOpenTester,
  activeTab,
  setActiveTab,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 gap-4">
          {/* Logo & Project Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-teal-500 p-0.5 shadow-lg shadow-rose-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-rose-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-100 tracking-tight">
                  Seattle Airbnb &amp; Reviews Sentiment
                </h1>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  NLTK VADER NLP
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Text analytics, sentiment polarity scoring &amp; word frequency cloud
              </p>
            </div>
          </div>

          {/* Quick Metrics & Dataset Selector */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Dataset Selector */}
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1 text-xs">
              <span className="px-2 text-slate-400 flex items-center gap-1 font-medium">
                <Database className="w-3.5 h-3.5 text-slate-400" />
                Data:
              </span>
              <button
                type="button"
                onClick={() => onSelectDataset('bundled')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  currentDataset === 'bundled'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Original 518 comments from commedy_comment.csv"
              >
                Repo Dataset (517)
              </button>
              <button
                type="button"
                onClick={() => onSelectDataset('seattle_airbnb')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  currentDataset === 'seattle_airbnb'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title="Curated Seattle Airbnb reviews (Pike Place, Capitol Hill, Queen Anne, etc.)"
              >
                Seattle Airbnb (30)
              </button>
            </div>

            {/* Import Button */}
            <button
              type="button"
              onClick={onOpenImporter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            >
              <Upload className="w-3.5 h-3.5 text-teal-400" />
              Upload CSV
            </button>

            {/* Test Sentiment Sandbox Button */}
            <button
              type="button"
              onClick={onOpenTester}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white shadow-sm transition"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              Live Tester
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-t border-slate-800/80 -mb-px space-x-1 sm:space-x-6 overflow-x-auto text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-2 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-rose-500 text-rose-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Key Research Questions &amp; Stats
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`py-3 px-2 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'listings'
                ? 'border-rose-500 text-rose-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <span>Top Listings Leaderboard</span>
            <span className="text-xs px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
              {overview.topListings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('wordcloud')}
            className={`py-3 px-2 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'wordcloud'
                ? 'border-rose-500 text-rose-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            WordCloud &amp; Popular Words
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('explorer')}
            className={`py-3 px-2 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'explorer'
                ? 'border-rose-500 text-rose-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <span>Review Explorer Data Table</span>
            <span className="text-xs px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300">
              {overview.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tester')}
            className={`py-3 px-2 border-b-2 transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'tester'
                ? 'border-rose-500 text-rose-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <PlayCircle className="w-4 h-4 text-emerald-400" />
            Live Polarity Sandbox
          </button>
        </div>
      </div>
    </header>
  );
};

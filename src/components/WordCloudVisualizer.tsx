import React, { useState, useMemo } from 'react';
import { Cloud, Search, Filter, Hash, Eye, Sparkles, SlidersHorizontal, Check } from 'lucide-react';
import { WordFrequency, ReviewRecord } from '../types';
import { computeWordFrequencies, DEFAULT_STOPWORDS } from '../services/textAnalytics';

interface WordCloudVisualizerProps {
  reviews: ReviewRecord[];
  onSelectWord: (word: string) => void;
  activeWordFilter?: string;
}

export const WordCloudVisualizer: React.FC<WordCloudVisualizerProps> = ({
  reviews,
  onSelectWord,
  activeWordFilter,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'neutral' | 'negative'>('all');
  const [minWordLength, setMinWordLength] = useState<number>(3);
  const [maxWords, setMaxWords] = useState<number>(100);
  const [useStopwords, setUseStopwords] = useState<boolean>(true);

  // Compute frequencies
  const words = useMemo(() => {
    return computeWordFrequencies(reviews, {
      stopwords: useStopwords ? DEFAULT_STOPWORDS : new Set(),
      minWordLength,
      maxWords,
      filterSentiment: sentimentFilter,
    });
  }, [reviews, useStopwords, minWordLength, maxWords, sentimentFilter]);

  // Filtered by search
  const filteredWords = useMemo(() => {
    if (!searchTerm.trim()) return words;
    const q = searchTerm.toLowerCase();
    return words.filter((w) => w.text.includes(q));
  }, [words, searchTerm]);

  // Max count for scaling word sizes
  const maxCount = useMemo(() => {
    return Math.max(...words.map((w) => w.count), 1);
  }, [words]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 mb-6 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Cloud className="w-5 h-5 text-teal-400" />
            Most Popular Words &amp; Interactive WordCloud
          </h2>
          <p className="text-xs text-slate-400">
            Replicating WordCloud NLP text analytics from Notebook Cell 21. Word font size reflects review occurrence frequency.
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Search box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search words..."
              className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-teal-500/50"
            />
          </div>

          {/* Sentiment Filter */}
          <div className="flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setSentimentFilter('all')}
              className={`px-2 py-1 rounded text-xs font-medium transition ${
                sentimentFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter('positive')}
              className={`px-2 py-1 rounded text-xs font-medium transition ${
                sentimentFilter === 'positive'
                  ? 'bg-emerald-500/20 text-emerald-400 font-semibold'
                  : 'text-slate-400 hover:text-emerald-400'
              }`}
            >
              Pos
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter('negative')}
              className={`px-2 py-1 rounded text-xs font-medium transition ${
                sentimentFilter === 'negative'
                  ? 'bg-rose-500/20 text-rose-400 font-semibold'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              Neg
            </button>
          </div>

          {/* Stopwords Toggle */}
          <button
            type="button"
            onClick={() => setUseStopwords(!useStopwords)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition ${
              useStopwords
                ? 'bg-teal-500/10 text-teal-400 border-teal-500/30'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
            }`}
            title="Filter out common English words (the, is, and, etc.)"
          >
            <Filter className="w-3.5 h-3.5" />
            {useStopwords ? 'Stopwords Filtered' : 'All Words'}
          </button>
        </div>
      </div>

      {activeWordFilter && (
        <div className="mb-4 p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-between text-xs text-teal-300">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-400" />
            <span>
              Active Word Filter: <strong className="font-mono text-white">"{activeWordFilter}"</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSelectWord('')}
            className="hover:underline font-semibold"
          >
            Clear Filter
          </button>
        </div>
      )}

      {/* Main Visual WordCloud Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* WordCloud Canvas Area */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800/80 rounded-xl p-6 min-h-[360px] flex flex-wrap items-center justify-center content-center gap-x-4 gap-y-3 relative overflow-hidden">
          {filteredWords.length === 0 ? (
            <div className="text-center text-slate-500 py-12">
              <Cloud className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No words match the selected filters</p>
            </div>
          ) : (
            filteredWords.map((item) => {
              // Scale font size smoothly between 12px (text-xs) and 36px (text-4xl)
              const ratio = item.count / maxCount;
              const fontSize = Math.max(12, Math.min(36, Math.round(13 + ratio * 24)));
              const isSelected = activeWordFilter === item.text;

              let colorClass = 'text-slate-300 hover:text-white';
              if (item.sentiment === 'positive') {
                colorClass = 'text-emerald-400 hover:text-emerald-300';
              } else if (item.sentiment === 'negative') {
                colorClass = 'text-rose-400 hover:text-rose-300';
              }

              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => onSelectWord(isSelected ? '' : item.text)}
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.2 }}
                  className={`font-semibold cursor-pointer transition-all duration-150 transform hover:scale-110 select-none px-1.5 py-0.5 rounded ${colorClass} ${
                    isSelected ? 'ring-2 ring-teal-400 bg-teal-500/20' : ''
                  }`}
                  title={`"${item.text}": mentioned ${item.count} times. Sentiment: ${item.sentiment} (${item.sentimentScore.toFixed(2)})`}
                >
                  {item.text}
                  <span className="text-[10px] opacity-40 ml-0.5 font-mono align-top">
                    {item.count}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Top Frequency Sidebar */}
        <div className="lg:col-span-4 bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-teal-400" />
              Top Mentioned Terms
            </span>
            <span className="text-[11px] text-slate-400">
              Showing {Math.min(filteredWords.length, 12)} of {filteredWords.length}
            </span>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[300px] pr-1">
            {filteredWords.slice(0, 15).map((item, idx) => {
              const widthPct = Math.round((item.count / maxCount) * 100);
              const isSelected = activeWordFilter === item.text;

              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => onSelectWord(isSelected ? '' : item.text)}
                  className={`w-full text-left p-2 rounded-lg transition-colors group ${
                    isSelected
                      ? 'bg-teal-500/20 border border-teal-500/40'
                      : 'bg-slate-900/60 border border-slate-800 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-2">
                      <span className="w-4 text-[10px] text-slate-500 font-mono">
                        #{idx + 1}
                      </span>
                      <strong className="text-slate-200 group-hover:text-teal-300 font-medium">
                        {item.text}
                      </strong>
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {item.count} times
                    </span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      style={{ width: `${widthPct}%` }}
                      className={`h-full rounded-full ${
                        item.sentiment === 'positive'
                          ? 'bg-emerald-500'
                          : item.sentiment === 'negative'
                          ? 'bg-rose-500'
                          : 'bg-teal-500'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Pos
              <span className="w-2 h-2 rounded-full bg-amber-400 ml-1" /> Neu
              <span className="w-2 h-2 rounded-full bg-rose-400 ml-1" /> Neg
            </span>
            <span>Click any term to inspect reviews</span>
          </div>
        </div>
      </div>
    </div>
  );
};

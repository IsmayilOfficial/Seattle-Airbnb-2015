import React, { useMemo, useState } from 'react';
import { Search, Ban, X, RotateCcw } from 'lucide-react';
import { ReviewRecord, SentimentCategory, SentimentThresholds } from '../types';
import {
  computeBigramFrequencies,
  computeWordFrequencies,
  DEFAULT_STOPWORDS,
} from '../services/textAnalytics';

interface WordCloudVisualizerProps {
  reviews: ReviewRecord[];
  thresholds: SentimentThresholds;
  activeKeyword: string;
  onSelectKeyword: (word: string) => void;
  customStopwords: string[];
  onAddStopword: (word: string) => void;
  onRemoveStopword: (word: string) => void;
  onResetStopwords: () => void;
  compact?: boolean;
  onViewAll?: () => void;
}

export const WordCloudVisualizer: React.FC<WordCloudVisualizerProps> = ({
  reviews,
  thresholds,
  activeKeyword,
  onSelectKeyword,
  customStopwords,
  onAddStopword,
  onRemoveStopword,
  onResetStopwords,
  compact = false,
  onViewAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [mode, setMode] = useState<'words' | 'phrases'>('words');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | SentimentCategory>('all');
  const [useStopwords, setUseStopwords] = useState(true);
  const [stopwordInput, setStopwordInput] = useState('');
  const [showStopwordManager, setShowStopwordManager] = useState(false);

  const combinedStopwords = useMemo(() => {
    const next = useStopwords ? new Set(DEFAULT_STOPWORDS) : new Set<string>();
    for (const w of customStopwords) {
      next.add(w.trim().toLowerCase());
    }
    return next;
  }, [useStopwords, customStopwords]);

  const items = useMemo(() => {
    if (mode === 'phrases') {
      return computeBigramFrequencies(reviews, {
        stopwords: combinedStopwords,
        maxPhrases: compact ? 24 : 60,
        filterSentiment: sentimentFilter,
        thresholds,
      });
    }
    return computeWordFrequencies(reviews, {
      stopwords: combinedStopwords,
      minWordLength: 3,
      maxWords: compact ? 36 : 85,
      filterSentiment: sentimentFilter,
      thresholds,
    });
  }, [mode, reviews, combinedStopwords, compact, sentimentFilter, thresholds]);

  const filteredItems = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const q = searchTerm.toLowerCase();
    return items.filter((w) => w.text.includes(q));
  }, [items, searchTerm]);

  const maxCount = Math.max(...items.map((w) => w.count), 1);

  const handleStopwordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = stopwordInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2);
    for (const p of parts) {
      onAddStopword(p);
    }
    setStopwordInput('');
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E2E6E3]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            {compact ? 'Frequent keywords' : 'Keywords & phrases'}
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            {mode === 'phrases'
              ? 'Recurring two-word phrases such as “street noise” or “pike place”. Click any phrase to filter.'
              : 'Size indicates mention count; color reflects sentiment context. Click any term to filter reviews.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Words / Phrases toggle */}
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9]">
            <button
              type="button"
              onClick={() => setMode('words')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                mode === 'words'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              Words
            </button>
            <button
              type="button"
              onClick={() => setMode('phrases')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                mode === 'phrases'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              2-word phrases
            </button>
          </div>

          {!compact && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64726D]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={mode === 'phrases' ? 'Find phrase…' : 'Find keyword…'}
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] placeholder-[#64726D] w-36 focus:border-[#1E5B4C]"
                />
              </div>

              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9]">
                {(['all', 'positive', 'neutral', 'negative'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSentimentFilter(key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                      sentimentFilter === key
                        ? 'bg-white text-[#14231F] shadow-sm'
                        : 'text-[#475550] hover:text-[#14231F]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setUseStopwords((v) => !v)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  useStopwords
                    ? 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]'
                    : 'bg-white border-[#E2E6E3] text-[#475550]'
                }`}
              >
                {useStopwords ? 'Common hidden' : 'All words'}
              </button>

              <button
                type="button"
                onClick={() => setShowStopwordManager((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showStopwordManager
                    ? 'bg-[#14231F] border-[#14231F] text-white'
                    : 'bg-white border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C]'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                Stopwords{customStopwords.length > 0 ? ` (${customStopwords.length})` : ''}
              </button>
            </>
          )}

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open view
            </button>
          )}
        </div>
      </div>

      {/* Inline custom stopwords manager (full view only) */}
      {!compact && showStopwordManager && (
        <div className="mt-4 p-4 rounded-lg bg-[#FAFBFA] border border-[#E2E6E3] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#14231F]">Custom ignored words</h3>
              <p className="text-[11px] text-[#64726D]">
                Hide filler words (such as “seattle”, “airbnb”, or “stay”) from both word and phrase extraction. Saved locally.
              </p>
            </div>
            {customStopwords.length > 0 && (
              <button
                type="button"
                onClick={onResetStopwords}
                className="inline-flex items-center gap-1 text-xs text-[#64726D] hover:text-[#14231F] cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Clear custom
              </button>
            )}
          </div>

          <form onSubmit={handleStopwordSubmit} className="flex gap-2">
            <input
              type="text"
              value={stopwordInput}
              onChange={(e) => setStopwordInput(e.target.value)}
              placeholder="Add word(s) to hide, comma-separated…"
              className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
            />
            <button
              type="submit"
              disabled={!stopwordInput.trim()}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#1E5B4C] text-white hover:bg-[#16463A] disabled:opacity-40 cursor-pointer"
            >
              Hide word
            </button>
          </form>

          {customStopwords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customStopwords.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-md bg-white border border-[#E2E6E3] text-xs font-mono text-[#14231F]"
                >
                  {word}
                  <button
                    type="button"
                    onClick={() => onRemoveStopword(word)}
                    aria-label={`Restore ${word}`}
                    className="p-0.5 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={compact ? 'pt-5' : 'pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8'}>
        {/* Cloud canvas */}
        <div
          className={`${
            compact ? '' : 'lg:col-span-8'
          } flex flex-wrap items-baseline justify-center content-center gap-x-4 gap-y-2.5 min-h-[240px] py-4`}
        >
          {filteredItems.length === 0 ? (
            <p className="text-sm text-[#64726D] py-10">
              {mode === 'phrases'
                ? 'No repeating two-word phrases match the current filter.'
                : 'No keywords match the current filter.'}
            </p>
          ) : (
            filteredItems.map((item) => {
              const ratio = item.count / maxCount;
              const fontSize =
                mode === 'phrases'
                  ? Math.round((compact ? 12 : 13) + ratio * (compact ? 12 : 17))
                  : Math.round(13 + ratio * (compact ? 18 : 25));
              const isSelected = activeKeyword === item.text;

              const colorClass =
                item.sentiment === 'positive'
                  ? 'text-[#15803D]'
                  : item.sentiment === 'negative'
                  ? 'text-[#BE123C]'
                  : 'text-[#334640]';

              return (
                <button
                  key={item.text}
                  type="button"
                  onClick={() => onSelectKeyword(isSelected ? '' : item.text)}
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.15 }}
                  title={`${item.text} — ${item.count} mentions · avg review score ${item.avgReviewCompound}`}
                  className={`font-display font-medium px-1.5 py-0.5 rounded transition-transform duration-150 hover:scale-105 cursor-pointer ${colorClass} ${
                    isSelected ? 'bg-[#EBF3F0] ring-1 ring-[#1E5B4C]' : 'hover:bg-[#F6F7F5]'
                  }`}
                >
                  {item.text}
                  <span className="font-sans text-[10px] font-mono text-[#64726D] ml-0.5 align-top">
                    {item.count}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Full-view ranking sidebar */}
        {!compact && (
          <div className="lg:col-span-4 lg:border-l lg:border-[#E2E6E3] lg:pl-6">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#E2E6E3]">
              <h3 className="text-sm font-semibold text-[#14231F]">
                {mode === 'phrases' ? 'Top phrases' : 'Top terms'}
              </h3>
              <span className="text-xs font-mono text-[#64726D]">
                {Math.min(filteredItems.length, 15)} of {filteredItems.length}
              </span>
            </div>

            <div className="divide-y divide-[#ECEFED] max-h-[380px] overflow-y-auto">
              {filteredItems.slice(0, 15).map((item, idx) => {
                const widthPct = Math.round((item.count / maxCount) * 100);
                const isSelected = activeKeyword === item.text;
                const barColor =
                  item.sentiment === 'positive'
                    ? '#15803D'
                    : item.sentiment === 'negative'
                    ? '#BE123C'
                    : '#2B5964';

                return (
                  <div
                    key={item.text}
                    className={`py-2.5 px-1 flex items-center gap-2 transition-colors ${
                      isSelected ? 'bg-[#EBF3F0]' : 'hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectKeyword(isSelected ? '' : item.text)}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between text-xs mb-1">
                        <span className="text-[#14231F] font-medium">
                          <span className="font-mono text-[#64726D] mr-2 tabular-nums">
                            {idx + 1}
                          </span>
                          {item.text}
                        </span>
                        <span className="font-mono text-[#475550] tabular-nums">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-1 w-full bg-[#ECEFED] rounded-full overflow-hidden">
                        <div
                          style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                          className="h-full rounded-full"
                        />
                      </div>
                    </button>
                    {mode === 'words' && (
                      <button
                        type="button"
                        onClick={() => onAddStopword(item.text)}
                        title={`Hide "${item.text}" as stopword`}
                        aria-label={`Hide ${item.text}`}
                        className="p-1 text-[#9FAEA7] hover:text-[#BE123C] cursor-pointer shrink-0"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

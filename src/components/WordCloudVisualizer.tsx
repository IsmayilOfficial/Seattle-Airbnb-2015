import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ReviewRecord, SentimentCategory, SentimentThresholds } from '../types';
import { computeWordFrequencies, DEFAULT_STOPWORDS } from '../services/textAnalytics';

interface WordCloudVisualizerProps {
  reviews: ReviewRecord[];
  thresholds: SentimentThresholds;
  activeKeyword: string;
  onSelectKeyword: (word: string) => void;
  compact?: boolean;
  onViewAll?: () => void;
}

export const WordCloudVisualizer: React.FC<WordCloudVisualizerProps> = ({
  reviews,
  thresholds,
  activeKeyword,
  onSelectKeyword,
  compact = false,
  onViewAll,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sentimentFilter, setSentimentFilter] = useState<'all' | SentimentCategory>('all');
  const [useStopwords, setUseStopwords] = useState(true);

  const words = useMemo(() => {
    return computeWordFrequencies(reviews, {
      stopwords: useStopwords ? DEFAULT_STOPWORDS : new Set(),
      minWordLength: 3,
      maxWords: compact ? 36 : 85,
      filterSentiment: sentimentFilter,
      thresholds,
    });
  }, [reviews, useStopwords, compact, sentimentFilter, thresholds]);

  const filteredWords = useMemo(() => {
    if (!searchTerm.trim()) return words;
    const q = searchTerm.toLowerCase();
    return words.filter((w) => w.text.includes(q));
  }, [words, searchTerm]);

  const maxCount = Math.max(...words.map((w) => w.count), 1);

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E2E6E3]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            {compact ? 'Frequent keywords' : 'Keyword explorer'}
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Size indicates mention count; color reflects sentiment context. Click any term to filter reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64726D]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Find keyword…"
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
                {useStopwords ? 'Common words hidden' : 'Showing all words'}
              </button>
            </>
          )}

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open keyword view
            </button>
          )}
        </div>
      </div>

      <div className={compact ? 'pt-5' : 'pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8'}>
        {/* Word cloud canvas */}
        <div
          className={`${
            compact ? '' : 'lg:col-span-8'
          } flex flex-wrap items-baseline justify-center content-center gap-x-4 gap-y-2.5 min-h-[240px] py-4`}
        >
          {filteredWords.length === 0 ? (
            <p className="text-sm text-[#64726D] py-10">
              No keywords match the current filter.
            </p>
          ) : (
            filteredWords.map((item) => {
              const ratio = item.count / maxCount;
              const fontSize = compact
                ? Math.round(13 + ratio * 18)
                : Math.round(13 + ratio * 25);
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

        {/* Full-view ranking sidebar separated by hairline divider */}
        {!compact && (
          <div className="lg:col-span-4 lg:border-l lg:border-[#E2E6E3] lg:pl-6">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#E2E6E3]">
              <h3 className="text-sm font-semibold text-[#14231F]">Top terms</h3>
              <span className="text-xs font-mono text-[#64726D]">
                {Math.min(filteredWords.length, 15)} of {filteredWords.length}
              </span>
            </div>

            <div className="divide-y divide-[#ECEFED] max-h-[380px] overflow-y-auto">
              {filteredWords.slice(0, 15).map((item, idx) => {
                const widthPct = Math.round((item.count / maxCount) * 100);
                const isSelected = activeKeyword === item.text;
                const barColor =
                  item.sentiment === 'positive'
                    ? '#15803D'
                    : item.sentiment === 'negative'
                    ? '#BE123C'
                    : '#2B5964';

                return (
                  <button
                    key={item.text}
                    type="button"
                    onClick={() => onSelectKeyword(isSelected ? '' : item.text)}
                    className={`w-full py-2.5 px-1 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EBF3F0]' : 'hover:bg-[#F6F7F5]'
                    }`}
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
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

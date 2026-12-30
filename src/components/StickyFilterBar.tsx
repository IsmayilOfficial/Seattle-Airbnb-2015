import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ActiveFilters, TopicDefinition } from '../types';

interface StickyFilterBarProps {
  filters: ActiveFilters;
  filteredCount: number;
  totalCount: number;
  topicDefinitions: TopicDefinition[];
  listingTitleMap: Record<string, string>;
  onUpdateFilters: (patch: Partial<ActiveFilters>) => void;
  onClearAllFilters: () => void;
}

export const StickyFilterBar: React.FC<StickyFilterBarProps> = ({
  filters,
  filteredCount,
  totalCount,
  topicDefinitions,
  listingTitleMap,
  onUpdateFilters,
  onClearAllFilters,
}) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 170);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hasFilters =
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
    Boolean(filters.search.trim());

  if (!scrolled || !hasFilters) return null;

  const labelOfTopic = (k: string) =>
    topicDefinitions.find((t) => t.key === k)?.label ?? k;

  return (
    <div className="sticky top-16 z-30 bg-[#EBF3F0]/95 backdrop-blur border-b border-[#CFE0D9] no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 overflow-x-auto min-w-0">
          <span className="font-mono font-semibold text-[#14231F] whitespace-nowrap shrink-0">
            {filteredCount}/{totalCount}
          </span>

          {filters.sentiment !== 'all' && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ sentiment: 'all' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {filters.sentiment} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.neighborhood && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ neighborhood: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {filters.neighborhood} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.listingId && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ listingId: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 max-w-[180px] cursor-pointer"
            >
              <span className="truncate">{listingTitleMap[filters.listingId] ?? filters.listingId}</span>
              <X className="w-3 h-3 text-[#64726D] shrink-0" />
            </button>
          )}
          {filters.topic && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ topic: '', topicB: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {labelOfTopic(filters.topic)}
              {filters.topicB ? ` + ${labelOfTopic(filters.topicB)}` : ''}
              <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.keyword && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ keyword: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              “{filters.keyword}” <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.rating !== null && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ rating: null })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 font-mono cursor-pointer"
            >
              {filters.rating}★ <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.starredOnly && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ starredOnly: false })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Starred <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.tag && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ tag: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tag: {filters.tag} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.mismatchOnly && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ mismatchOnly: false })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mismatches <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {(filters.dateFrom || filters.dateTo) && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ dateFrom: '', dateTo: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 font-mono cursor-pointer"
            >
              {filters.dateFrom || 'Start'}→{filters.dateTo || 'End'} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.month && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ month: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 font-mono cursor-pointer"
            >
              {filters.month} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.scoreRange && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ scoreRange: null })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 font-mono cursor-pointer"
            >
              {filters.scoreRange.label} <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
          {filters.search.trim() && (
            <button
              type="button"
              onClick={() => onUpdateFilters({ search: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#CFE0D9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              “{filters.search.trim()}” <X className="w-3 h-3 text-[#64726D]" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClearAllFilters}
          className="font-semibold text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Clear all
        </button>
      </div>
    </div>
  );
};

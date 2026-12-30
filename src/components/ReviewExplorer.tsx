import React, { useMemo, useState, useEffect } from 'react';
import { Search, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ActiveFilters,
  ReviewRecord,
  SentimentCategory,
  SentimentThresholds,
  TopicKey,
} from '../types';
import { TOPIC_DEFINITIONS } from '../services/textAnalytics';

interface ReviewExplorerProps {
  reviews: ReviewRecord[];
  allListingIds: string[];
  listingTitleMap: Record<string, string>;
  filters: ActiveFilters;
  thresholds: SentimentThresholds;
  onUpdateFilters: (patch: Partial<ActiveFilters>) => void;
  onClearAllFilters: () => void;
}

export const ReviewExplorer: React.FC<ReviewExplorerProps> = ({
  reviews,
  allListingIds,
  listingTitleMap,
  filters,
  thresholds,
  onUpdateFilters,
  onClearAllFilters,
}) => {
  const [sortBy, setSortBy] = useState<'highest' | 'lowest' | 'newest' | 'longest'>('highest');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    filters.sentiment,
    filters.listingId,
    filters.neighborhood,
    filters.topic,
    filters.keyword,
    filters.scoreRange,
    filters.search,
  ]);

  const sorted = useMemo(() => {
    const list = [...reviews];
    switch (sortBy) {
      case 'lowest':
        return list.sort((a, b) => a.compound - b.compound);
      case 'newest':
        return list.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      case 'longest':
        return list.sort((a, b) => b.comment.length - a.comment.length);
      default:
        return list.sort((a, b) => b.compound - a.compound);
    }
  }, [reviews, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportCSV = () => {
    const headers = [
      'id',
      'listing_id',
      'listing_title',
      'date',
      'rating',
      'comment',
      'positive',
      'neutral',
      'negative',
      'compound',
      'sentiment',
      'topics',
    ];
    const rows = sorted.map((r) => [
      r.id,
      `"${r.listingId.replace(/"/g, '""')}"`,
      `"${(listingTitleMap[r.listingId] ?? r.listingId).replace(/"/g, '""')}"`,
      r.date ?? '',
      r.rating ?? '',
      `"${r.comment.replace(/"/g, '""')}"`,
      r.positive,
      r.neutral,
      r.negative,
      r.compound,
      r.sentiment,
      `"${r.topics.join('; ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seattle_stays_reviews_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      {/* Header & export */}
      <div className="p-6 pb-4 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#14231F]">
            Reviews
          </h1>
          <p className="text-xs text-[#64726D] mt-0.5">
            {sorted.length.toLocaleString()} matching reviews · Positive above +
            <span className="font-mono">{thresholds.positive.toFixed(2)}</span>, Negative below{' '}
            <span className="font-mono">{thresholds.negative.toFixed(2)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={exportCSV}
          disabled={sorted.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Download CSV
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="px-6 py-4 bg-[#FAFBFA] border-b border-[#E2E6E3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        <div className="relative lg:col-span-2">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64726D]" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onUpdateFilters({ search: e.target.value })}
            placeholder="Search text, listing, or guest…"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] placeholder-[#64726D] focus:border-[#1E5B4C]"
          />
        </div>

        <select
          aria-label="Filter by sentiment"
          value={filters.sentiment}
          onChange={(e) =>
            onUpdateFilters({ sentiment: e.target.value as SentimentCategory | 'all' })
          }
          className="px-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
        >
          <option value="all">All sentiments</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
        </select>

        <select
          aria-label="Filter by topic"
          value={filters.topic}
          onChange={(e) =>
            onUpdateFilters({ topic: e.target.value as TopicKey | '' })
          }
          className="px-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
        >
          <option value="">All topics</option>
          {TOPIC_DEFINITIONS.map((t) => (
            <option key={t.key} value={t.key}>
              {t.label}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by listing"
            value={filters.listingId}
            onChange={(e) => onUpdateFilters({ listingId: e.target.value })}
            className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
          >
            <option value="">All listings</option>
            {allListingIds.map((id) => (
              <option key={id} value={id}>
                {listingTitleMap[id] ?? id}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort reviews"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
          >
            <option value="highest">Highest</option>
            <option value="lowest">Lowest</option>
            <option value="newest">Newest</option>
            <option value="longest">Longest</option>
          </select>
        </div>
      </div>

      {/* Review rows separated by hairline dividers */}
      <div className="divide-y divide-[#ECEFED]">
        {paginated.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#14231F]">No reviews match these filters</p>
            <p className="text-xs text-[#64726D] mt-1">
              Adjust your search query or clear the active cross-filters.
            </p>
            <button
              type="button"
              onClick={onClearAllFilters}
              className="mt-4 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] text-white hover:bg-[#16463A] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          paginated.map((review) => {
            const labelColor =
              review.sentiment === 'positive'
                ? 'text-[#15803D]'
                : review.sentiment === 'negative'
                ? 'text-[#BE123C]'
                : 'text-[#B45309]';

            const scoreText =
              review.compound > 0
                ? `+${review.compound.toFixed(4)}`
                : review.compound.toFixed(4);

            return (
              <article
                key={review.id}
                className="px-6 py-4 hover:bg-[#FAFBFA] transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2 mb-1.5">
                  <div className="text-xs text-[#64726D] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <button
                      type="button"
                      onClick={() => onUpdateFilters({ listingId: review.listingId })}
                      className="font-semibold text-[#14231F] hover:text-[#1E5B4C] cursor-pointer"
                    >
                      {listingTitleMap[review.listingId] ?? review.listingId}
                    </button>
                    {review.reviewerName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{review.reviewerName}</span>
                      </>
                    )}
                    {review.date && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{review.date}</span>
                      </>
                    )}
                    {typeof review.rating === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{review.rating.toFixed(1)} / 5</span>
                      </>
                    )}
                    {review.topics.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{review.topics.join(', ')}</span>
                      </>
                    )}
                  </div>

                  <div className="text-xs font-mono shrink-0 flex items-center gap-3 tabular-nums">
                    <span className="text-[#64726D]">
                      pos {review.positive.toFixed(2)} · neu {review.neutral.toFixed(2)} · neg{' '}
                      {review.negative.toFixed(2)}
                    </span>
                    <span className={`font-semibold capitalize ${labelColor}`}>
                      {review.sentiment} {scoreText}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#14231F] leading-relaxed max-w-[78ch]">
                  {review.comment}
                </p>
              </article>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-[#E2E6E3] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64726D]">
          <span className="font-mono tabular-nums">
            Showing {(safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#E2E6E3] bg-white text-[#14231F] disabled:opacity-35 hover:bg-[#F6F7F5] cursor-pointer disabled:cursor-not-allowed"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-[#14231F] tabular-nums px-1">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-[#E2E6E3] bg-white text-[#14231F] disabled:opacity-35 hover:bg-[#F6F7F5] cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

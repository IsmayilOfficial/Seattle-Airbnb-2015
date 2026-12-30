import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Pencil,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import {
  ActiveFilters,
  DensityMode,
  ReviewRecord,
  SentimentCategory,
  SentimentThresholds,
  TopicDefinition,
  TopicKey,
} from '../types';
import { buildHighlightTokens } from '../services/textAnalytics';

interface ReviewExplorerProps {
  reviews: ReviewRecord[];
  allListingIds: string[];
  listingTitleMap: Record<string, string>;
  topicDefinitions: TopicDefinition[];
  filters: ActiveFilters;
  thresholds: SentimentThresholds;
  localReviewIds: Set<string | number>;
  density?: DensityMode;
  onUpdateFilters: (patch: Partial<ActiveFilters>) => void;
  onClearAllFilters: () => void;
  onEditLocalReview: (
    id: string | number,
    patch: { comment: string; rating?: number; reviewerName?: string }
  ) => void;
  onDeleteLocalReview: (id: string | number) => void;
  onBulkDeleteLocalReviews: (ids: Array<string | number>) => void;
}

export const ReviewExplorer: React.FC<ReviewExplorerProps> = ({
  reviews,
  allListingIds,
  listingTitleMap,
  topicDefinitions,
  filters,
  thresholds,
  localReviewIds,
  density = 'comfortable',
  onUpdateFilters,
  onClearAllFilters,
  onEditLocalReview,
  onDeleteLocalReview,
  onBulkDeleteLocalReviews,
}) => {
  const [sortBy, setSortBy] = useState<'highest' | 'lowest' | 'newest' | 'longest'>('highest');
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightTokens, setHighlightTokens] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  // Inline edit state for locally saved reviews
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editComment, setEditComment] = useState('');
  const [editRating, setEditRating] = useState('');
  const [editName, setEditName] = useState('');

  const pageSize = density === 'compact' ? 18 : 12;
  const rowPadding = density === 'compact' ? 'px-5 py-2.5' : 'px-6 py-4';

  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [
    filters.sentiment,
    filters.listingId,
    filters.neighborhood,
    filters.topic,
    filters.keyword,
    filters.month,
    filters.rating,
    filters.mismatchOnly,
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

  const topicLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of topicDefinitions) map[t.key] = t.label;
    return map;
  }, [topicDefinitions]);

  const startEditing = (review: ReviewRecord) => {
    setEditingId(review.id);
    setEditComment(review.comment);
    setEditRating(typeof review.rating === 'number' ? String(review.rating) : '');
    setEditName(review.reviewerName ?? '');
  };

  const commitEdit = () => {
    if (editingId === null || !editComment.trim()) return;
    const numericRating = editRating ? Number(editRating) : undefined;
    onEditLocalReview(editingId, {
      comment: editComment.trim(),
      rating:
        numericRating !== undefined && !Number.isNaN(numericRating) && numericRating >= 1 && numericRating <= 5
          ? numericRating
          : undefined,
      reviewerName: editName.trim() || undefined,
    });
    setEditingId(null);
  };

  const toggleSelect = (id: string | number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allVisibleSelected =
    paginated.length > 0 && paginated.every((r) => selectedIds.has(r.id));

  const toggleSelectVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const r of paginated) next.delete(r.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const r of paginated) next.add(r.id);
        return next;
      });
    }
  };

  const selectedLocalIds = useMemo(
    () => Array.from(selectedIds).filter((id) => localReviewIds.has(id)),
    [selectedIds, localReviewIds]
  );

  const exportRowsCSV = (rowsToExport: ReviewRecord[], filenamePrefix: string) => {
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
    const rows = rowsToExport.map((r) => [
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
      `"${r.topics.map((k) => topicLabelMap[k] ?? k).join('; ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenamePrefix}_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      {/* Header & actions */}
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

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setHighlightTokens((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              highlightTokens
                ? 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]'
                : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            {highlightTokens ? 'Highlights on' : 'Highlight words'}
          </button>

          <button
            type="button"
            onClick={() => exportRowsCSV(sorted, 'seattle_stays_reviews')}
            disabled={sorted.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>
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
          {topicDefinitions.map((t) => (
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

      {/* Bulk selection bar + legend */}
      {paginated.length > 0 && (
        <div className="px-6 py-2.5 bg-white border-b border-[#ECEFED] text-[11px] text-[#64726D] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#14231F] font-medium">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectVisible}
                className="accent-[#1E5B4C] cursor-pointer"
              />
              Select page ({paginated.length})
            </label>

            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-[#E2E6E3]">
                <span className="font-mono text-[#14231F]">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  onClick={() =>
                    exportRowsCSV(
                      sorted.filter((r) => selectedIds.has(r.id)),
                      'seattle_stays_selected'
                    )
                  }
                  className="text-[#1E5B4C] font-semibold hover:underline cursor-pointer"
                >
                  Export selected CSV
                </button>
                {selectedLocalIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onBulkDeleteLocalReviews(selectedLocalIds);
                      setSelectedIds(new Set());
                    }}
                    className="text-[#BE123C] font-semibold hover:underline cursor-pointer"
                  >
                    Delete {selectedLocalIds.length} local
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {highlightTokens && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1 rounded bg-[#ECFDF3] text-[#15803D] font-medium">word</span>
                Positive
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="px-1 rounded bg-[#FFF1F2] text-[#BE123C] font-medium">word</span>
                Negative
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="underline decoration-[#1E5B4C]/70 decoration-dotted underline-offset-4 text-[#14231F]">
                  word
                </span>
                Topic term
              </span>
            </div>
          )}
        </div>
      )}

      {/* Review rows */}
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
            const isLocal = localReviewIds.has(review.id);
            const isEditing = editingId === review.id;
            const isChecked = selectedIds.has(review.id);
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

            const tokens =
              highlightTokens && !isEditing
                ? buildHighlightTokens(review.comment, topicDefinitions)
                : null;

            return (
              <article
                key={review.id}
                className={`${rowPadding} transition-colors flex gap-3 ${
                  isChecked ? 'bg-[#EBF3F0]/50' : 'hover:bg-[#FAFBFA]'
                }`}
              >
                <div className="pt-0.5 shrink-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelect(review.id)}
                    aria-label={`Select review ${review.id}`}
                    className="accent-[#1E5B4C] cursor-pointer"
                  />
                </div>

                <div className="flex-1 min-w-0">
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
                          <span>{review.topics.map((k) => topicLabelMap[k] ?? k).join(', ')}</span>
                        </>
                      )}
                      {isLocal && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1E5B4C] font-medium">Saved locally</span>
                        </>
                      )}
                    </div>

                    <div className="text-xs font-mono shrink-0 flex items-center gap-3 tabular-nums">
                      <span className="text-[#64726D] hidden sm:inline">
                        pos {review.positive.toFixed(2)} · neu {review.neutral.toFixed(2)} · neg{' '}
                        {review.negative.toFixed(2)}
                      </span>
                      <span className={`font-semibold capitalize ${labelColor}`}>
                        {review.sentiment} {scoreText}
                      </span>
                      {isLocal && !isEditing && (
                        <span className="inline-flex items-center gap-1 ml-1">
                          <button
                            type="button"
                            onClick={() => startEditing(review)}
                            aria-label="Edit saved review"
                            className="p-1 text-[#64726D] hover:text-[#1E5B4C] cursor-pointer"
                            title="Edit review"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLocalReview(review.id)}
                            aria-label="Delete saved review"
                            className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                            title="Delete review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-2 space-y-2.5 max-w-[78ch]">
                      <textarea
                        rows={3}
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="w-full p-2.5 rounded-lg bg-white border border-[#1E5B4C] text-sm text-[#14231F] leading-relaxed"
                      />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Guest name"
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F] w-36"
                        />
                        <select
                          value={editRating}
                          onChange={(e) => setEditRating(e.target.value)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
                        >
                          <option value="">Unrated</option>
                          <option value="5">5 stars</option>
                          <option value="4">4 stars</option>
                          <option value="3">3 stars</option>
                          <option value="2">2 stars</option>
                          <option value="1">1 star</option>
                        </select>
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E5B4C] text-white font-medium cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[#64726D] hover:text-[#14231F] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#14231F] leading-relaxed max-w-[78ch]">
                      {tokens
                        ? tokens.map((tok, i) => {
                            const hasTopic = tok.topics.length > 0;
                            if (tok.polarity === 'neutral' && !hasTopic) {
                              return <React.Fragment key={i}>{tok.text}</React.Fragment>;
                            }
                            const cls =
                              tok.polarity === 'positive'
                                ? 'px-0.5 rounded bg-[#ECFDF3] text-[#15803D]'
                                : tok.polarity === 'negative'
                                ? 'px-0.5 rounded bg-[#FFF1F2] text-[#BE123C]'
                                : '';
                            const topicCls = hasTopic
                              ? 'underline decoration-[#1E5B4C]/70 decoration-dotted underline-offset-4'
                              : '';
                            const titleParts: string[] = [];
                            if (tok.polarity !== 'neutral') {
                              titleParts.push(
                                `VADER word score: ${tok.score > 0 ? `+${tok.score.toFixed(2)}` : tok.score.toFixed(2)}`
                              );
                            }
                            if (hasTopic) {
                              titleParts.push(`Topic: ${tok.topics.join(', ')}`);
                            }
                            return (
                              <span
                                key={i}
                                title={titleParts.join(' · ')}
                                className={`${cls} ${topicCls}`}
                              >
                                {tok.text}
                              </span>
                            );
                          })
                        : review.comment}
                    </p>
                  )}
                </div>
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

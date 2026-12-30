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
  Star,
  MessageSquareText,
  StickyNote,
  Copy,
  Tag,
  Plus,
  CalendarDays,
} from 'lucide-react';
import {
  ActiveFilters,
  CustomReplyTemplate,
  DensityMode,
  ReviewAnnotation,
  ReviewFieldOverride,
  ReviewRecord,
  SavedQueryPreset,
  SentimentCategory,
  SentimentThresholds,
  TopicDefinition,
  TopicKey,
} from '../types';
import { buildHighlightTokens } from '../services/textAnalytics';
import { splitSentencesAndScore, computeAspectSentiments } from '../services/insightsEngine';
import { compileBooleanQuery } from '../services/queryParser';
import {
  generateHostReplyDraft,
  renderCustomReplyTemplate,
  ReplyTone,
} from '../services/replyTemplates';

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
  annotations: Record<string, ReviewAnnotation>;
  customTags: string[];
  customTemplates?: CustomReplyTemplate[];
  onOpenTemplates?: () => void;
  onUpdateAnnotation: (reviewId: string | number, patch: Partial<ReviewAnnotation>) => void;
  onAddCustomTag: (tag: string) => void;
  onUpdateFieldOverride: (reviewId: string | number, patch: ReviewFieldOverride) => void;
  savedQueries?: SavedQueryPreset[];
  onSaveQueryPreset?: (label: string, query: string) => void;
  onDeleteQueryPreset?: (id: string) => void;
  onOpenExportWizard?: () => void;
  onBulkUpdateAnnotations?: (
    reviewIds: Array<string | number>,
    updater: (existing: ReviewAnnotation) => Partial<ReviewAnnotation>,
    summaryLabel: string
  ) => void;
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
  annotations,
  customTags,
  customTemplates = [],
  onOpenTemplates,
  onUpdateAnnotation,
  onAddCustomTag,
  onUpdateFieldOverride,
  savedQueries = [],
  onSaveQueryPreset,
  onDeleteQueryPreset,
  onOpenExportWizard,
  onBulkUpdateAnnotations,
}) => {
  const [sortBy, setSortBy] = useState<'highest' | 'lowest' | 'newest' | 'longest'>('highest');
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightTokens, setHighlightTokens] = useState(true);
  const [sentenceMode, setSentenceMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [savingQuery, setSavingQuery] = useState(false);
  const [queryPresetName, setQueryPresetName] = useState('');

  const queryMeta = useMemo(
    () => compileBooleanQuery(filters.search).meta,
    [filters.search]
  );

  // Inline edit state for locally saved reviews
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editComment, setEditComment] = useState('');
  const [editRating, setEditRating] = useState('');
  const [editName, setEditName] = useState('');

  // Inline rating/date edit for ANY review
  const [editingMetaId, setEditingMetaId] = useState<string | number | null>(null);
  const [metaRating, setMetaRating] = useState('');
  const [metaDate, setMetaDate] = useState('');

  // Private analyst note state
  const [openNoteId, setOpenNoteId] = useState<string | number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Host reply template draft state
  const [openReplyId, setOpenReplyId] = useState<string | number | null>(null);
  const [replyTone, setReplyTone] = useState<ReplyTone>('warm');
  const [replyDraft, setReplyDraft] = useState('');
  const [replyCopiedId, setReplyCopiedId] = useState<string | number | null>(null);

  // Tag popover creation state
  const [openTagMenuId, setOpenTagMenuId] = useState<string | number | null>(null);
  const [newTagInput, setNewTagInput] = useState('');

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
    filters.topicB,
    filters.keyword,
    filters.month,
    filters.dateFrom,
    filters.dateTo,
    filters.rating,
    filters.mismatchOnly,
    filters.starredOnly,
    filters.tag,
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

  // Reset keyboard focus index when page changes
  useEffect(() => {
    setFocusedIndex(-1);
  }, [safePage, sortBy, filters.search, filters.sentiment, filters.listingId, filters.topic]);

  // J / K / X keyboard triage shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }
      if (paginated.length === 0) return;

      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev < 0 ? 0 : Math.min(paginated.length - 1, prev + 1);
          const el = document.querySelector(`[data-review-idx="${next}"]`);
          el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          return next;
        });
      } else if (key === 'k') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = prev <= 0 ? 0 : prev - 1;
          const el = document.querySelector(`[data-review-idx="${next}"]`);
          el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          return next;
        });
      } else if (key === 'x' && focusedIndex >= 0 && paginated[focusedIndex]) {
        e.preventDefault();
        const rev = paginated[focusedIndex];
        const currentStarred = Boolean(annotations[String(rev.id)]?.starred);
        onUpdateAnnotation(rev.id, { starred: !currentStarred });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paginated, focusedIndex, annotations, onUpdateAnnotation]);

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
      'starred',
      'tags',
      'analyst_note',
    ];
    const rows = rowsToExport.map((r) => {
      const ann = annotations[String(r.id)];
      return [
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
        ann?.starred ? 'yes' : 'no',
        `"${(ann?.tags ?? []).join('; ')}"`,
        `"${(ann?.note ?? '').replace(/"/g, '""')}"`,
      ];
    });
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
            onClick={() => setSentenceMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              sentenceMode
                ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
            }`}
            title="Score and tint each sentence independently"
          >
            {sentenceMode ? 'Sentences on' : 'Sentence view'}
          </button>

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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          {onOpenExportWizard && (
            <button
              type="button"
              onClick={onOpenExportWizard}
              disabled={sorted.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              Export wizard
            </button>
          )}
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="px-6 py-4 bg-[#FAFBFA] border-b border-[#E2E6E3] space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#64726D]" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onUpdateFilters({ search: e.target.value })}
              placeholder='Search or use AND, OR, NOT, "phrase"…'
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
            onUpdateFilters({ topic: e.target.value as TopicKey | '', topicB: '' })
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
            aria-label="Filter by tag"
            value={filters.tag}
            onChange={(e) => onUpdateFilters({ tag: e.target.value })}
            className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
          >
            <option value="">All tags</option>
            {customTags.map((tg) => (
              <option key={tg} value={tg}>
                {tg}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onUpdateFilters({ starredOnly: !filters.starredOnly })}
            title="Show starred reviews only"
            className={`px-2.5 py-2 rounded-lg border text-xs inline-flex items-center gap-1 cursor-pointer shrink-0 ${
              filters.starredOnly
                ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#B45309]'
                : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${filters.starredOnly ? 'fill-[#F59E0B]' : ''}`} />
          </button>
        </div>

        <div className="flex gap-2">
          <select
            aria-label="Filter by listing"
            value={filters.listingId}
            onChange={(e) => onUpdateFilters({ listingId: e.target.value })}
            className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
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
            className="px-2 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
          >
            <option value="highest">Highest</option>
            <option value="lowest">Lowest</option>
            <option value="newest">Newest</option>
            <option value="longest">Longest</option>
          </select>
        </div>
        </div>

        {/* Boolean query builder helper chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64726D]">
          <span>Query operators:</span>
          {(['AND', 'OR', 'NOT', '""'] as const).map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => {
                const trimmed = filters.search.trim();
                const snippet = op === '""' ? '""' : `${op} `;
                onUpdateFilters({
                  search: trimmed ? `${trimmed} ${snippet}` : op === '""' ? '"street noise"' : '',
                });
              }}
              className="px-1.5 py-0.5 rounded border border-[#E2E6E3] bg-white font-mono text-[10px] font-semibold text-[#475550] hover:border-[#1E5B4C] hover:text-[#1E5B4C] cursor-pointer"
            >
              {op === '""' ? '"phrase"' : op}
            </button>
          ))}
          <span className="text-[#9AA5A0] ml-1">e.g.</span>
          <button
            type="button"
            onClick={() => onUpdateFilters({ search: 'location AND NOT noise' })}
            className="font-mono text-[10px] text-[#1E5B4C] hover:underline cursor-pointer"
          >
            location AND NOT noise
          </button>
          {queryMeta.isBoolean && (
            <span className="ml-auto font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EBF3F0] border border-[#CFE0D9] text-[#1E5B4C]">
              Boolean query active ({queryMeta.clauses.length} term{queryMeta.clauses.length === 1 ? '' : 's'})
            </span>
          )}
        </div>

        {/* Saved boolean query presets */}
        {(savedQueries.length > 0 || (onSaveQueryPreset && filters.search.trim())) && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
            <span className="text-[#64726D] mr-0.5">Presets:</span>
            {savedQueries.map((preset) => {
              const isActive = filters.search.trim() === preset.query;
              return (
                <span
                  key={preset.id}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 ${
                    isActive
                      ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C] font-semibold'
                      : 'bg-white border-[#E2E6E3] text-[#475550]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({ search: isActive ? '' : preset.query })}
                    className="cursor-pointer hover:text-[#1E5B4C]"
                    title={preset.query}
                  >
                    {preset.label}
                  </button>
                  {onDeleteQueryPreset && (
                    <button
                      type="button"
                      onClick={() => onDeleteQueryPreset(preset.id)}
                      aria-label={`Delete preset ${preset.label}`}
                      className="text-[#94ACA3] hover:text-[#BE123C] cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </span>
              );
            })}

            {onSaveQueryPreset && filters.search.trim() && (
              savingQuery ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!queryPresetName.trim()) return;
                    onSaveQueryPreset(queryPresetName.trim(), filters.search.trim());
                    setQueryPresetName('');
                    setSavingQuery(false);
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={queryPresetName}
                    onChange={(e) => setQueryPresetName(e.target.value)}
                    placeholder="Preset name…"
                    className="w-28 px-2 py-0.5 rounded bg-white border border-[#1E5B4C] text-[11px] text-[#14231F]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded bg-[#1E5B4C] text-white text-[10px] font-medium cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavingQuery(false)}
                    className="text-[#64726D] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSavingQuery(true)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-dashed border-[#CBD3CE] text-[#1E5B4C] hover:border-[#1E5B4C] cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                  Save query
                </button>
              )
            )}
          </div>
        )}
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
              <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-[#E2E6E3]">
                <span className="font-mono font-semibold text-[#14231F] mr-1">
                  {selectedIds.size} selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const ids = Array.from(selectedIds);
                    if (onBulkUpdateAnnotations) {
                      onBulkUpdateAnnotations(ids, () => ({ starred: true }), `Starred ${ids.length} reviews`);
                    } else {
                      ids.forEach((id) => onUpdateAnnotation(id, { starred: true }));
                    }
                    setSelectedIds(new Set());
                  }}
                  className="px-2 py-0.5 rounded border border-[#E2E6E3] bg-white text-[#92400E] hover:border-[#D97706] font-medium cursor-pointer"
                >
                  Star
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ids = Array.from(selectedIds);
                    const applyTag = (existing: ReviewAnnotation) => {
                      const tags = new Set(existing.tags ?? []);
                      tags.delete('Resolved');
                      tags.add('Follow-up');
                      return { tags: Array.from(tags), workflowStatus: 'open' as const };
                    };
                    if (onBulkUpdateAnnotations) {
                      onBulkUpdateAnnotations(ids, applyTag, `Flagged ${ids.length} for Follow-up`);
                    } else {
                      ids.forEach((id) => onUpdateAnnotation(id, applyTag(annotations[String(id)] ?? {})));
                    }
                    setSelectedIds(new Set());
                  }}
                  className="px-2 py-0.5 rounded border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:border-[#B45309] font-medium cursor-pointer"
                >
                  Follow-up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ids = Array.from(selectedIds);
                    const applyResolve = (existing: ReviewAnnotation) => {
                      const tags = new Set(existing.tags ?? []);
                      tags.delete('Follow-up');
                      tags.add('Resolved');
                      return { tags: Array.from(tags), workflowStatus: 'resolved' as const };
                    };
                    if (onBulkUpdateAnnotations) {
                      onBulkUpdateAnnotations(ids, applyResolve, `Resolved ${ids.length} reviews`);
                    } else {
                      ids.forEach((id) => onUpdateAnnotation(id, applyResolve(annotations[String(id)] ?? {})));
                    }
                    setSelectedIds(new Set());
                  }}
                  className="px-2 py-0.5 rounded border border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] hover:border-[#15803D] font-medium cursor-pointer"
                >
                  Resolve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ids = Array.from(selectedIds);
                    const today = new Date().toISOString().slice(0, 10);
                    if (onBulkUpdateAnnotations) {
                      onBulkUpdateAnnotations(ids, () => ({ repliedAt: today }), `Marked ${ids.length} replied`);
                    } else {
                      ids.forEach((id) => onUpdateAnnotation(id, { repliedAt: today }));
                    }
                    setSelectedIds(new Set());
                  }}
                  className="px-2 py-0.5 rounded border border-[#CFE0D9] bg-[#EBF3F0] text-[#1E5B4C] hover:border-[#1E5B4C] font-medium cursor-pointer"
                >
                  Mark replied
                </button>
                <button
                  type="button"
                  onClick={() =>
                    exportRowsCSV(
                      sorted.filter((r) => selectedIds.has(r.id)),
                      'seattle_stays_selected'
                    )
                  }
                  className="text-[#1E5B4C] font-semibold hover:underline cursor-pointer ml-1"
                >
                  Export CSV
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
                  className="text-[#64726D] hover:text-[#14231F] cursor-pointer ml-1"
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
          paginated.map((review, idx) => {
            const isFocused = idx === focusedIndex;
            const annKey = String(review.id);
            const ann = annotations[annKey] ?? {};
            const isStarred = Boolean(ann.starred);
            const reviewTags = ann.tags ?? [];
            const hasNote = Boolean(ann.note?.trim());

            const isLocal = localReviewIds.has(review.id);
            const isEditing = editingId === review.id;
            const isEditingMeta = editingMetaId === review.id;
            const isNoteOpen = openNoteId === review.id;
            const isReplyOpen = openReplyId === review.id;
            const isTagMenuOpen = openTagMenuId === review.id;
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

            const toggleReviewTag = (tg: string) => {
              const next = reviewTags.includes(tg)
                ? reviewTags.filter((x) => x !== tg)
                : [...reviewTags, tg];
              onUpdateAnnotation(review.id, { tags: next });
            };

            const openReplyDraft = (tone: ReplyTone) => {
              setReplyTone(tone);
              setOpenReplyId(review.id);
              setReplyDraft(
                generateHostReplyDraft({
                  review,
                  listingTitle: listingTitleMap[review.listingId] ?? review.listingId,
                  tone,
                })
              );
            };

            return (
              <article
                key={review.id}
                data-review-idx={idx}
                onClick={() => setFocusedIndex(idx)}
                className={`${rowPadding} transition-colors flex gap-3 ${
                  isFocused
                    ? 'bg-[#F4F8F6] ring-2 ring-inset ring-[#1E5B4C]/45'
                    : isChecked
                    ? 'bg-[#EBF3F0]/50'
                    : 'hover:bg-[#FAFBFA]'
                }`}
              >
                <div className="pt-0.5 flex flex-col items-center gap-2 shrink-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelect(review.id)}
                    aria-label={`Select review ${review.id}`}
                    className="accent-[#1E5B4C] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdateAnnotation(review.id, { starred: !isStarred })}
                    aria-label={isStarred ? 'Unstar review' : 'Star review'}
                    title={isStarred ? 'Remove star' : 'Star for review triage'}
                    className="cursor-pointer text-[#B8C2BD] hover:text-[#D97706]"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        isStarred ? 'text-[#D97706] fill-[#F59E0B]' : ''
                      }`}
                    />
                  </button>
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

                    <div className="text-xs font-mono shrink-0 flex items-center gap-2.5 tabular-nums">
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
                            title="Edit review text"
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

                  {/* Sentence-level sentiment breakdown & aspect pills */}
                  {!isEditing && sentenceMode && (() => {
                    const sentences = splitSentencesAndScore(
                      review.comment,
                      topicDefinitions,
                      thresholds
                    );
                    if (sentences.length <= 1 && !sentenceMode) return null;
                    return (
                      <div className="mt-2.5 space-y-1.5">
                        {sentences.map((s, si) => {
                          const sCls =
                            s.sentiment === 'positive'
                              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                              : s.sentiment === 'negative'
                              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#881337]'
                              : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550]';
                          return (
                            <div
                              key={si}
                              className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-md border text-xs leading-relaxed ${sCls}`}
                            >
                              <span className="flex-1">{s.text}</span>
                              <span className="font-mono text-[10px] font-semibold shrink-0 tabular-nums mt-0.5">
                                {s.compound > 0 ? `+${s.compound.toFixed(2)}` : s.compound.toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {!isEditing && (() => {
                    const aspects = computeAspectSentiments(
                      review.comment,
                      topicDefinitions,
                      thresholds
                    );
                    if (aspects.length === 0) return null;
                    const hasMixed =
                      aspects.some((a) => a.sentiment === 'positive') &&
                      aspects.some((a) => a.sentiment === 'negative');
                    if (!sentenceMode && aspects.length < 2 && !hasMixed) return null;
                    return (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-[#64726D] font-medium mr-0.5">
                          Aspects
                        </span>
                        {aspects.map((a) => {
                          const cls =
                            a.sentiment === 'positive'
                              ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                              : a.sentiment === 'negative'
                              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                              : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550]';
                          return (
                            <span
                              key={a.topicKey}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium ${cls}`}
                            >
                              <span>{a.label}</span>
                              <span className="font-mono tabular-nums">
                                {a.compound > 0 ? `+${a.compound.toFixed(2)}` : a.compound.toFixed(2)}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Active triage tags & quiet action row */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                    {reviewTags.map((tg) => (
                      <button
                        key={tg}
                        type="button"
                        onClick={() => toggleReviewTag(tg)}
                        title="Click to remove tag"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium cursor-pointer ${
                          tg === 'Follow-up'
                            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                            : tg === 'Resolved'
                            ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                            : 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]'
                        }`}
                      >
                        {tg}
                        <X className="w-2.5 h-2.5" />
                      </button>
                    ))}

                    <div className="flex flex-wrap items-center gap-3 text-[#64726D]">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTagMenuId(isTagMenuOpen ? null : review.id)
                          }
                          className="inline-flex items-center gap-1 hover:text-[#1E5B4C] cursor-pointer"
                        >
                          <Tag className="w-3 h-3" />
                          Tag
                        </button>
                        {isTagMenuOpen && (
                          <div className="absolute left-0 mt-1.5 w-48 bg-white border border-[#E2E6E3] rounded-lg shadow-lg p-2 z-20 space-y-1.5">
                            {customTags.map((tg) => {
                              const active = reviewTags.includes(tg);
                              return (
                                <button
                                  key={tg}
                                  type="button"
                                  onClick={() => toggleReviewTag(tg)}
                                  className={`w-full text-left px-2 py-1 rounded text-xs flex items-center justify-between cursor-pointer ${
                                    active
                                      ? 'bg-[#EBF3F0] text-[#1E5B4C] font-medium'
                                      : 'hover:bg-[#F6F7F5] text-[#14231F]'
                                  }`}
                                >
                                  {tg}
                                  {active && <Check className="w-3 h-3" />}
                                </button>
                              );
                            })}
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const clean = newTagInput.trim();
                                if (!clean) return;
                                onAddCustomTag(clean);
                                if (!reviewTags.includes(clean)) {
                                  onUpdateAnnotation(review.id, {
                                    tags: [...reviewTags, clean],
                                  });
                                }
                                setNewTagInput('');
                              }}
                              className="flex gap-1 pt-1 border-t border-[#ECEFED]"
                            >
                              <input
                                type="text"
                                value={newTagInput}
                                onChange={(e) => setNewTagInput(e.target.value)}
                                placeholder="New tag…"
                                className="flex-1 min-w-0 px-2 py-1 text-[11px] bg-[#F6F7F5] border border-[#E2E6E3] rounded"
                              />
                              <button
                                type="submit"
                                className="p-1 rounded bg-[#1E5B4C] text-white cursor-pointer"
                                aria-label="Add tag"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </form>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (isNoteOpen) {
                            setOpenNoteId(null);
                          } else {
                            setOpenNoteId(review.id);
                            setNoteDraft(ann.note ?? '');
                          }
                        }}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          hasNote ? 'text-[#1E5B4C] font-medium' : 'hover:text-[#1E5B4C]'
                        }`}
                      >
                        <StickyNote className="w-3 h-3" />
                        {hasNote ? 'Note saved' : 'Add note'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isReplyOpen) {
                            setOpenReplyId(null);
                          } else {
                            const defaultTone: ReplyTone =
                              review.sentiment === 'negative' ? 'recovery' : 'warm';
                            openReplyDraft(defaultTone);
                          }
                        }}
                        className="inline-flex items-center gap-1 hover:text-[#1E5B4C] cursor-pointer"
                      >
                        <MessageSquareText className="w-3 h-3" />
                        Reply draft
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingMeta) {
                            setEditingMetaId(null);
                          } else {
                            setEditingMetaId(review.id);
                            setMetaRating(
                              typeof review.rating === 'number' ? String(Math.round(review.rating)) : ''
                            );
                            setMetaDate(review.date ? review.date.slice(0, 10) : '');
                          }
                        }}
                        className="inline-flex items-center gap-1 hover:text-[#1E5B4C] cursor-pointer"
                      >
                        <CalendarDays className="w-3 h-3" />
                        Edit rating/date
                      </button>
                    </div>
                  </div>

                  {/* Saved note preview when collapsed */}
                  {hasNote && !isNoteOpen && (
                    <p className="mt-2 text-xs text-[#475550] bg-[#FAFBF9] border border-[#E2E6E3] rounded-md px-3 py-1.5 max-w-[78ch]">
                      <span className="font-semibold text-[#14231F]">Analyst note:</span>{' '}
                      {ann.note}
                    </p>
                  )}

                  {/* Inline rating & date editor for any review */}
                  {isEditingMeta && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 p-2.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs max-w-[78ch]">
                      <label className="inline-flex items-center gap-1.5 text-[#475550]">
                        Rating
                        <select
                          value={metaRating}
                          onChange={(e) => setMetaRating(e.target.value)}
                          className="px-2 py-1 rounded bg-white border border-[#E2E6E3] text-[#14231F]"
                        >
                          <option value="">Unrated</option>
                          <option value="5">5★</option>
                          <option value="4">4★</option>
                          <option value="3">3★</option>
                          <option value="2">2★</option>
                          <option value="1">1★</option>
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[#475550]">
                        Date
                        <input
                          type="date"
                          value={metaDate}
                          onChange={(e) => setMetaDate(e.target.value)}
                          className="px-2 py-1 rounded bg-white border border-[#E2E6E3] text-[#14231F] font-mono"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateFieldOverride(review.id, {
                            rating: metaRating ? Number(metaRating) : null,
                            date: metaDate || undefined,
                          });
                          setEditingMetaId(null);
                        }}
                        className="px-3 py-1 rounded bg-[#1E5B4C] text-white font-medium cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMetaId(null)}
                        className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {/* Private analyst note editor */}
                  {isNoteOpen && (
                    <div className="mt-2.5 space-y-2 p-3 rounded-lg bg-[#FAFBF9] border border-[#CFE0D9] max-w-[78ch]">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add private triage notes (stored locally in your browser)…"
                        className="w-full p-2 rounded-md bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
                      />
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateAnnotation(review.id, { note: noteDraft.trim() });
                            setOpenNoteId(null);
                          }}
                          className="px-3 py-1 rounded bg-[#1E5B4C] text-white font-medium cursor-pointer"
                        >
                          Save note
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenNoteId(null)}
                          className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Local template-based host reply draft panel */}
                  {isReplyOpen && (
                    <div className="mt-2.5 space-y-2.5 p-3.5 rounded-lg bg-[#F4F7F6] border border-[#CFE0D9] max-w-[78ch]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#14231F]">
                          Host reply template (editable)
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="inline-flex items-center gap-1 p-0.5 rounded-md bg-white border border-[#DCE4E1]">
                            {(['warm', 'concise', 'recovery'] as ReplyTone[]).map((tone) => (
                              <button
                                key={tone}
                                type="button"
                                onClick={() => openReplyDraft(tone)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer ${
                                  replyTone === tone
                                    ? 'bg-[#1E5B4C] text-white'
                                    : 'text-[#475550] hover:text-[#14231F]'
                                }`}
                              >
                                {tone}
                              </button>
                            ))}
                          </div>
                          {customTemplates.length > 0 && (
                            <select
                              aria-label="Apply custom reply template"
                              defaultValue=""
                              onChange={(e) => {
                                const tpl = customTemplates.find((t) => t.id === e.target.value);
                                if (tpl) {
                                  setReplyDraft(
                                    renderCustomReplyTemplate(
                                      tpl.body,
                                      review,
                                      listingTitleMap[review.listingId] ?? review.listingId
                                    )
                                  );
                                }
                              }}
                              className="px-2 py-1 rounded bg-white border border-[#DCE4E1] text-[11px] text-[#14231F] cursor-pointer"
                            >
                              <option value="">Custom template…</option>
                              {customTemplates.map((tpl) => (
                                <option key={tpl.id} value={tpl.id}>
                                  {tpl.name}
                                </option>
                              ))}
                            </select>
                          )}
                          {onOpenTemplates && (
                            <button
                              type="button"
                              onClick={onOpenTemplates}
                              className="text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                            >
                              Manage
                            </button>
                          )}
                        </div>
                      </div>
                      <textarea
                        rows={4}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        className="w-full p-2.5 rounded-md bg-white border border-[#DCE4E1] text-xs text-[#14231F] leading-relaxed"
                      />
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => setOpenReplyId(null)}
                          className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard && navigator.clipboard.writeText) {
                              navigator.clipboard.writeText(replyDraft).catch(() => {});
                            }
                            setReplyCopiedId(review.id);
                            window.setTimeout(() => setReplyCopiedId(null), 1800);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white font-medium cursor-pointer"
                        >
                          {replyCopiedId === review.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Copied draft
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy reply
                            </>
                          )}
                        </button>
                      </div>
                    </div>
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

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleDot,
  Download,
  Star,
  StickyNote,
  MessageSquareText,
  Copy,
  Check,
  AlertTriangle,
  Settings2,
  Clock,
} from 'lucide-react';
import {
  CustomReplyTemplate,
  MismatchReview,
  ReviewAnnotation,
  ReviewRecord,
  TopicDefinition,
} from '../types';
import {
  generateHostReplyDraft,
  renderCustomReplyTemplate,
  ReplyTone,
} from '../services/replyTemplates';
import { computeFollowUpAgingDays } from '../services/forecastEngine';

type QueueFilter = 'open' | 'followup' | 'starred' | 'mismatches' | 'resolved';

interface QueueItem {
  review: ReviewRecord;
  isFollowUp: boolean;
  isResolved: boolean;
  isStarred: boolean;
  isMismatch: boolean;
  mismatchType?: MismatchReview['mismatchType'];
  tags: string[];
  note: string;
  agingDays: number | null;
}

interface ActionQueueProps {
  reviews: ReviewRecord[];
  mismatches: MismatchReview[];
  annotations: Record<string, ReviewAnnotation>;
  listingTitleMap: Record<string, string>;
  topicDefinitions: TopicDefinition[];
  customTemplates: CustomReplyTemplate[];
  onUpdateAnnotation: (reviewId: string | number, patch: Partial<ReviewAnnotation>) => void;
  onOpenTemplates: () => void;
  onJumpToReviews: (listingId?: string) => void;
}

export const ActionQueue: React.FC<ActionQueueProps> = ({
  reviews,
  mismatches,
  annotations,
  listingTitleMap,
  topicDefinitions,
  customTemplates,
  onUpdateAnnotation,
  onOpenTemplates,
  onJumpToReviews,
}) => {
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('open');
  const [openNoteId, setOpenNoteId] = useState<string | number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [openReplyId, setOpenReplyId] = useState<string | number | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | number | null>(null);

  const topicLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of topicDefinitions) map[t.key] = t.label;
    return map;
  }, [topicDefinitions]);

  const mismatchMap = useMemo(() => {
    const map = new Map<string | number, MismatchReview>();
    for (const m of mismatches) map.set(m.review.id, m);
    return map;
  }, [mismatches]);

  const allItems = useMemo<QueueItem[]>(() => {
    const items: QueueItem[] = [];
    for (const review of reviews) {
      const ann = annotations[String(review.id)] ?? {};
      const tags = ann.tags ?? [];
      const isFollowUp = tags.includes('Follow-up');
      const isResolved = tags.includes('Resolved');
      const isStarred = Boolean(ann.starred);
      const mismatch = mismatchMap.get(review.id);
      const isMismatch = Boolean(mismatch);

      if (isFollowUp || isResolved || isStarred || isMismatch) {
        items.push({
          review,
          isFollowUp,
          isResolved,
          isStarred,
          isMismatch,
          mismatchType: mismatch?.mismatchType,
          tags,
          note: ann.note ?? '',
          agingDays: computeFollowUpAgingDays(review, ann),
        });
      }
    }

    return items.sort((a, b) => {
      const aWeight =
        (a.isFollowUp && !a.isResolved ? 4 : 0) +
        (a.isStarred ? 2 : 0) +
        (a.isMismatch ? 1 : 0);
      const bWeight =
        (b.isFollowUp && !b.isResolved ? 4 : 0) +
        (b.isStarred ? 2 : 0) +
        (b.isMismatch ? 1 : 0);
      if (bWeight !== aWeight) return bWeight - aWeight;
      if (a.agingDays !== null && b.agingDays !== null && b.agingDays !== a.agingDays) {
        return b.agingDays - a.agingDays;
      }
      return a.review.compound - b.review.compound;
    });
  }, [reviews, annotations, mismatchMap]);

  const counts = useMemo(
    () => ({
      open: allItems.filter((i) => !i.isResolved && (i.isFollowUp || i.isStarred || i.isMismatch)).length,
      followup: allItems.filter((i) => i.isFollowUp && !i.isResolved).length,
      starred: allItems.filter((i) => i.isStarred).length,
      mismatches: allItems.filter((i) => i.isMismatch).length,
      resolved: allItems.filter((i) => i.isResolved).length,
    }),
    [allItems]
  );

  const visibleItems = useMemo(() => {
    switch (queueFilter) {
      case 'followup':
        return allItems.filter((i) => i.isFollowUp && !i.isResolved);
      case 'starred':
        return allItems.filter((i) => i.isStarred);
      case 'mismatches':
        return allItems.filter((i) => i.isMismatch);
      case 'resolved':
        return allItems.filter((i) => i.isResolved);
      default:
        return allItems.filter((i) => !i.isResolved);
    }
  }, [allItems, queueFilter]);

  const getDraftForItem = (item: QueueItem): string => {
    const key = String(item.review.id);
    if (replyDrafts[key] !== undefined) return replyDrafts[key];
    const listingTitle = listingTitleMap[item.review.listingId] ?? item.review.listingId;
    const tone: ReplyTone =
      item.review.sentiment === 'negative' || item.mismatchType === 'rating_low_text_high'
        ? 'recovery'
        : 'warm';
    return generateHostReplyDraft({ review: item.review, listingTitle, tone });
  };

  const applyTemplate = (item: QueueItem, templateKey: string) => {
    const key = String(item.review.id);
    const listingTitle = listingTitleMap[item.review.listingId] ?? item.review.listingId;
    setSelectedTemplateKey((prev) => ({ ...prev, [key]: templateKey }));

    if (templateKey.startsWith('builtin:')) {
      const tone = templateKey.replace('builtin:', '') as ReplyTone;
      setReplyDrafts((prev) => ({
        ...prev,
        [key]: generateHostReplyDraft({ review: item.review, listingTitle, tone }),
      }));
    } else if (templateKey.startsWith('custom:')) {
      const tplId = templateKey.replace('custom:', '');
      const tpl = customTemplates.find((t) => t.id === tplId);
      if (tpl) {
        setReplyDrafts((prev) => ({
          ...prev,
          [key]: renderCustomReplyTemplate(tpl.body, item.review, listingTitle),
        }));
      }
    }
  };

  const handleMarkResolved = (item: QueueItem) => {
    const nextTags = item.tags.filter((t) => t !== 'Follow-up');
    if (!nextTags.includes('Resolved')) nextTags.push('Resolved');
    onUpdateAnnotation(item.review.id, { tags: nextTags });
  };

  const handleReopen = (item: QueueItem) => {
    const nextTags = item.tags.filter((t) => t !== 'Resolved');
    if (!nextTags.includes('Follow-up')) nextTags.push('Follow-up');
    onUpdateAnnotation(item.review.id, { tags: nextTags });
  };

  const handleExportQueueCSV = () => {
    const headers = [
      'id',
      'listing_id',
      'listing_title',
      'date',
      'rating',
      'sentiment',
      'compound',
      'queue_reasons',
      'tags',
      'starred',
      'topics',
      'comment',
      'analyst_note',
      'reply_draft',
    ];

    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = visibleItems.map((item) => {
      const r = item.review;
      const reasons: string[] = [];
      if (item.isFollowUp && !item.isResolved) reasons.push('Follow-up');
      if (item.isStarred) reasons.push('Starred');
      if (item.isMismatch) {
        reasons.push(
          item.mismatchType === 'rating_high_text_low'
            ? 'Mismatch (high rating, low text)'
            : 'Mismatch (low rating, high text)'
        );
      }
      if (item.isResolved) reasons.push('Resolved');
      const draft = getDraftForItem(item);

      return [
        r.id,
        escape(r.listingId),
        escape(listingTitleMap[r.listingId] ?? r.listingId),
        r.date ?? '',
        r.rating ?? '',
        r.sentiment,
        r.compound.toFixed(4),
        escape(reasons.join('; ')),
        escape(item.tags.join('; ')),
        item.isStarred ? 'yes' : 'no',
        escape(r.topics.map((k) => topicLabelMap[k] ?? k).join('; ')),
        escape(r.comment),
        escape(item.note),
        escape(draft),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seattle_stays_action_queue_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterButtons: Array<{ key: QueueFilter; label: string; count: number }> = [
    { key: 'open', label: 'All open', count: counts.open },
    { key: 'followup', label: 'Follow-up', count: counts.followup },
    { key: 'starred', label: 'Starred', count: counts.starred },
    { key: 'mismatches', label: 'Mismatches', count: counts.mismatches },
    { key: 'resolved', label: 'Resolved', count: counts.resolved },
  ];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 border-b border-[#E2E6E3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#14231F]">
            Triage action queue
          </h1>
          <p className="text-xs text-[#64726D] mt-0.5 max-w-[68ch]">
            Consolidates reviews tagged <strong className="text-[#14231F]">Follow-up</strong>, starred items, and rating-vs-text mismatches. Export the queue with analyst notes and drafted host replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#1E5B4C]" />
            Reply templates ({customTemplates.length})
          </button>

          <button
            type="button"
            onClick={handleExportQueueCSV}
            disabled={visibleItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export queue CSV
          </button>
        </div>
      </div>

      {/* Filter pills & compact KPI strip */}
      <div className="px-6 py-3.5 bg-[#FAFBFA] border-b border-[#E2E6E3] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = queueFilter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => setQueueFilter(btn.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[#1E5B4C] border-[#1E5B4C] text-white'
                    : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F]'
                }`}
              >
                {btn.label}
                <span
                  className={`font-mono text-[11px] ${
                    active ? 'text-white/85' : 'text-[#64726D]'
                  }`}
                >
                  {btn.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onJumpToReviews()}
          className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
        >
          Browse all reviews →
        </button>
      </div>

      {/* Queue list */}
      <div className="divide-y divide-[#ECEFED]">
        {visibleItems.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto mb-2.5 opacity-80" />
            <p className="text-sm font-medium text-[#14231F]">
              {queueFilter === 'resolved'
                ? 'No resolved items yet'
                : 'Queue is clear for this filter'}
            </p>
            <p className="text-xs text-[#64726D] mt-1 max-w-md mx-auto">
              Star reviews or tag them Follow-up in Review Explorer (press <kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">5</kbd>, then use <kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">J</kbd>/<kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">K</kbd>/<kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">X</kbd>) to populate this action list.
            </p>
          </div>
        ) : (
          visibleItems.map((item) => {
            const { review } = item;
            const rKey = String(review.id);
            const listingTitle = listingTitleMap[review.listingId] ?? review.listingId;
            const isNoteOpen = openNoteId === review.id;
            const isReplyOpen = openReplyId === review.id;
            const currentDraft = getDraftForItem(item);
            const scoreText =
              review.compound > 0
                ? `+${review.compound.toFixed(3)}`
                : review.compound.toFixed(3);
            const sentimentColor =
              review.sentiment === 'positive'
                ? 'text-[#15803D]'
                : review.sentiment === 'negative'
                ? 'text-[#BE123C]'
                : 'text-[#B45309]';

            return (
              <article key={review.id} className="px-6 py-4 hover:bg-[#FAFBFA] transition-colors">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Metadata + reason badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onJumpToReviews(review.listingId)}
                        className="font-semibold text-[#14231F] hover:text-[#1E5B4C] cursor-pointer"
                      >
                        {listingTitle}
                      </button>
                      {review.reviewerName && (
                        <span className="text-[#64726D]">· {review.reviewerName}</span>
                      )}
                      {review.date && (
                        <span className="font-mono text-[#64726D]">· {review.date}</span>
                      )}
                      {typeof review.rating === 'number' && (
                        <span className="font-mono text-[#14231F]">
                          · {review.rating.toFixed(1)}★
                        </span>
                      )}
                      <span className={`font-mono font-semibold tabular-nums ${sentimentColor}`}>
                        · {review.sentiment} {scoreText}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {item.isFollowUp && !item.isResolved && (
                        <>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-medium">
                            <CircleDot className="w-3 h-3" />
                            Follow-up
                          </span>
                          {item.agingDays !== null && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono font-semibold ${
                                item.agingDays >= 7
                                  ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                                  : item.agingDays >= 3
                                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                  : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#64726D]'
                              }`}
                              title="Elapsed time since follow-up was flagged or reviewed"
                            >
                              <Clock className="w-3 h-3" />
                              {item.agingDays === 0
                                ? 'Today'
                                : item.agingDays >= 7
                                ? `${item.agingDays}d overdue`
                                : `${item.agingDays}d open`}
                            </span>
                          )}
                        </>
                      )}
                      {item.isResolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Resolved
                        </span>
                      )}
                      {item.isStarred && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7]/60 border border-[#FCD34D] text-[#92400E] font-medium">
                          <Star className="w-3 h-3 fill-[#F59E0B] text-[#D97706]" />
                          Starred
                        </span>
                      )}
                      {item.isMismatch && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          {item.mismatchType === 'rating_high_text_low'
                            ? 'High stars, critical text'
                            : 'Low stars, praise text'}
                        </span>
                      )}
                      {review.topics.map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3] text-[#475550]"
                        >
                          {topicLabelMap[k] ?? k}
                        </span>
                      ))}
                    </div>

                    <p className="text-sm text-[#14231F] leading-relaxed max-w-[78ch]">
                      {review.comment}
                    </p>

                    {item.note && !isNoteOpen && (
                      <p className="text-xs text-[#475550] bg-[#FAFBF9] border border-[#E2E6E3] rounded-md px-3 py-1.5 max-w-[78ch]">
                        <span className="font-semibold text-[#14231F]">Note:</span> {item.note}
                      </p>
                    )}

                    {/* Note Editor */}
                    {isNoteOpen && (
                      <div className="space-y-2 p-3 rounded-lg bg-[#FAFBF9] border border-[#CFE0D9] max-w-[78ch]">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Analyst triage note (included in queue CSV export)…"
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
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Reply Draft Editor */}
                    {isReplyOpen && (
                      <div className="space-y-2.5 p-3.5 rounded-lg bg-[#F4F7F6] border border-[#CFE0D9] max-w-[78ch]">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <label className="font-semibold text-[#14231F] inline-flex items-center gap-2">
                            Reply draft
                            <select
                              value={selectedTemplateKey[rKey] ?? 'builtin:warm'}
                              onChange={(e) => applyTemplate(item, e.target.value)}
                              className="px-2 py-1 rounded bg-white border border-[#DCE4E1] text-xs font-normal text-[#14231F] cursor-pointer"
                            >
                              <optgroup label="Built-in tones">
                                <option value="builtin:warm">Warm</option>
                                <option value="builtin:concise">Concise</option>
                                <option value="builtin:recovery">Recovery</option>
                              </optgroup>
                              {customTemplates.length > 0 && (
                                <optgroup label="Custom templates">
                                  {customTemplates.map((tpl) => (
                                    <option key={tpl.id} value={`custom:${tpl.id}`}>
                                      {tpl.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </label>

                          <button
                            type="button"
                            onClick={onOpenTemplates}
                            className="text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                          >
                            Manage templates
                          </button>
                        </div>

                        <textarea
                          rows={4}
                          value={currentDraft}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rKey]: e.target.value }))
                          }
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
                              if (navigator.clipboard?.writeText) {
                                navigator.clipboard.writeText(currentDraft).catch(() => {});
                              }
                              setCopiedId(review.id);
                              window.setTimeout(() => setCopiedId(null), 1800);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white font-medium cursor-pointer"
                          >
                            {copiedId === review.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Copied reply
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

                  {/* Quick action column */}
                  <div className="flex flex-wrap md:flex-col items-stretch md:items-end gap-1.5 shrink-0">
                    {item.isResolved ? (
                      <button
                        type="button"
                        onClick={() => handleReopen(item)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer whitespace-nowrap"
                      >
                        Reopen Follow-up
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarkResolved(item)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EBF3F0] hover:bg-[#DCE9E4] border border-[#CFE0D9] text-[#1E5B4C] cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark resolved
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isNoteOpen) setOpenNoteId(null);
                          else {
                            setOpenNoteId(review.id);
                            setNoteDraft(item.note);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] cursor-pointer"
                      >
                        <StickyNote className="w-3 h-3" />
                        {item.note ? 'Edit note' : 'Note'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setOpenReplyId(isReplyOpen ? null : review.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] cursor-pointer"
                      >
                        <MessageSquareText className="w-3 h-3" />
                        Reply
                      </button>

                      {item.isStarred && (
                        <button
                          type="button"
                          onClick={() => onUpdateAnnotation(review.id, { starred: false })}
                          title="Remove star"
                          aria-label="Unstar review"
                          className="p-1.5 rounded-lg bg-white border border-[#E2E6E3] hover:border-[#BE123C] text-[#D97706] hover:text-[#BE123C] cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 fill-[#F59E0B]" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};

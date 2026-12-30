import React, { useMemo, useState } from 'react';
import {
  X,
  Star,
  CircleDot,
  CheckCircle2,
  ArrowRight,
  UserCheck,
  StickyNote,
} from 'lucide-react';
import {
  ReviewAnnotation,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
} from '../types';
import { computeAspectSentiments, splitSentencesAndScore } from '../services/insightsEngine';

interface ReviewInspectorDrawerProps {
  review: ReviewRecord | null;
  listingTitle: string;
  neighborhood?: string;
  annotation?: ReviewAnnotation;
  thresholds: SentimentThresholds;
  topicDefinitions: TopicDefinition[];
  coHostRoster: string[];
  onClose: () => void;
  onUpdateAnnotation: (reviewId: string | number, patch: Partial<ReviewAnnotation>) => void;
  onJumpToReviews: (listingId: string) => void;
  onOpenListingDetail: (listingId: string) => void;
}

export const ReviewInspectorDrawer: React.FC<ReviewInspectorDrawerProps> = ({
  review,
  listingTitle,
  neighborhood,
  annotation,
  thresholds,
  topicDefinitions,
  coHostRoster,
  onClose,
  onUpdateAnnotation,
  onJumpToReviews,
  onOpenListingDetail,
}) => {
  const [noteInput, setNoteInput] = useState('');
  const [editingNote, setEditingNote] = useState(false);

  const sentences = useMemo(
    () => (review ? splitSentencesAndScore(review.comment, topicDefinitions, thresholds) : []),
    [review, topicDefinitions, thresholds]
  );

  const aspects = useMemo(
    () => (review ? computeAspectSentiments(review.comment, topicDefinitions, thresholds) : []),
    [review, topicDefinitions, thresholds]
  );

  if (!review) return null;

  const tags = annotation?.tags ?? [];
  const isFollowUp = tags.includes('Follow-up') && !tags.includes('Resolved');
  const isStarred = Boolean(annotation?.starred);
  const assignee = annotation?.assignee ?? '';
  const scoreStr = review.compound > 0 ? `+${review.compound.toFixed(3)}` : review.compound.toFixed(3);

  const toggleFollowUp = () => {
    let nextTags = [...tags];
    if (isFollowUp) {
      nextTags = nextTags.filter((t) => t !== 'Follow-up');
      onUpdateAnnotation(review.id, { tags: nextTags });
    } else {
      nextTags = nextTags.filter((t) => t !== 'Resolved');
      if (!nextTags.includes('Follow-up')) nextTags.push('Follow-up');
      onUpdateAnnotation(review.id, { tags: nextTags, workflowStatus: 'open' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick-view review inspector"
      className="fixed inset-0 z-50 flex justify-end bg-black/35 no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full border-l border-[#E2E6E3] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E6E3] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1E5B4C]">
              Quick-view review inspector
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenListingDetail(review.listingId);
              }}
              className="font-display text-lg font-semibold text-[#14231F] hover:text-[#1E5B4C] text-left truncate block max-w-full cursor-pointer"
            >
              {listingTitle}
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64726D] mt-0.5">
              {neighborhood && <span>{neighborhood}</span>}
              {review.reviewerName && <span>· {review.reviewerName}</span>}
              {review.date && <span className="font-mono">· {review.date}</span>}
              {typeof review.rating === 'number' && (
                <span className="font-mono text-[#14231F] font-semibold">
                  · {review.rating.toFixed(1)}★
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close review inspector"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* VADER Breakdown */}
          <div className="grid grid-cols-4 gap-2">
            <div className="p-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9]">
              <p className="text-[10px] text-[#64726D] uppercase">Compound</p>
              <p
                className={`font-mono text-sm font-semibold mt-0.5 ${
                  review.sentiment === 'positive'
                    ? 'text-[#15803D]'
                    : review.sentiment === 'negative'
                    ? 'text-[#BE123C]'
                    : 'text-[#B45309]'
                }`}
              >
                {scoreStr}
              </p>
            </div>
            <div className="p-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9]">
              <p className="text-[10px] text-[#64726D] uppercase">Pos</p>
              <p className="font-mono text-sm font-semibold text-[#15803D] mt-0.5">
                {Math.round(review.positive * 100)}%
              </p>
            </div>
            <div className="p-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9]">
              <p className="text-[10px] text-[#64726D] uppercase">Neu</p>
              <p className="font-mono text-sm font-semibold text-[#475550] mt-0.5">
                {Math.round(review.neutral * 100)}%
              </p>
            </div>
            <div className="p-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9]">
              <p className="text-[10px] text-[#64726D] uppercase">Neg</p>
              <p className="font-mono text-sm font-semibold text-[#BE123C] mt-0.5">
                {Math.round(review.negative * 100)}%
              </p>
            </div>
          </div>

          {/* Sentence-by-sentence breakdown */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
              Sentence polarity breakdown
            </h3>
            <div className="space-y-2">
              {sentences.map((s, idx) => {
                const bg =
                  s.sentiment === 'positive'
                    ? 'bg-[#ECFDF3]/70 border-[#BBF7D0]'
                    : s.sentiment === 'negative'
                    ? 'bg-[#FFF1F2]/70 border-[#FECDD3]'
                    : 'bg-[#FAFBF9] border-[#E2E6E3]';
                const numCls =
                  s.sentiment === 'positive'
                    ? 'text-[#15803D]'
                    : s.sentiment === 'negative'
                    ? 'text-[#BE123C]'
                    : 'text-[#B45309]';
                return (
                  <div key={idx} className={`p-3 rounded-lg border ${bg} space-y-1`}>
                    <p className="text-xs text-[#14231F] leading-relaxed">{s.text}</p>
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="capitalize text-[#64726D]">{s.sentiment}</span>
                      <span className={`font-semibold ${numCls}`}>
                        {s.compound > 0 ? `+${s.compound.toFixed(2)}` : s.compound.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {aspects.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
                Detected aspect sentiment
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {aspects.map((a) => (
                  <span
                    key={a.topicKey}
                    className={`px-2.5 py-1 rounded-md border font-medium inline-flex items-center gap-1.5 ${
                      a.sentiment === 'positive'
                        ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                        : a.sentiment === 'negative'
                        ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                    }`}
                  >
                    <span>{a.label}</span>
                    <span className="font-mono text-[10px]">
                      {a.compound > 0 ? `+${a.compound.toFixed(2)}` : a.compound.toFixed(2)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Quick triage controls */}
          <div className="rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] p-4 space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#14231F]">
              Quick triage actions
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleFollowUp}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  isFollowUp
                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                    : 'bg-white border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C]'
                }`}
              >
                {isFollowUp ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    In Follow-up queue
                  </>
                ) : (
                  <>
                    <CircleDot className="w-3.5 h-3.5 text-[#1E5B4C]" />
                    Flag Follow-up
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onUpdateAnnotation(review.id, { starred: !isStarred })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  isStarred
                    ? 'bg-[#FEF3C7]/70 border-[#FCD34D] text-[#92400E]'
                    : 'bg-white border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C]'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-[#F59E0B] text-[#D97706]' : ''}`} />
                {isStarred ? 'Starred' : 'Star review'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5 text-[#1E5B4C] shrink-0" />
              <select
                aria-label="Assign co-host or cleaner"
                value={assignee}
                onChange={(e) => {
                  const val = e.target.value || undefined;
                  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
                  onUpdateAnnotation(review.id, {
                    assignee: val,
                    handoffLog: [
                      {
                        at: stamp,
                        actor: val || 'Host',
                        action: val ? `Assigned to ${val} from Inspector` : 'Cleared assignee',
                      },
                      ...(annotation?.handoffLog ?? []),
                    ].slice(0, 20),
                  });
                }}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
              >
                <option value="">Unassigned owner</option>
                {coHostRoster.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {editingNote ? (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add triage note…"
                  className="w-full p-2 rounded-lg bg-white border border-[#CFE0D9] text-xs text-[#14231F]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateAnnotation(review.id, { note: noteInput.trim() });
                      setEditingNote(false);
                    }}
                    className="px-3 py-1 rounded bg-[#1E5B4C] text-white font-medium cursor-pointer"
                  >
                    Save note
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingNote(false)}
                    className="text-[#64726D] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNoteInput(annotation?.note ?? '');
                  setEditingNote(true);
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
              >
                <StickyNote className="w-3.5 h-3.5" />
                {annotation?.note ? `Note: "${annotation.note}" (edit)` : 'Add analyst note'}
              </button>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E6E3] bg-[#FAFBF9] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6E3] text-xs font-medium text-[#475550] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onJumpToReviews(review.listingId);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
          >
            Open listing in Reviews
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

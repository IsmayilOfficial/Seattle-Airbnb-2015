import React, { useMemo, useState } from 'react';
import { ShieldAlert, AlertTriangle, ArrowUpRight, CheckCircle2, Send } from 'lucide-react';
import { ReviewAnnotation, ReviewRecord, UrgencyCategory, UrgencySummary } from '../types';

interface UrgencyDetectorPanelProps {
  summary: UrgencySummary;
  annotations: Record<string, ReviewAnnotation>;
  onInspectReviewListing: (listingId: string) => void;
  onInspectReview?: (review: ReviewRecord) => void;
  onEscalateToTriage: (reviewIds: Array<string | number>, label: string) => void;
}

const CATEGORY_TABS: Array<{ key: 'all' | UrgencyCategory; label: string }> = [
  { key: 'all', label: 'All signals' },
  { key: 'safety_hazard', label: 'Safety' },
  { key: 'pest_hygiene', label: 'Pest & hygiene' },
  { key: 'lockout_access', label: 'Lockouts' },
  { key: 'refund_risk', label: 'Refund risk' },
];

export const UrgencyDetectorPanel: React.FC<UrgencyDetectorPanelProps> = ({
  summary,
  annotations,
  onInspectReviewListing,
  onInspectReview,
  onEscalateToTriage,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | UrgencyCategory>('all');

  const visibleSignals = useMemo(() => {
    const list =
      catFilter === 'all'
        ? summary.signals
        : summary.signals.filter((s) => s.category === catFilter);
    return list;
  }, [summary.signals, catFilter]);

  const unqueuedIds = useMemo(
    () =>
      visibleSignals
        .filter((s) => {
          const tags = annotations[String(s.review.id)]?.tags ?? [];
          return !tags.includes('Follow-up') && !tags.includes('Resolved');
        })
        .map((s) => s.review.id),
    [visibleSignals, annotations]
  );

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#BE123C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Urgency &amp; safety-risk detector
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Flags refund threats, lockouts, pest/hygiene emergencies, and safety hazards inside reviews for immediate Triage escalation.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {summary.criticalCount > 0 && (
            <span className="font-mono text-[11px] font-semibold px-2 py-1 rounded border bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]">
              {summary.criticalCount} critical
            </span>
          )}
          {unqueuedIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onEscalateToTriage(
                  unqueuedIds,
                  `Escalated ${unqueuedIds.length} urgent review${unqueuedIds.length === 1 ? '' : 's'} to Triage`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#BE123C] hover:bg-[#9F1239] text-white text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Escalate {unqueuedIds.length} unqueued
            </button>
          )}
        </div>
      </div>

      {/* Category filter bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const count =
            tab.key === 'all' ? summary.totalFlagged : summary.byCategory[tab.key];
          const active = catFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCatFilter(tab.key)}
              className={`px-2.5 py-1 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E5B4C] border-[#1E5B4C] text-white'
                  : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`font-mono text-[11px] ${active ? 'text-white/85' : 'text-[#64726D]'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {visibleSignals.length === 0 ? (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3]/60 px-4 py-3 text-xs text-[#15803D] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          No urgent safety, pest, lockout, or refund-risk phrases detected in this filter view.
        </div>
      ) : (
        <div className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
          {visibleSignals.slice(0, 8).map((sig) => {
            const ann = annotations[String(sig.review.id)];
            const tags = ann?.tags ?? [];
            const alreadyQueued = tags.includes('Follow-up') || tags.includes('Resolved');
            const sevPill =
              sig.severity === 'critical'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                : sig.severity === 'high'
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                : 'bg-[#F6F7F5] border-[#E2E6E3] text-[#475550]';

            return (
              <div
                key={sig.review.id}
                className="p-3.5 bg-white hover:bg-[#FAFBF9] flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${sevPill}`}>
                      <AlertTriangle className="w-3 h-3" />
                      {sig.severity} · {sig.categoryLabel}
                    </span>
                    <span className="font-semibold text-[#14231F]">{sig.listingTitle}</span>
                    {sig.review.date && (
                      <span className="font-mono text-[11px] text-[#64726D]">{sig.review.date}</span>
                    )}
                    <span className="font-mono text-[11px] text-[#BE123C]">
                      {sig.review.compound >= 0
                        ? `+${sig.review.compound.toFixed(2)}`
                        : sig.review.compound.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-[#475550] line-clamp-2 leading-relaxed">
                    “{sig.review.comment}”
                  </p>
                  <div className="flex flex-wrap items-center gap-1">
                    {sig.matchedTerms.map((term) => (
                      <span
                        key={term}
                        className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FFF1F2] text-[#BE123C]"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-1.5 shrink-0">
                  {alreadyQueued ? (
                    <span className="px-2 py-1 rounded bg-[#EBF3F0] border border-[#CFE0D9] text-[#1E5B4C] text-[11px] font-medium">
                      {tags.includes('Resolved') ? 'Resolved' : 'In Triage'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onEscalateToTriage(
                          [sig.review.id],
                          `Escalated ${sig.categoryLabel} review to Triage`
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-[#EBF3F0] hover:bg-[#DCE9E4] border border-[#CFE0D9] text-[#1E5B4C] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Escalate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onInspectReview
                        ? onInspectReview(sig.review)
                        : onInspectReviewListing(sig.review.listingId)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475550] hover:text-[#1E5B4C] cursor-pointer"
                  >
                    Inspect <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

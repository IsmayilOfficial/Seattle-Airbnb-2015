import React, { useState } from 'react';
import { GitCommitHorizontal, Plus, Trash2, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { InterventionEntry, ListingMetrics, ReviewRecord, SentimentThresholds } from '../types';
import { computeInterventionImpact } from '../services/forecastEngine';

interface InterventionTrackerProps {
  interventions: InterventionEntry[];
  listings: ListingMetrics[];
  reviews: ReviewRecord[];
  thresholds: SentimentThresholds;
  onAddIntervention: (entry: Omit<InterventionEntry, 'id'>) => void;
  onDeleteIntervention: (id: string) => void;
}

export const InterventionTracker: React.FC<InterventionTrackerProps> = ({
  interventions,
  listings,
  reviews,
  thresholds,
  onAddIntervention,
  onDeleteIntervention,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2015-09-01');
  const [listingId, setListingId] = useState('');
  const [note, setNote] = useState('');
  const [expandedFeeds, setExpandedFeeds] = useState<Record<string, boolean>>({});

  const toggleFeed = (id: string) => {
    setExpandedFeeds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onAddIntervention({
      title: title.trim(),
      date,
      listingId,
      note: note.trim() || undefined,
    });
    setTitle('');
    setNote('');
    setFormOpen(false);
  };

  const fmtSigned = (n: number | null, digits = 3) => {
    if (n === null) return '—';
    return n > 0 ? `+${n.toFixed(digits)}` : n.toFixed(digits);
  };

  const titleMap: Record<string, string> = {};
  for (const l of listings) titleMap[l.listingId] = l.title;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <GitCommitHorizontal className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Before &amp; after intervention tracker
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Log upgrades or fixes by date to measure real sentiment lift and inspect before vs. after guest reviews side by side.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-[#1E5B4C]" />
          Log intervention
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-[#CFE0D9] bg-[#F4F8F6] p-4 space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Installed blackout curtains"
              className="sm:col-span-1 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
              required
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
              required
            />
            <select
              value={listingId}
              onChange={(e) => setListingId(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            >
              <option value="">All listings (portfolio-wide)</option>
              {listings.map((l) => (
                <option key={l.listingId} value={l.listingId}>
                  {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (vendor, cost, or hypothesis)…"
              className="flex-1 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-3 py-1.5 rounded-md text-[#475550] hover:text-[#14231F] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white font-medium cursor-pointer"
              >
                Save milestone
              </button>
            </div>
          </div>
        </form>
      )}

      {interventions.length === 0 ? (
        <p className="text-xs text-[#64726D] py-3">
          No interventions logged yet. Add a date-stamped fix to automatically track before/after lift.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {interventions.map((item) => {
            const impact = computeInterventionImpact(item, reviews, thresholds);
            const deltaCls =
              impact.compoundDelta === null
                ? 'text-[#64726D]'
                : impact.compoundDelta > 0
                ? 'text-[#15803D]'
                : impact.compoundDelta < 0
                ? 'text-[#BE123C]'
                : 'text-[#475550]';

            const isFeedOpen = Boolean(expandedFeeds[item.id]);
            const scopedDated = isFeedOpen
              ? reviews.filter((r) => {
                  if (!r.date) return false;
                  if (item.listingId && item.listingId !== 'all' && r.listingId !== item.listingId) {
                    return false;
                  }
                  return true;
                })
              : [];
            const beforeFeed = isFeedOpen
              ? scopedDated
                  .filter((r) => (r.date ?? '').slice(0, 10) < item.date)
                  .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
                  .slice(0, 3)
              : [];
            const afterFeed = isFeedOpen
              ? scopedDated
                  .filter((r) => (r.date ?? '').slice(0, 10) >= item.date)
                  .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
                  .slice(0, 3)
              : [];

            return (
              <div
                key={item.id}
                className={`rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-4 space-y-3 ${
                  isFeedOpen ? 'md:col-span-2' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#14231F] leading-snug">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#64726D] mt-0.5 font-mono">
                      {item.date} · {item.listingId ? titleMap[item.listingId] ?? item.listingId : 'All listings'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFeed(item.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
                    >
                      {isFeedOpen ? (
                        <>
                          Hide feed
                          <ChevronUp className="w-3 h-3" />
                        </>
                      ) : (
                        <>
                          Compare reviews
                          <ChevronDown className="w-3 h-3" />
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteIntervention(item.id)}
                      aria-label={`Remove intervention ${item.title}`}
                      className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-[#ECEFED]">
                  <div>
                    <p className="text-[10px] uppercase text-[#64726D]">Before ({impact.beforeCount})</p>
                    <p className="font-mono font-semibold text-[#14231F] mt-0.5">
                      {fmtSigned(impact.beforeCompound, 2)}
                    </p>
                    {impact.beforePositivePct !== null && (
                      <p className="font-mono text-[10px] text-[#64726D]">{impact.beforePositivePct}% pos</p>
                    )}
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5 text-[#94ACA3]" />
                    <span className={`font-mono text-sm font-semibold mt-0.5 ${deltaCls}`}>
                      {fmtSigned(impact.compoundDelta, 2)}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-[#64726D]">After ({impact.afterCount})</p>
                    <p className="font-mono font-semibold text-[#14231F] mt-0.5">
                      {fmtSigned(impact.afterCompound, 2)}
                    </p>
                    {impact.afterPositivePct !== null && (
                      <p className="font-mono text-[10px] text-[#64726D]">{impact.afterPositivePct}% pos</p>
                    )}
                  </div>
                </div>

                {item.note && (
                  <p className="text-[11px] text-[#475550] leading-relaxed">
                    {item.note}
                  </p>
                )}

                {isFeedOpen && (
                  <div className="pt-3 border-t border-[#E2E6E3] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
                        Latest before {item.date}
                      </p>
                      {beforeFeed.length === 0 ? (
                        <p className="text-[11px] text-[#64726D] italic">No dated reviews before this date.</p>
                      ) : (
                        beforeFeed.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-md border border-[#E2E6E3] bg-white p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="text-[#64726D] truncate">
                                {(r.date ?? '').slice(0, 10)} · {titleMap[r.listingId] ?? r.listingId}
                              </span>
                              <span
                                className={`font-semibold shrink-0 ${
                                  r.compound >= thresholds.positive
                                    ? 'text-[#15803D]'
                                    : r.compound <= thresholds.negative
                                    ? 'text-[#BE123C]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                {r.compound >= 0 ? `+${r.compound.toFixed(2)}` : r.compound.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#14231F] line-clamp-3 leading-relaxed">
                              {r.comment}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                        First after {item.date}
                      </p>
                      {afterFeed.length === 0 ? (
                        <p className="text-[11px] text-[#64726D] italic">No dated reviews on or after this date yet.</p>
                      ) : (
                        afterFeed.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-md border border-[#CFE0D9] bg-white p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                              <span className="text-[#64726D] truncate">
                                {(r.date ?? '').slice(0, 10)} · {titleMap[r.listingId] ?? r.listingId}
                              </span>
                              <span
                                className={`font-semibold shrink-0 ${
                                  r.compound >= thresholds.positive
                                    ? 'text-[#15803D]'
                                    : r.compound <= thresholds.negative
                                    ? 'text-[#BE123C]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                {r.compound >= 0 ? `+${r.compound.toFixed(2)}` : r.compound.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#14231F] line-clamp-3 leading-relaxed">
                              {r.comment}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

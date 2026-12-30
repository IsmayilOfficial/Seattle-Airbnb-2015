import React, { useMemo, useState } from 'react';
import { Printer, FileCode2, X, ClipboardList } from 'lucide-react';
import {
  AmenityGapMetric,
  ComplaintCluster,
  ListingMetrics,
  SopChecklistItem,
  UrgencySignal,
} from '../types';
import { downloadCleanerDispatchHtml } from '../services/cleanerDispatchExport';

interface CleanerDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  listings: ListingMetrics[];
  coHostRoster: string[];
  sopItems: SopChecklistItem[];
  clusters: ComplaintCluster[];
  amenityGaps: AmenityGapMetric[];
  urgencySignals: UrgencySignal[];
}

export const CleanerDispatchModal: React.FC<CleanerDispatchModalProps> = ({
  isOpen,
  onClose,
  listings,
  coHostRoster,
  sopItems,
  clusters,
  amenityGaps,
  urgencySignals,
}) => {
  const [selectedListingId, setSelectedListingId] = useState(listings[0]?.listingId ?? '');
  const [assignee, setAssignee] = useState(coHostRoster[2] ?? coHostRoster[0] ?? 'Sam (Cleaner)');
  const [turnoverDate, setTurnoverDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priorityNotes, setPriorityNotes] = useState(
    'Please photo-verify bathroom, kitchen counters, bedside white-noise placement, and keypad battery status before guest check-in.'
  );
  const [includeUrgency, setIncludeUrgency] = useState(true);
  const [includeClusters, setIncludeClusters] = useState(true);
  const [includeAmenities, setIncludeAmenities] = useState(true);

  const selectedListing = useMemo(
    () => listings.find((l) => l.listingId === selectedListingId) ?? null,
    [listings, selectedListingId]
  );

  const propertyTitle = selectedListing
    ? selectedListing.title
    : `All Portfolio Properties (${listings.length})`;

  const scopedUrgency = useMemo(
    () =>
      selectedListingId
        ? urgencySignals.filter((u) => u.review.listingId === selectedListingId)
        : urgencySignals,
    [urgencySignals, selectedListingId]
  );

  const scopedClusters = useMemo(
    () =>
      selectedListingId
        ? clusters.filter(
            (c) => c.sampleListingId === selectedListingId || c.count >= 2
          ).slice(0, 4)
        : clusters.slice(0, 5),
    [clusters, selectedListingId]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Printable cleaner turnover dispatch sheet"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E2E6E3] rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6E3] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-4 h-4 text-[#1E5B4C]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Cleaner turnover dispatch sheet
              </h2>
              <p className="text-xs text-[#64726D]">
                Combines SOP checks, complaint work orders, and urgent inspection items into a printable field sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch sheet"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Controls */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E2E6E3] bg-[#FAFBF9] p-5 space-y-4 text-xs no-print">
            <div>
              <label className="block font-semibold text-[#14231F] mb-1">Property scope</label>
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
              >
                <option value="">All properties ({listings.length})</option>
                {listings.map((l) => (
                  <option key={l.listingId} value={l.listingId}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#14231F] mb-1">Assigned cleaner / co-host</label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
              >
                {coHostRoster.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
                <option value="Unassigned">Unassigned</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[#14231F] mb-1">Turnover date</label>
              <input
                type="date"
                value={turnoverDate}
                onChange={(e) => setTurnoverDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F] font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#14231F] mb-1">Host notes</label>
              <textarea
                rows={3}
                value={priorityNotes}
                onChange={(e) => setPriorityNotes(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F] leading-relaxed"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[#E2E6E3]">
              <p className="font-semibold text-[#14231F]">Sections to include</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeUrgency}
                  onChange={(e) => setIncludeUrgency(e.target.checked)}
                />
                <span>Urgent inspection flags ({scopedUrgency.length})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeClusters}
                  onChange={(e) => setIncludeClusters(e.target.checked)}
                />
                <span>Complaint work orders ({scopedClusters.length})</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAmenities}
                  onChange={(e) => setIncludeAmenities(e.target.checked)}
                />
                <span>Amenity spot checks ({Math.min(4, amenityGaps.length)})</span>
              </label>
            </div>
          </div>

          {/* Printable Preview */}
          <div className="lg:col-span-8 p-6 space-y-5 text-xs bg-white">
            <div className="border-b-2 border-[#1E5B4C] pb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <span className="inline-block px-2 py-0.5 rounded bg-[#EBF3F0] border border-[#CFE0D9] text-[10px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                  Cleaner Turnover Dispatch Sheet
                </span>
                <h3 className="font-display text-xl font-semibold text-[#14231F] mt-1">
                  {propertyTitle}
                </h3>
              </div>
              <div className="text-right font-mono text-[11px] text-[#475550]">
                <div>Owner: {assignee}</div>
                <div>Date: {turnoverDate}</div>
              </div>
            </div>

            {priorityNotes.trim() && (
              <div className="p-3 rounded-lg bg-[#FAFBF9] border border-[#E2E6E3]">
                <span className="font-semibold text-[#14231F]">Host priority note:</span>{' '}
                <span className="text-[#475550]">{priorityNotes}</span>
              </div>
            )}

            {includeUrgency && scopedUrgency.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#BE123C]">
                  Urgent Inspection Flags ({scopedUrgency.length})
                </h4>
                <div className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2]/50 divide-y divide-[#FECDD3]/60">
                  {scopedUrgency.slice(0, 4).map((u) => (
                    <div key={u.review.id} className="p-2.5 flex items-start gap-2.5">
                      <span className="w-3.5 h-3.5 rounded border border-[#BE123C] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#14231F]">
                          {u.categoryLabel} · {u.listingTitle}
                        </p>
                        <p className="text-[#475550] mt-0.5">
                          Terms: <span className="font-mono">{u.matchedTerms.join(', ')}</span> — “
                          {u.review.comment.slice(0, 120)}
                          {u.review.comment.length > 120 ? '…' : ''}”
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {includeClusters && scopedClusters.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                  Complaint-Cluster Work Orders ({scopedClusters.length})
                </h4>
                <div className="rounded-lg border border-[#E2E6E3] divide-y divide-[#ECEFED]">
                  {scopedClusters.map((c) => (
                    <div key={c.id} className="p-2.5 flex items-start gap-2.5">
                      <span className="w-3.5 h-3.5 rounded border border-[#1E5B4C] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#14231F]">
                          {c.label} (“{c.phrase}”) · {c.count} mentions
                        </p>
                        <p className="text-[#64726D] mt-0.5 line-clamp-2">
                          Inspect &amp; photo-log: “{c.sampleComment}”
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                Turnover SOP Checklist ({sopItems.length})
              </h4>
              <div className="rounded-lg border border-[#E2E6E3] divide-y divide-[#ECEFED]">
                {sopItems.length === 0 ? (
                  <p className="p-3 text-[#64726D]">No SOP items configured yet.</p>
                ) : (
                  sopItems.map((s) => (
                    <div key={s.id} className="p-2.5 flex items-center justify-between gap-3">
                      <span className="flex items-start gap-2.5 text-[#14231F]">
                        <span className="w-3.5 h-3.5 rounded border border-[#1E5B4C] mt-0.5 shrink-0" />
                        <span className="font-medium">{s.title}</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#64726D] shrink-0">
                        {s.frequency}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {includeAmenities && amenityGaps.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                  Amenity Spot Checks
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {amenityGaps.slice(0, 4).map((g) => (
                    <div
                      key={g.key}
                      className="p-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] flex items-start gap-2"
                    >
                      <span className="w-3.5 h-3.5 rounded border border-[#1E5B4C] mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-[#14231F]">{g.label}</p>
                        <p className="text-[11px] text-[#64726D]">
                          {g.negativeCount} critical mentions ({g.negativePct}% neg)
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E6E3] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#E2E6E3] text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            Close
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCleanerDispatchHtml({
                  propertyTitle,
                  assignee,
                  turnoverDate,
                  priorityNotes,
                  sopItems,
                  clusters: includeClusters ? scopedClusters : [],
                  amenityGaps: includeAmenities ? amenityGaps : [],
                  urgencySignals: includeUrgency ? scopedUrgency : [],
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white text-xs font-medium text-[#14231F] cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#1E5B4C]" />
              Download HTML sheet
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

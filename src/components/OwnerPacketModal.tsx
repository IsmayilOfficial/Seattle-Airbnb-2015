import React, { useMemo, useState } from 'react';
import { FileCode2, Printer, X, FileCheck2 } from 'lucide-react';
import {
  ListingMetrics,
  RevenueRiskListing,
  ReviewRecord,
  SentimentThresholds,
  SopChecklistItem,
  TopicDefinition,
} from '../types';
import { buildListingScorecard, attachScorecardBaselines } from '../services/textAnalytics';
import { computeListingActionChecklist } from '../services/portfolioEngine';
import { downloadOwnerPacketHtml, OwnerPacketPayload } from '../services/ownerPacketExport';

interface OwnerPacketModalProps {
  isOpen: boolean;
  onClose: () => void;
  listings: ListingMetrics[];
  reviews: ReviewRecord[];
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
  riskListings: RevenueRiskListing[];
  sopItems: SopChecklistItem[];
  listingTitleMap: Record<string, string>;
  datasetLabel: string;
}

export const OwnerPacketModal: React.FC<OwnerPacketModalProps> = ({
  isOpen,
  onClose,
  listings,
  reviews,
  topicDefinitions,
  thresholds,
  riskListings,
  sopItems,
  listingTitleMap,
  datasetLabel,
}) => {
  const [selectedListingId, setSelectedListingId] = useState<string>(
    listings[0]?.listingId ?? ''
  );
  const [periodLabel, setPeriodLabel] = useState('Monthly Owner Summary');
  const [ownerGreeting, setOwnerGreeting] = useState(
    'Here is your monthly property health, guest sentiment, and Superhost readiness packet with completed action items and priority next steps.'
  );
  const [includeWinsAndFixes, setIncludeWinsAndFixes] = useState(true);
  const [includeFinancialRisk, setIncludeFinancialRisk] = useState(true);
  const [includeSopProgress, setIncludeSopProgress] = useState(true);
  const [includeQuotes, setIncludeQuotes] = useState(true);

  const packetPayload = useMemo<OwnerPacketPayload>(() => {
    const isPortfolio = !selectedListingId;
    const scopedReviews = isPortfolio
      ? reviews
      : reviews.filter((r) => r.listingId === selectedListingId);
    const targetListing = isPortfolio
      ? listings[0] ?? null
      : listings.find((l) => l.listingId === selectedListingId) ?? null;

    const total = scopedReviews.length;
    const avgCompound =
      total > 0 ? scopedReviews.reduce((s, r) => s + r.compound, 0) / total : 0;
    const pos = scopedReviews.filter((r) => r.sentiment === 'positive').length;
    const neg = scopedReviews.filter((r) => r.sentiment === 'negative').length;
    const rated = scopedReviews.filter((r) => typeof r.rating === 'number');
    const avgRating =
      rated.length > 0
        ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length
        : null;

    const scorecard = targetListing
      ? attachScorecardBaselines(
          buildListingScorecard(
            targetListing,
            isPortfolio
              ? reviews.filter((r) => r.listingId === targetListing.listingId)
              : scopedReviews,
            topicDefinitions,
            thresholds
          ),
          [],
          {
            total: reviews.length,
            positiveCount: 0,
            neutralCount: 0,
            negativeCount: 0,
            positivePct: 0,
            neutralPct: 0,
            negativePct: 0,
            avgCompound,
            avgRating,
            ratedCount: rated.length,
            avgPos: 0,
            avgNeu: 0,
            avgNeg: 0,
            topListings: [],
          },
          listings
        )
      : null;

    const scopedRisk = isPortfolio
      ? riskListings
      : riskListings.filter((r) => r.listingId === selectedListingId);

    const highlightedQuotes = [...scopedReviews].sort((a, b) => a.compound - b.compound);
    const topPos = [...scopedReviews].sort((a, b) => b.compound - a.compound).slice(0, 2);
    const mixQuotes = [...topPos, ...highlightedQuotes.slice(0, 2)].filter(
      (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
    );

    const checklist = targetListing
      ? computeListingActionChecklist(targetListing, topicDefinitions, thresholds)
      : null;

    return {
      ownerGreeting,
      periodLabel,
      scopeTitle: isPortfolio
        ? datasetLabel
        : listingTitleMap[selectedListingId] ?? selectedListingId,
      avgCompound,
      positivePct: total > 0 ? Math.round((pos / total) * 100) : 0,
      negativePct: total > 0 ? Math.round((neg / total) * 100) : 0,
      avgRating,
      reviewCount: total,
      scorecard,
      checklist,
      riskListings: scopedRisk,
      topListings: listings.slice(0, 5),
      sopItems,
      highlightedQuotes: mixQuotes,
      listingTitleMap,
      includeFinancialRisk,
      includeWinsAndFixes,
      includeSopProgress,
      includeQuotes,
    };
  }, [
    selectedListingId,
    reviews,
    listings,
    topicDefinitions,
    thresholds,
    riskListings,
    sopItems,
    ownerGreeting,
    periodLabel,
    datasetLabel,
    listingTitleMap,
    includeFinancialRisk,
    includeWinsAndFixes,
    includeSopProgress,
    includeQuotes,
  ]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 print-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Property Owner Summary Packet Generator"
    >
      <div className="bg-white border border-[#E2E6E3] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden print-only-report">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E2E6E3] flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-4 h-4 text-[#1E5B4C]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Monthly Property Owner Packet
              </h2>
              <p className="text-xs text-[#64726D]">
                Generate a tailored HTML or print-ready PDF summary packet for any listing or portfolio.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close owner packet modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Configuration controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAFBF9] border border-[#E2E6E3] rounded-xl p-4 no-print">
            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-[#14231F] mb-1">Property scope</label>
                <select
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
                >
                  <option value="">All portfolio listings ({listings.length})</option>
                  {listings.map((l) => (
                    <option key={l.listingId} value={l.listingId}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#14231F] mb-1">Reporting period</label>
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
                />
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-semibold text-[#14231F] mb-1">Owner intro note</label>
                <textarea
                  rows={2}
                  value={ownerGreeting}
                  onChange={(e) => setOwnerGreeting(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E6E3] text-[#14231F]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="inline-flex items-center gap-1.5 text-[#14231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeWinsAndFixes}
                    onChange={(e) => setIncludeWinsAndFixes(e.target.checked)}
                    className="accent-[#1E5B4C]"
                  />
                  Top wins &amp; fixes
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#14231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFinancialRisk}
                    onChange={(e) => setIncludeFinancialRisk(e.target.checked)}
                    className="accent-[#1E5B4C]"
                  />
                  Superhost &amp; risk
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#14231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSopProgress}
                    onChange={(e) => setIncludeSopProgress(e.target.checked)}
                    className="accent-[#1E5B4C]"
                  />
                  Turnover SOP checklist
                </label>
                <label className="inline-flex items-center gap-1.5 text-[#14231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeQuotes}
                    onChange={(e) => setIncludeQuotes(e.target.checked)}
                    className="accent-[#1E5B4C]"
                  />
                  Guest quotes
                </label>
              </div>
            </div>
          </div>

          {/* Live Packet Preview */}
          <div className="border border-[#E2E6E3] rounded-xl overflow-hidden bg-white">
            <div className="bg-[#14231F] text-white px-6 py-5">
              <h3 className="font-display text-xl font-semibold">
                {packetPayload.scopeTitle} · Property Owner Report
              </h3>
              <p className="text-xs text-[#C5D6CF] mt-0.5">{packetPayload.periodLabel}</p>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {packetPayload.ownerGreeting.trim() && (
                <p className="text-sm text-[#475550] leading-relaxed bg-[#FAFBF9] border border-[#E2E6E3] rounded-lg p-3.5">
                  {packetPayload.ownerGreeting}
                </p>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg border border-[#E2E6E3]">
                  <p className="text-[10px] uppercase text-[#64726D]">Reviews</p>
                  <p className="font-mono text-lg font-semibold text-[#14231F] mt-0.5">
                    {packetPayload.reviewCount}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#E2E6E3]">
                  <p className="text-[10px] uppercase text-[#64726D]">Mean sentiment</p>
                  <p className="font-mono text-lg font-semibold text-[#14231F] mt-0.5">
                    {packetPayload.avgCompound >= 0 ? '+' : ''}
                    {packetPayload.avgCompound.toFixed(3)}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#E2E6E3]">
                  <p className="text-[10px] uppercase text-[#64726D]">Positive share</p>
                  <p className="font-mono text-lg font-semibold text-[#15803D] mt-0.5">
                    {packetPayload.positivePct}%
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-[#E2E6E3]">
                  <p className="text-[10px] uppercase text-[#64726D]">Avg rating</p>
                  <p className="font-mono text-lg font-semibold text-[#14231F] mt-0.5">
                    {packetPayload.avgRating !== null
                      ? `${packetPayload.avgRating.toFixed(2)}★`
                      : '—'}
                  </p>
                </div>
              </div>

              {includeWinsAndFixes && packetPayload.checklist && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3]/40 p-3.5 space-y-2">
                    <h4 className="font-semibold text-[#15803D]">Top Wins</h4>
                    <ul className="space-y-1.5 text-[#14231F]">
                      {packetPayload.checklist.wins.map((w) => (
                        <li key={w.id}>
                          <strong>{w.title}</strong> — <span className="text-[#475550]">{w.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB]/40 p-3.5 space-y-2">
                    <h4 className="font-semibold text-[#B45309]">Priority Fixes</h4>
                    <ul className="space-y-1.5 text-[#14231F]">
                      {packetPayload.checklist.fixes.map((f) => (
                        <li key={f.id}>
                          <strong>{f.title}</strong> — <span className="text-[#475550]">{f.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {includeFinancialRisk && (
                <div className="rounded-lg border border-[#E2E6E3] p-3.5 space-y-2">
                  <h4 className="font-semibold text-[#14231F]">Superhost &amp; Revenue Exposure</h4>
                  {packetPayload.riskListings.length === 0 ? (
                    <p className="text-[#15803D] font-medium">
                      No revenue exposure flagged under current thresholds.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#ECEFED]">
                      {packetPayload.riskListings.slice(0, 5).map((r) => (
                        <div key={r.listingId} className="py-1.5 flex items-center justify-between">
                          <span className="font-medium text-[#14231F]">{r.title}</span>
                          <span className="font-mono text-[#BE123C] font-semibold">
                            -${r.monthlyRevenueAtRisk.toLocaleString()}/mo
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {includeSopProgress && packetPayload.sopItems.length > 0 && (
                <div className="rounded-lg border border-[#E2E6E3] p-3.5 space-y-2">
                  <h4 className="font-semibold text-[#14231F]">
                    Turnover SOP Checklist ({packetPayload.sopItems.filter((i) => i.completed).length}/
                    {packetPayload.sopItems.length} completed)
                  </h4>
                  <ul className="space-y-1 text-[#475550]">
                    {packetPayload.sopItems.slice(0, 5).map((i) => (
                      <li key={i.id}>
                        {i.completed ? '☑' : '☐'} {i.title}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {includeQuotes && packetPayload.highlightedQuotes.length > 0 && (
                <div className="rounded-lg border border-[#E2E6E3] p-3.5 space-y-2">
                  <h4 className="font-semibold text-[#14231F]">Selected Guest Feedback</h4>
                  <div className="space-y-2">
                    {packetPayload.highlightedQuotes.map((q) => (
                      <blockquote
                        key={q.id}
                        className="border-l-2 border-[#1E5B4C] pl-3 py-1 bg-[#FAFBF9] text-[#475550]"
                      >
                        “{q.comment}”
                      </blockquote>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-[#E2E6E3] bg-[#FAFBFA] flex flex-wrap items-center justify-end gap-2.5 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#E2E6E3] bg-white text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#1E5B4C]" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={() => downloadOwnerPacketHtml(packetPayload)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-semibold cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Download HTML packet
          </button>
        </div>
      </div>
    </div>
  );
};

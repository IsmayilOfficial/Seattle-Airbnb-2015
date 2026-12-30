import React, { useMemo } from 'react';
import { X, Pin, ClipboardCheck, GitCompare, Filter, ArrowUpRight } from 'lucide-react';
import {
  ListingMetrics,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
} from '../types';
import { computeAspectSentiments } from '../services/insightsEngine';

interface ListingDetailDrawerProps {
  listing: ListingMetrics | null;
  reviews: ReviewRecord[];
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
  isPinned: boolean;
  onClose: () => void;
  onTogglePin: (listingId: string) => void;
  onOpenScorecard: (listingId: string) => void;
  onCompareListing: (listingId: string) => void;
  onFilterToListing: (listingId: string) => void;
}

export const ListingDetailDrawer: React.FC<ListingDetailDrawerProps> = ({
  listing,
  reviews,
  topicDefinitions,
  thresholds,
  isPinned,
  onClose,
  onTogglePin,
  onOpenScorecard,
  onCompareListing,
  onFilterToListing,
}) => {
  const listingReviews = useMemo(() => {
    if (!listing) return [];
    return reviews.filter((r) => r.listingId === listing.listingId);
  }, [listing, reviews]);

  const aspectRollup = useMemo(() => {
    if (!listing || listingReviews.length === 0) return [];
    const map = new Map<string, { label: string; sum: number; count: number }>();
    for (const r of listingReviews) {
      const aspects = computeAspectSentiments(r.comment, topicDefinitions, thresholds);
      for (const a of aspects) {
        const cur = map.get(a.topicKey) ?? { label: a.label, sum: 0, count: 0 };
        cur.sum += a.compound;
        cur.count += 1;
        map.set(a.topicKey, cur);
      }
    }
    return Array.from(map.entries())
      .map(([key, v]) => ({
        key,
        label: v.label,
        avg: Number((v.sum / v.count).toFixed(3)),
        count: v.count,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [listing, listingReviews, topicDefinitions, thresholds]);

  if (!listing) return null;

  const recentReviews = [...listingReviews]
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, 6);

  const scoreTone =
    listing.avgCompound >= thresholds.positive
      ? 'text-[#15803D]'
      : listing.avgCompound <= thresholds.negative
      ? 'text-[#BE123C]'
      : 'text-[#14231F]';

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14231F]/30 backdrop-blur-[2px] no-print">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`${listing.title} details`}
        className="w-full max-w-md bg-white border-l border-[#E2E6E3] h-full overflow-y-auto p-6 flex flex-col shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E6E3]">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[#1E5B4C] font-semibold">
              Quick drill-down
            </p>
            <h2 className="font-display text-xl font-semibold text-[#14231F] leading-snug mt-0.5">
              {listing.title}
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              {[
                listing.neighborhood,
                listing.roomType,
                listing.nightlyPrice ? `$${listing.nightlyPrice}/night` : null,
                listing.hostName ? `Host: ${listing.hostName}` : null,
              ]
                .filter(Boolean)
                .join(' · ') || listing.listingId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action buttons */}
        <div className="py-3 border-b border-[#ECEFED] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onTogglePin(listing.listingId)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
              isPinned
                ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
            }`}
          >
            <Pin className="w-3.5 h-3.5" />
            {isPinned ? 'Pinned' : 'Pin listing'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenScorecard(listing.listingId);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Scorecard
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onCompareListing(listing.listingId);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onFilterToListing(listing.listingId);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            View reviews
          </button>
        </div>

        {/* KPI grid */}
        <div className="py-4 grid grid-cols-2 gap-3 border-b border-[#ECEFED]">
          <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-3">
            <p className="text-[11px] text-[#64726D]">Mean sentiment</p>
            <p className={`font-mono text-2xl font-semibold tabular-nums mt-0.5 ${scoreTone}`}>
              {listing.avgCompound > 0
                ? `+${listing.avgCompound.toFixed(3)}`
                : listing.avgCompound.toFixed(3)}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-3">
            <p className="text-[11px] text-[#64726D]">Average rating</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#14231F] mt-0.5">
              {listing.avgRating !== null ? `${listing.avgRating.toFixed(2)}★` : '—'}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-3">
            <p className="text-[11px] text-[#64726D]">Reviews</p>
            <p className="font-mono text-xl font-semibold tabular-nums text-[#14231F] mt-0.5">
              {listing.reviewCount}
            </p>
          </div>
          <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-3">
            <p className="text-[11px] text-[#64726D]">Sentiment split</p>
            <p className="font-mono text-xs font-semibold tabular-nums mt-1.5">
              <span className="text-[#15803D]">{listing.positivePct}%</span> ·{' '}
              <span className="text-[#B45309]">{listing.neutralPct}%</span> ·{' '}
              <span className="text-[#BE123C]">{listing.negativePct}%</span>
            </p>
          </div>
        </div>

        {/* Aspect sentiment rollup */}
        {aspectRollup.length > 0 && (
          <div className="py-4 border-b border-[#ECEFED] space-y-2.5">
            <h3 className="text-xs font-semibold text-[#14231F]">
              Aspect sentiment (sentence-level)
            </h3>
            <div className="space-y-2">
              {aspectRollup.map((a) => {
                const isPos = a.avg >= 0;
                const widthPct = Math.min(100, Math.round(Math.abs(a.avg) * 100));
                return (
                  <div key={a.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                    <span className="col-span-4 text-[#14231F] font-medium truncate">
                      {a.label} ({a.count})
                    </span>
                    <div className="col-span-5 flex items-center h-2">
                      <div className="w-1/2 flex justify-end pr-px">
                        {!isPos && (
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-1.5 rounded-l bg-[#BE123C]"
                          />
                        )}
                      </div>
                      <div className="w-px h-2.5 bg-[#CBD3CE] shrink-0" />
                      <div className="w-1/2 flex justify-start pl-px">
                        {isPos && (
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-1.5 rounded-r bg-[#15803D]"
                          />
                        )}
                      </div>
                    </div>
                    <span
                      className={`col-span-3 text-right font-mono tabular-nums ${
                        isPos ? 'text-[#15803D]' : 'text-[#BE123C]'
                      }`}
                    >
                      {a.avg > 0 ? `+${a.avg.toFixed(2)}` : a.avg.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent reviews */}
        <div className="py-4 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#14231F]">Recent reviews</h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFilterToListing(listing.listingId);
              }}
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              See all <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-2.5">
            {recentReviews.map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64726D]">
                  <span>
                    {r.reviewerName || 'Guest'} · {r.date ?? 'undated'}
                    {r.rating ? ` · ${r.rating}★` : ''}
                  </span>
                  <span
                    className={`font-semibold ${
                      r.sentiment === 'positive'
                        ? 'text-[#15803D]'
                        : r.sentiment === 'negative'
                        ? 'text-[#BE123C]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {r.compound > 0 ? `+${r.compound.toFixed(2)}` : r.compound.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-[#14231F] leading-relaxed">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

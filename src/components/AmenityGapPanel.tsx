import React, { useState } from 'react';
import { Wifi, AlertTriangle, ArrowRight, Eye } from 'lucide-react';
import { AmenityGapMetric, ReviewRecord } from '../types';

interface AmenityGapPanelProps {
  gaps: AmenityGapMetric[];
  onFilterAmenityQuery: (searchQuery: string) => void;
  onInspectListing: (listingId: string) => void;
  onInspectReview: (review: ReviewRecord) => void;
}

export const AmenityGapPanel: React.FC<AmenityGapPanelProps> = ({
  gaps,
  onFilterAmenityQuery,
  onInspectListing,
  onInspectReview,
}) => {
  const [showOnlyGaps, setShowOnlyGaps] = useState(true);

  if (gaps.length === 0) return null;

  const visible = showOnlyGaps ? gaps.filter((g) => g.negativeCount > 0 || g.severity !== 'low') : gaps;
  const displayed = visible.length > 0 ? visible : gaps;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Wifi className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Amenity expectation gap detector
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Surfaces recurring misses around Wi-Fi, parking, HVAC/climate, acoustic noise, plumbing, and entry access.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowOnlyGaps((v) => !v)}
          className="px-2.5 py-1 rounded-md border border-[#E2E6E3] hover:border-[#1E5B4C] bg-[#FAFBF9] text-[11px] font-medium text-[#475550] cursor-pointer shrink-0"
        >
          {showOnlyGaps ? `Show all amenities (${gaps.length})` : 'Focus flagged gaps'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {displayed.map((gap) => {
          const badgeCls =
            gap.severity === 'high'
              ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
              : gap.severity === 'medium'
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
              : 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]';
          const badgeLabel =
            gap.severity === 'high'
              ? 'High gap'
              : gap.severity === 'medium'
              ? 'Watch'
              : 'On target';

          return (
            <div
              key={gap.key}
              className="rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#14231F]">{gap.label}</h3>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold shrink-0 ${badgeCls}`}
                  >
                    {badgeLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#64726D] font-mono">
                  <span>{gap.mentionCount} mentions</span>
                  <span className={gap.negativeCount > 0 ? 'text-[#BE123C] font-semibold' : ''}>
                    {gap.negativeCount} critical ({gap.negativePct}%)
                  </span>
                </div>

                {gap.affectedListings.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {gap.affectedListings.slice(0, 2).map((l) => (
                      <button
                        key={l.listingId}
                        type="button"
                        onClick={() => onInspectListing(l.listingId)}
                        className="px-1.5 py-0.5 rounded bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[10px] text-[#475550] truncate max-w-[140px] cursor-pointer"
                        title={`${l.title}: ${l.negativeCount} critical mentions`}
                      >
                        {l.title} ({l.negativeCount})
                      </button>
                    ))}
                  </div>
                )}

                {gap.sampleReview && (
                  <button
                    type="button"
                    onClick={() => gap.sampleReview && onInspectReview(gap.sampleReview)}
                    className="w-full text-left p-2 rounded-lg bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] text-[#475550] cursor-pointer transition-colors group"
                  >
                    <span className="flex items-center justify-between text-[10px] font-semibold text-[#64726D] mb-0.5">
                      <span className="inline-flex items-center gap-1">
                        {gap.severity === 'high' && <AlertTriangle className="w-3 h-3 text-[#BE123C]" />}
                        Lowest-scored quote
                      </span>
                      <Eye className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                    </span>
                    <span className="line-clamp-2 leading-relaxed">
                      “{gap.sampleReview.comment}”
                    </span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onFilterAmenityQuery(gap.searchQuery)}
                className="inline-flex items-center justify-between text-[11px] font-semibold text-[#1E5B4C] hover:underline cursor-pointer pt-1 border-t border-[#E2E6E3]"
              >
                <span>Filter matching reviews</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

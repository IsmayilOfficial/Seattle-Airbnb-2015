import React from 'react';
import { Pin, X, GitCompare } from 'lucide-react';
import { ListingMetrics, SentimentThresholds } from '../types';

interface PinnedListingTrayProps {
  pinnedListings: ListingMetrics[];
  thresholds: SentimentThresholds;
  onUnpin: (listingId: string) => void;
  onClearAll: () => void;
  onOpenDetail: (listingId: string) => void;
  onComparePinned: (listingIds: string[]) => void;
}

export const PinnedListingTray: React.FC<PinnedListingTrayProps> = ({
  pinnedListings,
  thresholds,
  onUnpin,
  onClearAll,
  onOpenDetail,
  onComparePinned,
}) => {
  if (pinnedListings.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[95vw] w-fit no-print">
      <div className="bg-[#14231F] text-white rounded-xl shadow-2xl border border-[#2A403A] px-3.5 py-2.5 flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#B7CBC3] whitespace-nowrap pr-1">
          <Pin className="w-3.5 h-3.5 text-[#5EEAD4]" />
          Pinned ({pinnedListings.length}/3)
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {pinnedListings.map((l) => {
            const scoreCls =
              l.avgCompound >= thresholds.positive
                ? 'text-[#86EFAC]'
                : l.avgCompound <= thresholds.negative
                ? 'text-[#FDA4AF]'
                : 'text-[#FCD34D]';
            return (
              <div
                key={l.listingId}
                className="inline-flex items-center gap-1.5 bg-[#1F352F] border border-[#325148] rounded-lg px-2.5 py-1 text-xs"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(l.listingId)}
                  className="max-w-[140px] truncate font-medium text-white hover:underline cursor-pointer"
                  title={`Open quick view for ${l.title}`}
                >
                  {l.title}
                </button>
                <span className={`font-mono text-[11px] tabular-nums ${scoreCls}`}>
                  {l.avgCompound > 0 ? `+${l.avgCompound.toFixed(2)}` : l.avgCompound.toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => onUnpin(l.listingId)}
                  aria-label={`Unpin ${l.title}`}
                  className="text-[#94ACA3] hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pl-1 border-l border-[#2A403A]">
          <button
            type="button"
            disabled={pinnedListings.length < 2}
            onClick={() => onComparePinned(pinnedListings.map((l) => l.listingId))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#246E5C] disabled:opacity-45 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
            title={
              pinnedListings.length < 2
                ? 'Pin at least 2 listings to compare'
                : 'Compare pinned listings side by side'
            }
          >
            <GitCompare className="w-3.5 h-3.5" />
            Compare
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="text-[11px] text-[#94ACA3] hover:text-white cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
};

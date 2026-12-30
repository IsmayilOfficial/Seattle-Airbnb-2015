import React from 'react';
import { MismatchReview, ReviewRecord } from '../types';

interface MismatchDetectorProps {
  mismatches: MismatchReview[];
  listingTitleMap: Record<string, string>;
  activeMismatchOnly: boolean;
  onToggleMismatchFilter: () => void;
  onSelectReviewListing: (listingId: string) => void;
  onInspectReview?: (review: ReviewRecord) => void;
}

export const MismatchDetector: React.FC<MismatchDetectorProps> = ({
  mismatches,
  listingTitleMap,
  activeMismatchOnly,
  onToggleMismatchFilter,
  onSelectReviewListing,
  onInspectReview,
}) => {
  const preview = mismatches.slice(0, 4);

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E2E6E3]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Rating vs. text mismatches
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Flags reviews where star rating diverges sharply from VADER text sentiment.
          </p>
        </div>

        {mismatches.length > 0 && (
          <button
            type="button"
            onClick={onToggleMismatchFilter}
            className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeMismatchOnly
              ? 'Show all reviews'
              : `Filter all ${mismatches.length} flagged`}
          </button>
        )}
      </div>

      {preview.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#64726D] flex-1 flex items-center justify-center">
          No rating-to-sentiment mismatches detected under the current thresholds.
        </div>
      ) : (
        <div className="divide-y divide-[#ECEFED] flex-1">
          {preview.map((item) => {
            const { review, mismatchType, gap } = item;
            const isHighStarLowText = mismatchType === 'rating_high_text_low';
            const scoreStr =
              review.compound > 0
                ? `+${review.compound.toFixed(3)}`
                : review.compound.toFixed(3);

            return (
              <div key={review.id} className="py-3.5 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onSelectReviewListing(review.listingId)}
                    className="font-semibold text-[#14231F] hover:text-[#1E5B4C] cursor-pointer text-left truncate max-w-[230px]"
                  >
                    {listingTitleMap[review.listingId] ?? review.listingId}
                  </button>
                  <span className="font-mono text-[11px] tabular-nums shrink-0">
                    <span className="text-[#475550]">{review.rating?.toFixed(1)}★</span>
                    {' vs '}
                    <span className={review.compound < 0 ? 'text-[#BE123C]' : 'text-[#15803D]'}>
                      {scoreStr}
                    </span>
                    {' · '}
                    <span className="text-[#B45309]">gap {gap.toFixed(2)}</span>
                  </span>
                </div>
                <p className="text-[11px] text-[#64726D]">
                  {isHighStarLowText
                    ? 'Generous star rating with hesitant or critical wording'
                    : 'Low star rating despite positive phrasing'}
                </p>
                <p className="text-xs text-[#475550] leading-relaxed line-clamp-2">
                  “{review.comment}”
                </p>
                {onInspectReview && (
                  <button
                    type="button"
                    onClick={() => onInspectReview(review)}
                    className="text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                  >
                    Quick inspect →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

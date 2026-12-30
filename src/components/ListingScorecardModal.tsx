import React, { useMemo } from 'react';
import { X, CheckCircle2, AlertTriangle, Printer, Sparkles, Wrench } from 'lucide-react';
import { ListingScorecard, SentimentThresholds, TopicDefinition } from '../types';
import { computeListingActionChecklist } from '../services/portfolioEngine';

interface ListingScorecardModalProps {
  scorecard: ListingScorecard | null;
  onClose: () => void;
  thresholds: SentimentThresholds;
  topicDefinitions?: TopicDefinition[];
  onFilterReviews: (listingId: string) => void;
  onCompareListing: (listingId: string) => void;
}

export const ListingScorecardModal: React.FC<ListingScorecardModalProps> = ({
  scorecard,
  onClose,
  thresholds,
  topicDefinitions = [],
  onFilterReviews,
  onCompareListing,
}) => {
  const checklist = useMemo(() => {
    if (!scorecard) return null;
    return computeListingActionChecklist(scorecard.listing, topicDefinitions, thresholds);
  }, [scorecard, topicDefinitions, thresholds]);

  if (!scorecard) return null;

  const { listing, grade, scoreOutOf100, strengths, watchouts, topPhrases } = scorecard;
  const formatSigned = (n: number) => (n > 0 ? `+${n.toFixed(3)}` : n.toFixed(3));

  const gradeColor =
    grade.startsWith('A')
      ? 'text-[#15803D] bg-[#ECFDF3] border-[#BBF7D0]'
      : grade.startsWith('B')
      ? 'text-[#1E5B4C] bg-[#EBF3F0] border-[#CFE0D9]'
      : 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] print-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Scorecard for ${listing.title}`}
        className="bg-white border border-[#E2E6E3] rounded-xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden print-only-report"
      >
        <div className="p-6 pb-4 border-b border-[#E2E6E3] flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center shrink-0 ${gradeColor}`}
            >
              <span className="font-display text-2xl font-bold leading-none">{grade}</span>
              <span className="font-mono text-[10px] mt-0.5 tabular-nums">{scoreOutOf100}/100</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold text-[#14231F] leading-tight">
                {listing.title}
              </h2>
              <p className="text-xs text-[#64726D] mt-1">
                {[
                  listing.neighborhood,
                  listing.roomType,
                  listing.hostName ? `Host: ${listing.hostName}` : null,
                  listing.nightlyPrice ? `$${listing.nightlyPrice}/nt` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scorecard"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer shrink-0 no-print"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Numeric strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 border-y border-[#E2E6E3]">
            <div>
              <p className="text-[11px] text-[#64726D]">Mean sentiment</p>
              <p
                className={`text-xl font-semibold font-mono mt-0.5 tabular-nums ${
                  listing.avgCompound > thresholds.positive
                    ? 'text-[#15803D]'
                    : listing.avgCompound < thresholds.negative
                    ? 'text-[#BE123C]'
                    : 'text-[#14231F]'
                }`}
              >
                {formatSigned(listing.avgCompound)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#64726D]">Avg rating</p>
              <p className="text-xl font-semibold font-mono mt-0.5 text-[#14231F] tabular-nums">
                {listing.avgRating !== null ? listing.avgRating.toFixed(2) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#64726D]">Positive share</p>
              <p className="text-xl font-semibold font-mono mt-0.5 text-[#15803D] tabular-nums">
                {listing.positivePct}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#64726D]">Reviews</p>
              <p className="text-xl font-semibold font-mono mt-0.5 text-[#14231F] tabular-nums">
                {listing.reviewCount}
              </p>
            </div>
          </div>

          {/* Neighborhood vs City baseline deltas */}
          {scorecard.baselines && (
            <div className="rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] p-3.5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
                Baseline comparison · vs. {scorecard.baselines.neighborhoodName} &amp; city avg
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <p className="text-[11px] font-sans text-[#64726D]">Sentiment delta</p>
                  <p className="mt-0.5 text-[#14231F]">
                    {scorecard.baselines.hoodSentimentDelta !== null && (
                      <span
                        className={
                          scorecard.baselines.hoodSentimentDelta >= 0
                            ? 'text-[#15803D] font-semibold'
                            : 'text-[#BE123C] font-semibold'
                        }
                      >
                        {formatSigned(scorecard.baselines.hoodSentimentDelta)} hood
                      </span>
                    )}
                    {scorecard.baselines.hoodSentimentDelta !== null && ' · '}
                    <span
                      className={
                        scorecard.baselines.citySentimentDelta >= 0
                          ? 'text-[#15803D] font-semibold'
                          : 'text-[#BE123C] font-semibold'
                      }
                    >
                      {formatSigned(scorecard.baselines.citySentimentDelta)} city
                    </span>
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-sans text-[#64726D]">Rating delta</p>
                  <p className="mt-0.5 text-[#14231F]">
                    {scorecard.baselines.hoodRatingDelta !== null ? (
                      <span
                        className={
                          scorecard.baselines.hoodRatingDelta >= 0
                            ? 'text-[#15803D] font-semibold'
                            : 'text-[#BE123C] font-semibold'
                        }
                      >
                        {scorecard.baselines.hoodRatingDelta > 0
                          ? `+${scorecard.baselines.hoodRatingDelta.toFixed(2)}`
                          : scorecard.baselines.hoodRatingDelta.toFixed(2)}★ hood
                      </span>
                    ) : (
                      '—'
                    )}
                    {scorecard.baselines.cityRatingDelta !== null && (
                      <>
                        {' · '}
                        <span
                          className={
                            scorecard.baselines.cityRatingDelta >= 0
                              ? 'text-[#15803D] font-semibold'
                              : 'text-[#BE123C] font-semibold'
                          }
                        >
                          {scorecard.baselines.cityRatingDelta > 0
                            ? `+${scorecard.baselines.cityRatingDelta.toFixed(2)}`
                            : scorecard.baselines.cityRatingDelta.toFixed(2)}★ city
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-sans text-[#64726D]">Price delta</p>
                  <p className="mt-0.5 text-[#14231F]">
                    {scorecard.baselines.hoodPriceDelta !== null ? (
                      <span>
                        {scorecard.baselines.hoodPriceDelta > 0
                          ? `+$${scorecard.baselines.hoodPriceDelta}`
                          : scorecard.baselines.hoodPriceDelta < 0
                          ? `-$${Math.abs(scorecard.baselines.hoodPriceDelta)}`
                          : '$0'}{' '}
                        hood
                      </span>
                    ) : (
                      '—'
                    )}
                    {scorecard.baselines.cityPriceDelta !== null && (
                      <>
                        {' · '}
                        <span>
                          {scorecard.baselines.cityPriceDelta > 0
                            ? `+$${scorecard.baselines.cityPriceDelta}`
                            : scorecard.baselines.cityPriceDelta < 0
                            ? `-$${Math.abs(scorecard.baselines.cityPriceDelta)}`
                            : '$0'}{' '}
                          city
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Automated Top 3 Wins & Top 3 Fixes action checklist */}
          {checklist && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E6E3]">
              <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3]/55 p-3.5 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Top 3 wins to promote
                </h3>
                <ul className="space-y-2 text-xs">
                  {checklist.wins.map((item) => (
                    <li key={item.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#14231F]">{item.title}</span>
                        {item.metric && (
                          <span className="font-mono text-[10px] font-semibold text-[#15803D] shrink-0">
                            {item.metric}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#475550] leading-snug">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB]/65 p-3.5 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#B45309] inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  Top 3 fixes checklist
                </h3>
                <ul className="space-y-2 text-xs">
                  {checklist.fixes.map((item) => (
                    <li key={item.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#14231F]">{item.title}</span>
                        {item.metric && (
                          <span
                            className={`font-mono text-[10px] font-semibold shrink-0 ${
                              item.priority === 'high' ? 'text-[#BE123C]' : 'text-[#B45309]'
                            }`}
                          >
                            {item.metric}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#475550] leading-snug">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Strengths & Watchouts */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Strengths
              </h3>
              <ul className="space-y-2 text-xs text-[#475550] leading-relaxed">
                {strengths.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[#B45309] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Watchouts
              </h3>
              <ul className="space-y-2 text-xs text-[#475550] leading-relaxed">
                {watchouts.map((w, idx) => (
                  <li key={idx}>• {w}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Common 2-word phrases */}
          {topPhrases.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-[#14231F] mb-1">Recurring guest phrases</p>
              <p className="text-xs text-[#475550] font-mono">
                {topPhrases.join(' · ')}
              </p>
            </div>
          )}

          {/* Representative excerpts */}
          <div className="space-y-4 pt-3 border-t border-[#E2E6E3]">
            <div>
              <p className="text-[11px] font-medium text-[#15803D] mb-1">
                Best-scored review · <span className="font-mono">{formatSigned(listing.topReviewScore)}</span>
              </p>
              <p className="text-xs text-[#14231F] leading-relaxed">“{listing.topReview}”</p>
            </div>
            {listing.criticalReview && (
              <div>
                <p className="text-[11px] font-medium text-[#BE123C] mb-1">
                  Most critical review · <span className="font-mono">{formatSigned(listing.criticalReviewScore)}</span>
                </p>
                <p className="text-xs text-[#14231F] leading-relaxed">“{listing.criticalReview}”</p>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E2E6E3] bg-[#FAFBFA] flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onCompareListing(listing.listingId);
                onClose();
              }}
              className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              Add to comparison
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] bg-white text-xs font-medium text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E5B4C]" />
              Print PDF
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onFilterReviews(listing.listingId);
                onClose();
              }}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
            >
              Read all {listing.reviewCount} reviews
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

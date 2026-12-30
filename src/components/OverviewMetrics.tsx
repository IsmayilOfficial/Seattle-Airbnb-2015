import React from 'react';
import { SentimentOverview, SentimentThresholds } from '../types';

interface OverviewMetricsProps {
  overview: SentimentOverview;
  thresholds: SentimentThresholds;
  datasetLabel: string;
}

export const OverviewMetrics: React.FC<OverviewMetricsProps> = ({
  overview,
  thresholds,
  datasetLabel,
}) => {
  const {
    total,
    positiveCount,
    positivePct,
    neutralPct,
    negativeCount,
    negativePct,
    avgCompound,
    avgRating,
    ratedCount,
    topListings,
  } = overview;

  // Normalize -1..+1 to 0..100 for hairline progress bar
  const compoundPct = Math.round(((avgCompound + 1) / 2) * 100);
  const posThreshPct = Math.round(((thresholds.positive + 1) / 2) * 100);
  const negThreshPct = Math.round(((thresholds.negative + 1) / 2) * 100);

  return (
    <section
      aria-label="Key metrics"
      className="bg-white border border-[#E2E6E3] rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E6E3]"
    >
      {/* Total Reviews */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-[#64726D]">Total reviews</p>
          <p className="mt-2 text-3xl font-semibold text-[#14231F] font-mono tracking-tight tabular-nums">
            {total.toLocaleString()}
          </p>
        </div>
        <p className="mt-3 text-xs text-[#64726D] truncate">
          {topListings.length} listings <span aria-hidden="true">·</span> {datasetLabel}
        </p>
      </div>

      {/* Average Rating */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-[#64726D]">Average rating</p>
          <p className="mt-2 text-3xl font-semibold text-[#14231F] font-mono tracking-tight tabular-nums">
            {avgRating !== null ? (
              <>
                {avgRating.toFixed(2)}
                <span className="text-base font-normal text-[#64726D] ml-1">/ 5</span>
              </>
            ) : (
              <span className="text-2xl text-[#64726D]">Unrated</span>
            )}
          </p>
        </div>
        <p className="mt-3 text-xs text-[#64726D]">
          {avgRating !== null
            ? `${ratedCount} rated stays · Guest score`
            : 'No star column in uploaded dataset'}
        </p>
      </div>

      {/* Mean Sentiment Score */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-[#64726D]">Mean sentiment score</p>
          <p
            className={`mt-2 text-3xl font-semibold font-mono tracking-tight tabular-nums ${
              avgCompound > thresholds.positive
                ? 'text-[#15803D]'
                : avgCompound < thresholds.negative
                ? 'text-[#BE123C]'
                : 'text-[#14231F]'
            }`}
          >
            {avgCompound > 0 ? `+${avgCompound.toFixed(3)}` : avgCompound.toFixed(3)}
          </p>
        </div>
        <div className="mt-3">
          <div className="relative h-1.5 w-full bg-[#ECEFED] rounded-full overflow-hidden">
            <div
              style={{ width: `${compoundPct}%` }}
              className={`h-full rounded-full transition-all duration-200 ${
                avgCompound > thresholds.positive
                  ? 'bg-[#15803D]'
                  : avgCompound < thresholds.negative
                  ? 'bg-[#BE123C]'
                  : 'bg-[#1E5B4C]'
              }`}
            />
            <span
              aria-hidden="true"
              style={{ left: `${negThreshPct}%` }}
              className="absolute top-0 bottom-0 w-px bg-[#BE123C]/60"
            />
            <span
              aria-hidden="true"
              style={{ left: `${posThreshPct}%` }}
              className="absolute top-0 bottom-0 w-px bg-[#15803D]/60"
            />
          </div>
          <p className="mt-1.5 text-[11px] font-mono text-[#64726D] flex justify-between">
            <span>-1.0</span>
            <span>0.0</span>
            <span>+1.0</span>
          </p>
        </div>
      </div>

      {/* Sentiment Balance */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <p className="text-xs font-medium text-[#64726D]">Positive share</p>
          <p className="mt-2 text-3xl font-semibold text-[#15803D] font-mono tracking-tight tabular-nums">
            {positivePct}%
          </p>
        </div>
        <p className="mt-3 text-xs text-[#64726D] tabular-nums">
          {positiveCount} positive <span aria-hidden="true">·</span> {neutralPct}% neutral{' '}
          <span aria-hidden="true">·</span> {negativeCount} negative ({negativePct}%)
        </p>
      </div>
    </section>
  );
};

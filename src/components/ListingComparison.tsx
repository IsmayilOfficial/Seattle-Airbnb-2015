import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from 'recharts';
import { ArrowLeftRight } from 'lucide-react';
import { ListingMetrics, SentimentThresholds, TopicKey } from '../types';
import { TOPIC_DEFINITIONS } from '../services/textAnalytics';

interface ListingComparisonProps {
  listings: ListingMetrics[];
  leftId: string;
  rightId: string;
  onChangeLeft: (id: string) => void;
  onChangeRight: (id: string) => void;
  thresholds: SentimentThresholds;
  onFilterListingReviews: (listingId: string) => void;
}

export const ListingComparison: React.FC<ListingComparisonProps> = ({
  listings,
  leftId,
  rightId,
  onChangeLeft,
  onChangeRight,
  thresholds,
  onFilterListingReviews,
}) => {
  if (listings.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Side-by-side comparison
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          At least two listings are required to compare sentiment metrics. Upload a multi-listing CSV or switch back to Seattle Airbnb.
        </p>
      </section>
    );
  }

  const left = listings.find((l) => l.listingId === leftId) ?? listings[0];
  const right =
    listings.find((l) => l.listingId === rightId) ??
    listings.find((l) => l.listingId !== left.listingId) ??
    listings[1];

  const handleSwap = () => {
    onChangeLeft(right.listingId);
    onChangeRight(left.listingId);
  };

  const topicChartData = TOPIC_DEFINITIONS.map((def) => {
    const lScore = left.topicScores[def.key as TopicKey];
    const rScore = right.topicScores[def.key as TopicKey];
    return {
      topic: def.label,
      leftScore: lScore.avgCompound ?? 0,
      rightScore: rScore.avgCompound ?? 0,
      leftCount: lScore.count,
      rightCount: rScore.count,
    };
  });

  const compoundDelta = Number((left.avgCompound - right.avgCompound).toFixed(3));
  const ratingDelta =
    left.avgRating !== null && right.avgRating !== null
      ? Number((left.avgRating - right.avgRating).toFixed(2))
      : null;

  const formatSigned = (n: number, digits = 3) =>
    n > 0 ? `+${n.toFixed(digits)}` : n.toFixed(digits);

  const renderColumnHeader = (listing: ListingMetrics, color: string) => (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-sm shrink-0"
          style={{ backgroundColor: color }}
        />
        <h3 className="font-display text-lg font-semibold text-[#14231F] truncate">
          {listing.title}
        </h3>
      </div>
      <p className="text-xs text-[#64726D]">
        {[
          listing.neighborhood,
          listing.roomType,
          listing.nightlyPrice ? `$${listing.nightlyPrice}/night` : null,
          `${listing.reviewCount} reviews`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </div>
  );

  const renderListingColumn = (listing: ListingMetrics, color: string) => (
    <div className="p-6 space-y-5 flex flex-col">
      {renderColumnHeader(listing, color)}

      {/* Key numeric readout */}
      <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#E2E6E3]">
        <div>
          <p className="text-[11px] text-[#64726D]">Sentiment</p>
          <p
            className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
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
          <p className="mt-1 text-xl font-semibold font-mono text-[#14231F] tabular-nums">
            {listing.avgRating !== null ? listing.avgRating.toFixed(2) : '—'}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#64726D]">Positive</p>
          <p className="mt-1 text-xl font-semibold font-mono text-[#15803D] tabular-nums">
            {listing.positivePct}%
          </p>
        </div>
      </div>

      {/* Sentiment split bar */}
      <div>
        <div className="h-2 w-full bg-[#ECEFED] rounded-full overflow-hidden flex">
          <div style={{ width: `${listing.positivePct}%` }} className="bg-[#15803D]" />
          <div style={{ width: `${listing.neutralPct}%` }} className="bg-[#D97706]" />
          <div style={{ width: `${listing.negativePct}%` }} className="bg-[#BE123C]" />
        </div>
        <p className="mt-1.5 text-[11px] font-mono text-[#64726D] tabular-nums">
          {listing.positiveCount} pos · {listing.neutralCount} neu · {listing.negativeCount} neg
        </p>
      </div>

      {/* Top keywords */}
      <div>
        <p className="text-xs font-medium text-[#14231F] mb-1.5">Frequent words</p>
        <p className="text-xs text-[#475550] leading-relaxed">
          {listing.topKeywords.length > 0
            ? listing.topKeywords.map((k) => `${k.text} (${k.count})`).join(' · ')
            : 'Not enough text'}
        </p>
      </div>

      {/* Best & most critical excerpts */}
      <div className="space-y-4 pt-2 border-t border-[#ECEFED] flex-1">
        <div>
          <p className="text-[11px] font-medium text-[#15803D] mb-1">
            Highest-scored review ·{' '}
            <span className="font-mono">{formatSigned(listing.topReviewScore)}</span>
          </p>
          <p className="text-xs text-[#475550] leading-relaxed">
            “{listing.topReview}”
          </p>
        </div>
        {listing.criticalReview && (
          <div>
            <p className="text-[11px] font-medium text-[#BE123C] mb-1">
              Most critical review ·{' '}
              <span className="font-mono">{formatSigned(listing.criticalReviewScore)}</span>
            </p>
            <p className="text-xs text-[#475550] leading-relaxed">
              “{listing.criticalReview}”
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onFilterListingReviews(listing.listingId)}
        className="self-start text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
      >
        View all {listing.reviewCount} reviews
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Selector bar */}
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#14231F]">
              Compare listings
            </h1>
            <p className="text-sm text-[#64726D] mt-1">
              Evaluate sentiment polarity, topic scores, and guest feedback side by side.
            </p>
          </div>
          <div className="text-xs font-mono text-[#475550]">
            Delta (A − B):{' '}
            <strong
              className={
                compoundDelta > 0
                  ? 'text-[#15803D]'
                  : compoundDelta < 0
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]'
              }
            >
              {formatSigned(compoundDelta)} sentiment
            </strong>
            {ratingDelta !== null && (
              <>
                {' · '}
                <strong>{formatSigned(ratingDelta, 2)} stars</strong>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
          <div>
            <label
              htmlFor="compare-left"
              className="block text-xs font-medium text-[#475550] mb-1.5"
            >
              Listing A
            </label>
            <select
              id="compare-left"
              value={left.listingId}
              onChange={(e) => onChangeLeft(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F] cursor-pointer focus:border-[#1E5B4C]"
            >
              {listings.map((l) => (
                <option key={l.listingId} value={l.listingId}>
                  {l.title} {l.neighborhood ? `— ${l.neighborhood}` : ''} ({formatSigned(l.avgCompound)})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            className="h-[42px] px-3 rounded-lg border border-[#E2E6E3] bg-white hover:bg-[#F6F7F5] text-[#475550] hover:text-[#14231F] transition-colors inline-flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer"
            title="Swap Listing A and Listing B"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Swap
          </button>

          <div>
            <label
              htmlFor="compare-right"
              className="block text-xs font-medium text-[#475550] mb-1.5"
            >
              Listing B
            </label>
            <select
              id="compare-right"
              value={right.listingId}
              onChange={(e) => onChangeRight(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F] cursor-pointer focus:border-[#1E5B4C]"
            >
              {listings.map((l) => (
                <option key={l.listingId} value={l.listingId}>
                  {l.title} {l.neighborhood ? `— ${l.neighborhood}` : ''} ({formatSigned(l.avgCompound)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Topic-by-topic grouped Recharts bar comparison */}
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Topic sentiment comparison
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Mean compound polarity for reviews mentioning location, cleanliness, host, and noise.
          </p>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topicChartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
              <XAxis
                dataKey="topic"
                tick={{ fill: '#14231F', fontSize: 12 }}
                axisLine={{ stroke: '#E2E6E3' }}
                tickLine={false}
              />
              <YAxis
                domain={[-0.6, 1]}
                tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={0} stroke="#CBD3CE" />
              <Tooltip
                cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as (typeof topicChartData)[number];
                  return (
                    <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs">
                      <p className="font-semibold text-[#14231F] mb-1">{label}</p>
                      <p className="font-mono text-[#1E5B4C]">
                        A: {row.leftCount > 0 ? formatSigned(row.leftScore) : 'No mentions'} ({row.leftCount})
                      </p>
                      <p className="font-mono text-[#2B5964]">
                        B: {row.rightCount > 0 ? formatSigned(row.rightScore) : 'No mentions'} ({row.rightCount})
                      </p>
                    </div>
                  );
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              />
              <Bar
                dataKey="leftScore"
                name={`A · ${left.title}`}
                fill="#1E5B4C"
                radius={[4, 4, 0, 0]}
                barSize={26}
              />
              <Bar
                dataKey="rightScore"
                name={`B · ${right.title}`}
                fill="#7B9BA3"
                radius={[4, 4, 0, 0]}
                barSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Two-column detailed readout */}
      <section className="bg-white border border-[#E2E6E3] rounded-xl grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E2E6E3]">
        {renderListingColumn(left, '#1E5B4C')}
        {renderListingColumn(right, '#7B9BA3')}
      </section>
    </div>
  );
};

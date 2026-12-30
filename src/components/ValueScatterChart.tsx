import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { ListingMetrics, SentimentThresholds } from '../types';

interface ValueScatterChartProps {
  listings: ListingMetrics[];
  thresholds: SentimentThresholds;
  activeListingId: string;
  onSelectListing: (listingId: string) => void;
}

export const ValueScatterChart: React.FC<ValueScatterChartProps> = ({
  listings,
  thresholds,
  activeListingId,
  onSelectListing,
}) => {
  const plotted = useMemo(() => {
    return listings
      .filter((l) => typeof l.nightlyPrice === 'number' && l.nightlyPrice > 0)
      .map((l) => ({
        listingId: l.listingId,
        title: l.title,
        neighborhood: l.neighborhood ?? l.listingId,
        price: l.nightlyPrice as number,
        avgCompound: l.avgCompound,
        reviewCount: l.reviewCount,
        avgRating: l.avgRating,
        positivePct: l.positivePct,
      }));
  }, [listings]);

  const { medianPrice, medianSentiment, bestValueListing } = useMemo(() => {
    if (plotted.length === 0) {
      return { medianPrice: 150, medianSentiment: 0.4, bestValueListing: null };
    }
    const prices = plotted.map((p) => p.price).sort((a, b) => a - b);
    const sents = plotted.map((p) => p.avgCompound).sort((a, b) => a - b);
    const mid = Math.floor(prices.length / 2);
    const mPrice =
      prices.length % 2 === 0 ? Math.round((prices[mid - 1] + prices[mid]) / 2) : prices[mid];
    const mSent =
      sents.length % 2 === 0
        ? Number(((sents[mid - 1] + sents[mid]) / 2).toFixed(3))
        : sents[mid];

    const valueCandidates = plotted.filter(
      (p) => p.price <= mPrice && p.avgCompound >= mSent
    );
    const topValue =
      valueCandidates.sort((a, b) => b.avgCompound - a.avgCompound)[0] ?? null;

    return { medianPrice: mPrice, medianSentiment: mSent, bestValueListing: topValue };
  }, [plotted]);

  if (plotted.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col justify-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Price vs. sentiment value
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Add or map a nightly price column in your CSV to compare guest mood against nightly rates.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Price vs. sentiment value
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Upper-left quadrant highlights strong guest sentiment below the median nightly rate (${medianPrice}).
          </p>
        </div>
        {bestValueListing && (
          <button
            type="button"
            onClick={() => onSelectListing(bestValueListing.listingId)}
            className="text-xs text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-right"
          >
            Standout value: <strong>{bestValueListing.neighborhood}</strong> (${bestValueListing.price})
          </button>
        )}
      </div>

      <div className="h-[265px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 12, right: 20, left: -12, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" />
            <XAxis
              type="number"
              dataKey="price"
              name="Nightly price"
              unit="$"
              domain={['dataMin - 15', 'dataMax + 15']}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              type="number"
              dataKey="avgCompound"
              name="Sentiment"
              domain={['auto', 'auto']}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <ZAxis type="number" dataKey="reviewCount" range={[90, 320]} />
            <ReferenceLine
              x={medianPrice}
              stroke="#9FAEA7"
              strokeDasharray="4 4"
              label={{
                value: `Median $${medianPrice}`,
                position: 'top',
                fill: '#64726D',
                fontSize: 10,
                fontFamily: 'JetBrains Mono',
              }}
            />
            <ReferenceLine
              y={medianSentiment}
              stroke="#9FAEA7"
              strokeDasharray="4 4"
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3', stroke: '#CBD3CE' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0].payload as (typeof plotted)[number];
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{item.title}</p>
                    <p className="text-[#64726D]">{item.neighborhood}</p>
                    <p className="font-mono text-[#14231F]">
                      ${item.price}/nt ·{' '}
                      {item.avgCompound > 0 ? `+${item.avgCompound.toFixed(3)}` : item.avgCompound.toFixed(3)}{' '}
                      sentiment
                    </p>
                    <p className="font-mono text-[#64726D]">
                      {item.reviewCount} reviews · {item.positivePct}% pos
                      {item.avgRating !== null ? ` · ${item.avgRating.toFixed(2)}★` : ''}
                    </p>
                  </div>
                );
              }}
            />
            <Scatter
              data={plotted}
              cursor="pointer"
              onClick={(entry) => {
                const id = (entry as { listingId?: string })?.listingId;
                if (!id) return;
                onSelectListing(activeListingId === id ? '' : id);
              }}
            >
              {plotted.map((row) => {
                const isSelected = activeListingId === row.listingId;
                const isDimmed = Boolean(activeListingId) && !isSelected;
                const isHighValue = row.price <= medianPrice && row.avgCompound >= medianSentiment;
                const fill = isHighValue
                  ? '#15803D'
                  : row.avgCompound < thresholds.negative
                  ? '#BE123C'
                  : row.avgCompound > thresholds.positive
                  ? '#1E5B4C'
                  : '#2B5964';
                return (
                  <Cell
                    key={row.listingId}
                    fill={fill}
                    fillOpacity={isDimmed ? 0.25 : 0.85}
                    stroke={isSelected ? '#14231F' : '#FFFFFF'}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                );
              })}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
        <span>Dot size reflects review count · Click a dot to filter listing</span>
        <span className="font-mono">Median mood: {medianSentiment > 0 ? `+${medianSentiment}` : medianSentiment}</span>
      </div>
    </section>
  );
};

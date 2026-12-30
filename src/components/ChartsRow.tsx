import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  ReferenceLine,
  PieChart,
  Pie,
} from 'recharts';
import {
  HistogramBin,
  ListingMetrics,
  PaletteMode,
  ScoreRangeFilter,
  SentimentCategory,
  SentimentOverview,
  SentimentThresholds,
} from '../types';
import { getSentimentPalette } from '../services/palette';

interface ChartsRowProps {
  overview: SentimentOverview;
  histogramBins: HistogramBin[];
  thresholds: SentimentThresholds;
  activeSentiment: SentimentCategory | 'all';
  onSelectSentiment: (sentiment: SentimentCategory | 'all') => void;
  activeScoreRange: ScoreRangeFilter | null;
  onSelectScoreRange: (range: ScoreRangeFilter | null) => void;
  activeListingId: string;
  onSelectListing: (listingId: string) => void;
  listings: ListingMetrics[];
  paletteMode?: PaletteMode;
}

export const ChartsRow: React.FC<ChartsRowProps> = ({
  overview,
  histogramBins,
  thresholds,
  activeSentiment,
  onSelectSentiment,
  activeScoreRange,
  onSelectScoreRange,
  activeListingId,
  onSelectListing,
  listings,
  paletteMode = 'default',
}) => {
  const palette = getSentimentPalette(paletteMode);
  const sentimentColors: Record<SentimentCategory, string> = {
    positive: palette.positive,
    neutral: palette.neutral,
    negative: palette.negative,
  };
  const pieData: Array<{ name: string; key: SentimentCategory; value: number; pct: number }> = [
    { name: 'Positive', key: 'positive', value: overview.positiveCount, pct: overview.positivePct },
    { name: 'Neutral', key: 'neutral', value: overview.neutralCount, pct: overview.neutralPct },
    { name: 'Negative', key: 'negative', value: overview.negativeCount, pct: overview.negativePct },
  ];

  // Show top 8 listings for clean readable comparison bars
  const listingChartData = listings.slice(0, 8).map((l) => ({
    listingId: l.listingId,
    shortLabel: l.neighborhood || (l.title.length > 16 ? `${l.title.slice(0, 15)}…` : l.title),
    title: l.title,
    avgCompound: l.avgCompound,
    reviewCount: l.reviewCount,
    positivePct: l.positivePct,
  }));

  return (
    <div className="space-y-6">
      {/* Row 1: Score Distribution Histogram + Sentiment Split Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Histogram */}
        <section className="lg:col-span-8 bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Score distribution
              </h2>
              <p className="text-xs text-[#64726D] mt-0.5">
                VADER compound polarity across 10 intervals. Click any bar to filter matching reviews.
              </p>
            </div>
            {activeScoreRange && (
              <button
                type="button"
                onClick={() => onSelectScoreRange(null)}
                className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear range
              </button>
            )}
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={histogramBins}
                margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E2E6E3' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(30, 91, 76, 0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const bin = payload[0].payload as HistogramBin;
                    return (
                      <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs">
                        <p className="font-mono font-semibold text-[#14231F]">
                          {bin.label}
                        </p>
                        <p className="text-[#475550] mt-0.5 font-mono">
                          {bin.count} reviews · <span className="capitalize">{bin.sentiment}</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={0} stroke="#CBD3CE" />
                <Bar
                  dataKey="count"
                  radius={[4, 4, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (!entry || !entry.id) return;
                    const clicked = entry as unknown as HistogramBin;
                    if (activeScoreRange?.id === clicked.id) {
                      onSelectScoreRange(null);
                    } else {
                      onSelectScoreRange({
                        id: clicked.id,
                        label: clicked.label,
                        min: clicked.min,
                        max: clicked.max,
                      });
                    }
                  }}
                >
                  {histogramBins.map((bin) => {
                    const isSelected = activeScoreRange?.id === bin.id;
                    const isDimmed = Boolean(activeScoreRange) && !isSelected;
                    return (
                      <Cell
                        key={bin.id}
                        fill={sentimentColors[bin.sentiment]}
                        fillOpacity={isDimmed ? 0.25 : 0.9}
                        stroke={isSelected ? '#14231F' : 'none'}
                        strokeWidth={isSelected ? 1.5 : 0}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
            <span>
              Active cutoffs: Negative &lt;{' '}
              <span className="font-mono text-[#BE123C]">{thresholds.negative.toFixed(2)}</span>
              {' · '}Positive &gt;{' '}
              <span className="font-mono text-[#15803D]">+{thresholds.positive.toFixed(2)}</span>
            </span>
            <span className="font-mono">Range: -1.0 to +1.0</span>
          </div>
        </section>

        {/* Sentiment Split Donut */}
        <section className="lg:col-span-4 bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Sentiment split
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Select a slice or row to cross-filter
            </p>
          </div>

          <div className="h-[190px] w-full relative my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  cursor="pointer"
                  onClick={(entry) => {
                    const key = (entry as { key?: SentimentCategory })?.key;
                    if (!key) return;
                    onSelectSentiment(activeSentiment === key ? 'all' : key);
                  }}
                >
                  {pieData.map((entry) => {
                    const isDimmed = activeSentiment !== 'all' && activeSentiment !== entry.key;
                    return (
                      <Cell
                        key={entry.key}
                        fill={sentimentColors[entry.key]}
                        fillOpacity={isDimmed ? 0.25 : 0.92}
                      />
                    );
                  })}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof pieData)[number];
                    return (
                      <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-1.5 text-xs font-mono text-[#14231F]">
                        {item.name}: {item.value} ({item.pct}%)
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-semibold font-mono text-[#14231F] tabular-nums">
                {overview.total}
              </span>
              <span className="text-[11px] text-[#64726D]">reviews</span>
            </div>
          </div>

          <div className="divide-y divide-[#ECEFED] border-t border-[#E2E6E3]">
            {pieData.map((item) => {
              const isSelected = activeSentiment === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectSentiment(isSelected ? 'all' : item.key)}
                  className={`w-full py-2.5 flex items-center justify-between text-xs transition-colors cursor-pointer px-1 rounded ${
                    isSelected ? 'bg-[#EBF3F0] font-semibold' : 'hover:bg-[#F6F7F5]'
                  }`}
                >
                  <span className="text-[#14231F] font-medium flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: sentimentColors[item.key] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-mono text-[#475550] tabular-nums">
                    {item.value} · {item.pct}%
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 2: Listing Sentiment Comparison Bar Chart */}
      {listingChartData.length > 0 && (
        <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14231F]">
                Average sentiment by listing
              </h2>
              <p className="text-xs text-[#64726D] mt-0.5">
                Mean VADER compound score across the top {listingChartData.length} listings. Click a bar to filter reviews.
              </p>
            </div>
            {activeListingId && (
              <button
                type="button"
                onClick={() => onSelectListing('')}
                className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show all listings
              </button>
            )}
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={listingChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[-0.4, 1]}
                  tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E2E6E3' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  width={132}
                  tick={{ fill: '#14231F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine x={0} stroke="#CBD3CE" />
                <ReferenceLine
                  x={thresholds.positive}
                  stroke={palette.positive}
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(30, 91, 76, 0.06)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as (typeof listingChartData)[number];
                    return (
                      <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs">
                        <p className="font-semibold text-[#14231F]">{row.title}</p>
                        <p className="text-[#475550] mt-0.5 font-mono">
                          Avg: {row.avgCompound > 0 ? `+${row.avgCompound}` : row.avgCompound} ·{' '}
                          {row.positivePct}% pos · {row.reviewCount} reviews
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="avgCompound"
                  radius={[0, 4, 4, 0]}
                  barSize={18}
                  cursor="pointer"
                  onClick={(entry) => {
                    const id = (entry as { listingId?: string })?.listingId;
                    if (!id) return;
                    onSelectListing(activeListingId === id ? '' : id);
                  }}
                >
                  {listingChartData.map((row) => {
                    const isSelected = activeListingId === row.listingId;
                    const isDimmed = Boolean(activeListingId) && !isSelected;
                    const fill =
                      row.avgCompound > thresholds.positive
                        ? palette.positive
                        : row.avgCompound < thresholds.negative
                        ? palette.negative
                        : palette.forecast;
                    return (
                      <Cell
                        key={row.listingId}
                        fill={fill}
                        fillOpacity={isDimmed ? 0.28 : 0.9}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
};

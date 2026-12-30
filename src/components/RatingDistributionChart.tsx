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
} from 'recharts';
import { RatingDistributionPoint, SentimentThresholds } from '../types';

interface RatingDistributionChartProps {
  points: RatingDistributionPoint[];
  thresholds: SentimentThresholds;
  activeRating: number | null;
  onSelectRating: (star: number | null) => void;
}

export const RatingDistributionChart: React.FC<RatingDistributionChartProps> = ({
  points,
  thresholds,
  activeRating,
  onSelectRating,
}) => {
  const totalRated = points.reduce((sum, p) => sum + p.count, 0);

  if (totalRated === 0) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1 justify-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Star rating breakdown
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          No numeric star ratings found in this dataset. Map a rating column when importing CSV data to view 1–5 star distribution.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Star rating breakdown
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Click any star tier to filter matching reviews and compare written sentiment.
          </p>
        </div>
        {activeRating !== null && (
          <button
            type="button"
            onClick={() => onSelectRating(null)}
            className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear {activeRating}★
          </button>
        )}
      </div>

      <div className="h-[225px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={points}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" horizontal={false} />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={64}
              tick={{ fill: '#14231F', fontSize: 12, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(30, 91, 76, 0.06)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as RatingDistributionPoint;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{pt.label}</p>
                    <p className="font-mono text-[#475550]">
                      {pt.count} reviews ({pt.pct}%)
                    </p>
                    <p className="font-mono text-[#1E5B4C]">
                      Avg text sentiment: {pt.avgCompound > 0 ? `+${pt.avgCompound.toFixed(3)}` : pt.avgCompound.toFixed(3)}
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="count"
              radius={[0, 4, 4, 0]}
              barSize={22}
              cursor="pointer"
              onClick={(entry) => {
                const s = (entry as { star?: number })?.star;
                if (typeof s !== 'number') return;
                onSelectRating(activeRating === s ? null : s);
              }}
            >
              {points.map((pt) => {
                const isSelected = activeRating === pt.star;
                const isDimmed = activeRating !== null && !isSelected;
                const fill =
                  pt.avgCompound > thresholds.positive
                    ? '#15803D'
                    : pt.avgCompound < thresholds.negative
                    ? '#BE123C'
                    : '#D97706';
                return (
                  <Cell
                    key={pt.star}
                    fill={fill}
                    fillOpacity={isDimmed ? 0.25 : 0.9}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
        <span>Color indicates average VADER sentiment inside each star tier</span>
        <span className="font-mono">{totalRated} rated</span>
      </div>
    </section>
  );
};

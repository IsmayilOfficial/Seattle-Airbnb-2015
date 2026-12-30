import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { MonthlyTrendPoint, SentimentThresholds } from '../types';

interface TrendChartProps {
  points: MonthlyTrendPoint[];
  thresholds: SentimentThresholds;
  activeMonth: string;
  onSelectMonth: (month: string) => void;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  points,
  thresholds,
  activeMonth,
  onSelectMonth,
}) => {
  if (points.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Monthly trends
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Monthly sentiment and review volume trends appear when reviews include dates across at least two months.
        </p>
      </section>
    );
  }

  const peakMonth = [...points].sort((a, b) => b.count - a.count)[0];
  const bestMonth = [...points].sort((a, b) => b.avgCompound - a.avgCompound)[0];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Monthly sentiment &amp; review volume
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Track seasonal review volume against mean VADER sentiment. Click any month bar to filter reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-[#64726D]">
          <span>
            Peak: <strong className="text-[#14231F] font-mono">{peakMonth.label}</strong> ({peakMonth.count})
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Highest mood: <strong className="text-[#15803D] font-mono">{bestMonth.label}</strong>{' '}
            ({bestMonth.avgCompound > 0 ? `+${bestMonth.avgCompound}` : bestMonth.avgCompound})
          </span>
          {activeMonth && (
            <button
              type="button"
              onClick={() => onSelectMonth('')}
              className="font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              Clear month
            </button>
          )}
        </div>
      </div>

      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={points}
            margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              allowDecimals={false}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[-0.6, 1]}
              tick={{ fill: '#1E5B4C', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v > 0 ? `+${Number(v).toFixed(1)}` : Number(v).toFixed(1))}
            />
            <ReferenceLine yAxisId="right" y={0} stroke="#CBD3CE" strokeDasharray="3 3" />
            <ReferenceLine
              yAxisId="right"
              y={thresholds.positive}
              stroke="#15803D"
              strokeDasharray="4 4"
              strokeOpacity={0.45}
            />
            <Tooltip
              cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as MonthlyTrendPoint;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{pt.label}</p>
                    <p className="font-mono text-[#475550]">Volume: {pt.count} reviews</p>
                    <p className="font-mono text-[#1E5B4C]">
                      Avg sentiment: {pt.avgCompound > 0 ? `+${pt.avgCompound.toFixed(3)}` : pt.avgCompound.toFixed(3)}
                    </p>
                    {pt.avgRating !== null && (
                      <p className="font-mono text-[#475550]">Avg rating: {pt.avgRating.toFixed(2)} / 5</p>
                    )}
                    <p className="font-mono text-[#64726D]">
                      {pt.positivePct}% pos · {pt.negativePct}% neg
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              yAxisId="left"
              dataKey="count"
              radius={[4, 4, 0, 0]}
              barSize={24}
              cursor="pointer"
              onClick={(entry) => {
                const m = (entry as { month?: string })?.month;
                if (!m) return;
                onSelectMonth(activeMonth === m ? '' : m);
              }}
            >
              {points.map((pt) => {
                const isSelected = activeMonth === pt.month;
                const isDimmed = Boolean(activeMonth) && !isSelected;
                return (
                  <Cell
                    key={pt.month}
                    fill={isSelected ? '#1E5B4C' : '#B7CBC3'}
                    fillOpacity={isDimmed ? 0.3 : 0.9}
                  />
                );
              })}
            </Bar>
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="avgCompound"
              stroke="#1E5B4C"
              strokeWidth={2.25}
              dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#1E5B4C', strokeWidth: 2 }}
              activeDot={{ r: 5.5, fill: '#1E5B4C', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm bg-[#B7CBC3]" />
            Review volume (left axis)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="w-3 h-0.5 bg-[#1E5B4C]" />
            Mean sentiment (right axis)
          </span>
        </div>
        <span className="font-mono">{points.length} months tracked</span>
      </div>
    </section>
  );
};

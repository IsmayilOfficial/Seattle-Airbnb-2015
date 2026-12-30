import React, { useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { PeriodBucketMetric, SentimentThresholds } from '../types';

interface SeasonalityChartProps {
  seasons: PeriodBucketMetric[];
  weekdays: PeriodBucketMetric[];
  thresholds: SentimentThresholds;
}

export const SeasonalityChart: React.FC<SeasonalityChartProps> = ({
  seasons,
  weekdays,
  thresholds,
}) => {
  const [mode, setMode] = useState<'seasons' | 'weekdays'>('seasons');
  const chartRef = useRef<HTMLDivElement>(null);
  const data = mode === 'seasons' ? seasons : weekdays;
  const totalDated = data.reduce((s, d) => s + d.count, 0);

  if (totalDated === 0) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Seasonal &amp; day-of-week patterns
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Date-stamped reviews are required to compute seasonal and day-of-week sentiment cycles.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            {mode === 'seasons' ? 'Seasonal sentiment pattern' : 'Day-of-week sentiment pattern'}
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Compare average compound polarity and review volume across {mode === 'seasons' ? 'calendar seasons' : 'days of the week'}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9]">
            <button
              type="button"
              onClick={() => setMode('seasons')}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                mode === 'seasons'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              Seasons
            </button>
            <button
              type="button"
              onClick={() => setMode('weekdays')}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                mode === 'weekdays'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              Day of week
            </button>
          </div>
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, `sentiment_${mode}`)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, `sentiment_${mode}`)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      <div ref={chartRef} className="h-[220px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: -14, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#14231F', fontSize: 12 }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              domain={[-0.2, 1]}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine y={0} stroke="#CBD3CE" />
            <ReferenceLine
              y={thresholds.positive}
              stroke="#15803D"
              strokeDasharray="4 4"
              strokeOpacity={0.5}
            />
            <Tooltip
              cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as PeriodBucketMetric;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{d.label}</p>
                    <p className="font-mono text-[#1E5B4C]">
                      Avg: {d.avgCompound > 0 ? `+${d.avgCompound.toFixed(3)}` : d.avgCompound.toFixed(3)}
                    </p>
                    <p className="font-mono text-[#475550]">
                      {d.count} reviews · {d.positivePct}% pos
                      {d.avgRating !== null ? ` · ${d.avgRating.toFixed(2)}★` : ''}
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="avgCompound" radius={[4, 4, 0, 0]} barSize={mode === 'seasons' ? 48 : 34}>
              {data.map((d) => (
                <Cell
                  key={d.label}
                  fill={
                    d.count === 0
                      ? '#E2E6E3'
                      : d.avgCompound > thresholds.positive
                      ? '#15803D'
                      : d.avgCompound < thresholds.negative
                      ? '#BE123C'
                      : '#2B5964'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

import React, { useMemo, useRef, useState } from 'react';
import { Download, Activity } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { PaletteMode, TopicDriftSeries, TopicKey } from '../types';
import { getSentimentPalette } from '../services/palette';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';

interface TopicDriftChartProps {
  drift: TopicDriftSeries;
  paletteMode?: PaletteMode;
  onSelectTopic?: (topicKey: TopicKey) => void;
}

export const TopicDriftChart: React.FC<TopicDriftChartProps> = ({
  drift,
  paletteMode = 'default',
  onSelectTopic,
}) => {
  const [metric, setMetric] = useState<'shares' | 'sentiments'>('shares');
  const chartRef = useRef<HTMLDivElement>(null);
  const palette = getSentimentPalette(paletteMode);

  const chartData = useMemo(() => {
    return drift.points.map((pt) => {
      const row: Record<string, string | number | null> = {
        month: pt.month,
        label: pt.label,
        totalReviews: pt.totalReviews,
      };
      for (const t of drift.topics) {
        row[t.key] = metric === 'shares' ? pt.shares[t.key] ?? 0 : pt.sentiments[t.key] ?? null;
      }
      return row;
    });
  }, [drift, metric]);

  if (drift.points.length < 2 || drift.topics.length === 0) return null;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Activity className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Seasonal topic drift by month
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Tracks how top 5 guest themes rise or fall across months by mention share or topic sentiment.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EAECE9]">
            <button
              type="button"
              onClick={() => setMetric('shares')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                metric === 'shares' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              Mention share %
            </button>
            <button
              type="button"
              onClick={() => setMetric('sentiments')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                metric === 'sentiments' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              Topic sentiment
            </button>
          </div>
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'seasonal_topic_drift')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'seasonal_topic_drift')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      <div ref={chartRef} className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 16, left: -14, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              domain={metric === 'shares' ? [0, 100] : [-0.6, 1]}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) =>
                metric === 'shares' ? `${v}%` : Number(v) > 0 ? `+${Number(v).toFixed(1)}` : Number(v).toFixed(1)
              }
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-1">
                    <p className="font-semibold text-[#14231F]">{label}</p>
                    {payload.map((entry) => {
                      const val = entry.value;
                      const formatted =
                        typeof val !== 'number'
                          ? '—'
                          : metric === 'shares'
                          ? `${val}%`
                          : val > 0
                          ? `+${val.toFixed(2)}`
                          : val.toFixed(2);
                      return (
                        <p key={String(entry.dataKey)} className="font-mono flex items-center justify-between gap-4">
                          <span style={{ color: entry.color }}>{entry.name}</span>
                          <span className="font-semibold text-[#14231F]">{formatted}</span>
                        </p>
                      );
                    })}
                  </div>
                );
              }}
            />
            {drift.topics.map((t, idx) => (
              <Line
                key={t.key}
                type="monotone"
                dataKey={t.key}
                name={t.label}
                stroke={palette.series[idx % palette.series.length]}
                strokeWidth={2}
                connectNulls
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Clickable legend with drift delta */}
      <div className="pt-2 border-t border-[#ECEFED] flex flex-wrap items-center gap-2">
        {drift.topics.map((t, idx) => {
          const color = palette.series[idx % palette.series.length];
          const deltaLabel =
            t.deltaSharePct > 0
              ? `+${t.deltaSharePct}%`
              : t.deltaSharePct < 0
              ? `${t.deltaSharePct}%`
              : '0%';
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onSelectTopic?.(t.key)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E6E3] bg-[#FAFBF9] hover:border-[#1E5B4C] text-xs cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span className="font-medium text-[#14231F]">{t.label}</span>
              <span className="font-mono text-[11px] text-[#64726D]">({deltaLabel} drift)</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

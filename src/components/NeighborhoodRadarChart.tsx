import React, { useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
  Legend,
} from 'recharts';
import { Compass, Download } from 'lucide-react';
import { NeighborhoodMetrics, TopicDefinition } from '../types';
import { computeNeighborhoodRadarSeries } from '../services/portfolioEngine';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';

interface NeighborhoodRadarChartProps {
  neighborhoods: NeighborhoodMetrics[];
  topicDefinitions: TopicDefinition[];
}

const SERIES_COLORS = ['#1E5B4C', '#2563EB', '#B45309', '#BE123C', '#7C3AED'];

export const NeighborhoodRadarChart: React.FC<NeighborhoodRadarChartProps> = ({
  neighborhoods,
  topicDefinitions,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  const sortedHoods = useMemo(
    () => [...neighborhoods].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 10),
    [neighborhoods]
  );

  const [selected, setSelected] = useState<string[]>(() =>
    sortedHoods.slice(0, 4).map((n) => n.neighborhood)
  );

  const activeNames = useMemo(() => {
    const valid = selected.filter((name) => sortedHoods.some((n) => n.neighborhood === name));
    if (valid.length > 0) return valid;
    return sortedHoods.slice(0, 3).map((n) => n.neighborhood);
  }, [selected, sortedHoods]);

  const data = useMemo(
    () => computeNeighborhoodRadarSeries(sortedHoods, topicDefinitions, activeNames),
    [sortedHoods, topicDefinitions, activeNames]
  );

  if (sortedHoods.length < 2 || topicDefinitions.length < 3) return null;

  const toggleHood = (name: string) => {
    setSelected((prev) => {
      if (prev.includes(name)) {
        if (prev.length === 1) return prev;
        return prev.filter((x) => x !== name);
      }
      if (prev.length >= 5) return [...prev.slice(1), name];
      return [...prev, name];
    });
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Compass className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Multi-area topic radar comparison
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Compare up to 5 neighborhoods on a 0–100 normalized topic sentiment scale (50 = neutral).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 no-print">
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'neighborhood-radar')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] text-[11px] font-medium text-[#475550] hover:border-[#1E5B4C] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'neighborhood-radar')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] text-[11px] font-medium text-[#475550] hover:border-[#1E5B4C] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      {/* Neighborhood toggles */}
      <div className="flex flex-wrap gap-1.5">
        {sortedHoods.map((hood) => {
          const idx = activeNames.indexOf(hood.neighborhood);
          const isActive = idx >= 0;
          const color = isActive ? SERIES_COLORS[idx % SERIES_COLORS.length] : undefined;
          return (
            <button
              key={hood.neighborhood}
              type="button"
              onClick={() => toggleHood(hood.neighborhood)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#14231F]'
                  : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: color ?? '#CBD3CE' }}
              />
              {hood.neighborhood}
            </button>
          );
        })}
      </div>

      <div ref={chartRef} className="h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="72%">
            <PolarGrid stroke="#E2E6E3" />
            <PolarAngleAxis dataKey="topic" tick={{ fontSize: 11, fill: '#475550' }} />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fontSize: 10, fill: '#64726D' }}
            />
            {activeNames.map((name, idx) => (
              <Radar
                key={name}
                name={name}
                dataKey={name}
                stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                fill={SERIES_COLORS[idx % SERIES_COLORS.length]}
                fillOpacity={0.12}
                strokeWidth={2}
              />
            ))}
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E6E3',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

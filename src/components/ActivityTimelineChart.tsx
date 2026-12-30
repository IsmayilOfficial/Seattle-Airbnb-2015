import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { CalendarClock, Flag } from 'lucide-react';
import { InterventionEntry, ReviewRecord } from '../types';
import { computeActivityTimeline } from '../services/portfolioEngine';

interface ActivityTimelineChartProps {
  reviews: ReviewRecord[];
  interventions: InterventionEntry[];
  onSelectMonth?: (month: string) => void;
}

export const ActivityTimelineChart: React.FC<ActivityTimelineChartProps> = ({
  reviews,
  interventions,
  onSelectMonth,
}) => {
  const timeline = useMemo(
    () => computeActivityTimeline(reviews, interventions),
    [reviews, interventions]
  );

  const pinnedMonths = useMemo(
    () => timeline.filter((pt) => pt.interventions.length > 0),
    [timeline]
  );

  if (timeline.length === 0) return null;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <CalendarClock className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Reviews &amp; interventions timeline
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Plots monthly review volume and sentiment alongside every logged upgrade or operational milestone.
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] text-[#64726D] shrink-0">
          {pinnedMonths.reduce((s, p) => s + p.interventions.length, 0)} milestone
          {interventions.length === 1 ? '' : 's'} overlaid
        </span>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={timeline}
            margin={{ top: 18, right: 16, left: 0, bottom: 4 }}
            onClick={(state) => {
              const label = state?.activeLabel;
              const found = timeline.find((t) => t.label === label);
              if (found && onSelectMonth) onSelectMonth(found.month);
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E6E3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#475550' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="count"
              tick={{ fontSize: 11, fill: '#64726D' }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <YAxis
              yAxisId="score"
              orientation="right"
              domain={[-0.6, 1]}
              tick={{ fontSize: 11, fill: '#64726D' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => Number(v).toFixed(1)}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as (typeof timeline)[number];
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-lg p-3 text-xs space-y-1 max-w-[240px]">
                    <p className="font-semibold text-[#14231F]">{d.label}</p>
                    <p className="font-mono text-[#475550]">
                      Reviews: {d.count} · Sentiment: {d.avgCompound >= 0 ? '+' : ''}
                      {d.avgCompound.toFixed(3)}
                    </p>
                    {d.interventions.length > 0 && (
                      <div className="pt-1 border-t border-[#ECEFED] space-y-1">
                        {d.interventions.map((iv) => (
                          <p key={iv.id} className="text-[#B45309] font-medium leading-snug">
                            ⚑ {iv.title} ({iv.date})
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Bar
              yAxisId="count"
              dataKey="count"
              fill="#CFE0D9"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
            />
            <Line
              yAxisId="score"
              type="monotone"
              dataKey="avgCompound"
              stroke="#1E5B4C"
              strokeWidth={2.2}
              dot={{ r: 3, fill: '#1E5B4C', strokeWidth: 0 }}
            />
            {pinnedMonths.map((pt) => (
              <ReferenceLine
                key={pt.month}
                yAxisId="count"
                x={pt.label}
                stroke="#B45309"
                strokeDasharray="4 3"
                strokeWidth={1.8}
                label={{
                  value: `⚑ ${pt.interventions.length}`,
                  position: 'top',
                  fill: '#B45309',
                  fontSize: 10,
                }}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {pinnedMonths.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {pinnedMonths.flatMap((pt) =>
            pt.interventions.map((iv) => (
              <button
                key={iv.id}
                type="button"
                onClick={() => onSelectMonth?.(pt.month)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-xs font-medium hover:border-[#B45309] cursor-pointer"
              >
                <Flag className="w-3 h-3 shrink-0" />
                <span className="font-mono text-[10px]">{iv.date}</span>
                <span className="truncate max-w-[240px]">{iv.title}</span>
              </button>
            ))
          )}
        </div>
      )}
    </section>
  );
};

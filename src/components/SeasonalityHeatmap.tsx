import React, { useMemo } from 'react';
import { CalendarDays } from 'lucide-react';
import { ReviewRecord, SentimentThresholds } from '../types';
import { computeCalendarLoadHeatmap } from '../services/portfolioEngine';

interface SeasonalityHeatmapProps {
  reviews: ReviewRecord[];
  thresholds: SentimentThresholds;
  onSelectMonth?: (month: string) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SeasonalityHeatmap: React.FC<SeasonalityHeatmapProps> = ({
  reviews,
  thresholds,
  onSelectMonth,
}) => {
  const { months, cells, maxCount } = useMemo(
    () => computeCalendarLoadHeatmap(reviews, thresholds),
    [reviews, thresholds]
  );

  if (months.length === 0 || maxCount === 0) return null;

  const cellMap = new Map<string, (typeof cells)[number]>();
  for (const c of cells) cellMap.set(`${c.month}|${c.weekday}`, c);

  const getCellStyle = (count: number, negativeCount: number): string => {
    if (count === 0) return 'bg-[#F6F7F5] text-transparent border-[#ECEFED]';
    const ratio = count / maxCount;
    if (negativeCount >= Math.max(1, Math.ceil(count * 0.4))) {
      return 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] font-semibold';
    }
    if (ratio >= 0.75) return 'bg-[#1E5B4C] text-white border-[#1E5B4C] font-semibold';
    if (ratio >= 0.45) return 'bg-[#5B9A88] text-white border-[#5B9A88] font-medium';
    return 'bg-[#DCE9E4] text-[#14231F] border-[#CFE0D9]';
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <CalendarDays className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Seasonal staffing &amp; check-in load heatmap
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Review intensity by month and weekday (red marks days with ≥40% negative tone). Click a month to filter.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[#64726D] shrink-0">
          <span>Low</span>
          <span className="w-3 h-3 rounded bg-[#DCE9E4] border border-[#CFE0D9]" />
          <span className="w-3 h-3 rounded bg-[#5B9A88]" />
          <span className="w-3 h-3 rounded bg-[#1E5B4C]" />
          <span>Peak</span>
          <span className="w-3 h-3 rounded bg-[#FFF1F2] border border-[#FECDD3] ml-1" />
          <span>Friction</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          {/* Header row */}
          <div
            className="grid gap-1.5 items-center mb-1.5"
            style={{ gridTemplateColumns: `56px repeat(${months.length}, minmax(38px, 1fr))` }}
          >
            <span />
            {months.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => onSelectMonth?.(m.key)}
                className="text-[10px] font-mono text-[#475550] hover:text-[#1E5B4C] hover:underline truncate text-center cursor-pointer"
                title={`Filter to ${m.label}`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Weekday rows */}
          <div className="space-y-1.5">
            {WEEKDAY_LABELS.map((day, weekday) => (
              <div
                key={day}
                className="grid gap-1.5 items-center"
                style={{ gridTemplateColumns: `56px repeat(${months.length}, minmax(38px, 1fr))` }}
              >
                <span className="text-[11px] font-medium text-[#64726D]">{day}</span>
                {months.map((m) => {
                  const cell = cellMap.get(`${m.key}|${weekday}`);
                  const count = cell?.count ?? 0;
                  const neg = cell?.negativeCount ?? 0;
                  const avg = cell?.avgCompound;
                  return (
                    <button
                      key={`${m.key}-${weekday}`}
                      type="button"
                      onClick={() => onSelectMonth?.(m.key)}
                      title={
                        count > 0
                          ? `${day}, ${m.label}: ${count} review${count === 1 ? '' : 's'} · avg ${
                              avg != null && avg >= 0 ? '+' : ''
                            }${avg != null ? avg.toFixed(2) : '0.00'}${neg > 0 ? ` · ${neg} negative` : ''}`
                          : `${day}, ${m.label}: no reviews`
                      }
                      className={`h-7 rounded border text-[11px] font-mono transition-opacity hover:opacity-85 cursor-pointer ${getCellStyle(
                        count,
                        neg
                      )}`}
                    >
                      {count > 0 ? count : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

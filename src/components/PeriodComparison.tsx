import React from 'react';
import { PeriodComparisonResult } from '../types';

interface PeriodComparisonProps {
  comparison: PeriodComparisonResult;
  dateFrom: string;
  dateTo: string;
  onChangeDateRange: (from: string, to: string) => void;
}

export const PeriodComparison: React.FC<PeriodComparisonProps> = ({
  comparison,
  dateFrom,
  dateTo,
  onChangeDateRange,
}) => {
  const fmt = (n: number, d = 3) => (n > 0 ? `+${n.toFixed(d)}` : n.toFixed(d));

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Period comparison · {comparison.splitLabel}
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Compare sentiment momentum between the first and second half of the active date window.
          </p>
        </div>

        {/* Date range cross-filter */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 text-[#64726D]">
            From
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => onChangeDateRange(e.target.value, dateTo)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F] font-mono text-xs"
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-[#64726D]">
            To
            <input
              type="date"
              value={dateTo}
              onChange={(e) => onChangeDateRange(dateFrom, e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F] font-mono text-xs"
            />
          </label>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => onChangeDateRange('', '')}
              className="font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              Reset dates
            </button>
          )}
        </div>
      </div>

      {!comparison.hasDates ? (
        <p className="text-sm text-[#64726D] py-4 border-t border-[#E2E6E3]">
          At least 4 dated reviews are required to compare first-half vs. second-half performance.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E6E3] border-t border-[#E2E6E3] pt-4">
          <div className="py-3 md:pr-6">
            <p className="text-xs font-semibold text-[#14231F]">{comparison.firstHalf.label}</p>
            <p className="text-[11px] font-mono text-[#64726D] mt-0.5">{comparison.firstHalf.rangeLabel}</p>
            <p className="text-2xl font-semibold font-mono text-[#14231F] mt-2 tabular-nums">
              {fmt(comparison.firstHalf.avgCompound)}
            </p>
            <p className="text-xs text-[#64726D] font-mono mt-1 tabular-nums">
              {comparison.firstHalf.count} reviews · {comparison.firstHalf.positivePct}% pos
              {comparison.firstHalf.avgRating !== null ? ` · ${comparison.firstHalf.avgRating.toFixed(2)}★` : ''}
            </p>
          </div>

          <div className="py-3 md:px-6">
            <p className="text-xs font-semibold text-[#14231F]">{comparison.secondHalf.label}</p>
            <p className="text-[11px] font-mono text-[#64726D] mt-0.5">{comparison.secondHalf.rangeLabel}</p>
            <p className="text-2xl font-semibold font-mono text-[#14231F] mt-2 tabular-nums">
              {fmt(comparison.secondHalf.avgCompound)}
            </p>
            <p className="text-xs text-[#64726D] font-mono mt-1 tabular-nums">
              {comparison.secondHalf.count} reviews · {comparison.secondHalf.positivePct}% pos
              {comparison.secondHalf.avgRating !== null ? ` · ${comparison.secondHalf.avgRating.toFixed(2)}★` : ''}
            </p>
          </div>

          <div className="py-3 md:pl-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#64726D]">Shift (later − earlier)</p>
            <p
              className={`text-2xl font-semibold font-mono mt-1 tabular-nums ${
                comparison.compoundDelta > 0.02
                  ? 'text-[#15803D]'
                  : comparison.compoundDelta < -0.02
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]'
              }`}
            >
              {fmt(comparison.compoundDelta)}
            </p>
            <p className="text-xs text-[#64726D] font-mono mt-1 tabular-nums">
              Volume {comparison.volumeDeltaPct >= 0 ? `+${comparison.volumeDeltaPct}%` : `${comparison.volumeDeltaPct}%`}
              {comparison.ratingDelta !== null ? ` · Rating ${fmt(comparison.ratingDelta, 2)}★` : ''}
            </p>
          </div>
        </div>
      )}
    </section>
  );
};

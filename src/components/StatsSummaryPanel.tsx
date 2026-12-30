import React from 'react';
import { SummaryStats } from '../types';

interface StatsSummaryPanelProps {
  stats: SummaryStats;
}

export const StatsSummaryPanel: React.FC<StatsSummaryPanelProps> = ({ stats }) => {
  const fmt = (n: number) => (n > 0 ? `+${n.toFixed(3)}` : n.toFixed(3));

  const corrLabel =
    stats.ratingCorrelation === null
      ? 'No ratings'
      : stats.ratingCorrelation >= 0.7
      ? 'Strong alignment'
      : stats.ratingCorrelation >= 0.4
      ? 'Moderate alignment'
      : stats.ratingCorrelation >= 0.15
      ? 'Weak alignment'
      : 'Low alignment';

  const skewLabel =
    stats.skewness < -0.5
      ? 'Left-skewed (mostly upbeat)'
      : stats.skewness > 0.5
      ? 'Right-skewed (more critical)'
      : 'Roughly symmetric';

  const rows: Array<{ label: string; value: string; note?: string }> = [
    { label: 'Median polarity', value: fmt(stats.median), note: '50th percentile' },
    { label: 'Mean polarity', value: fmt(stats.mean), note: `Std dev ${stats.stdDev.toFixed(3)}` },
    { label: 'Interquartile range', value: stats.iqr.toFixed(3), note: `${fmt(stats.q1)} to ${fmt(stats.q3)}` },
    { label: 'Range (min → max)', value: `${fmt(stats.min)} / ${fmt(stats.max)}` },
    { label: 'Skewness', value: fmt(stats.skewness), note: skewLabel },
    { label: 'Avg review length', value: `${stats.avgWordCount} words` },
    {
      label: 'Rating ↔ text correlation',
      value: stats.ratingCorrelation !== null ? `r = ${fmt(stats.ratingCorrelation)}` : '—',
      note: stats.ratingCorrelation !== null ? `${corrLabel} (n=${stats.ratedCount})` : 'Add ratings to compute',
    },
  ];

  // Quartile box plot coordinates normalized -1..+1 -> 0..100
  const toPct = (v: number) => Math.max(0, Math.min(100, ((v + 1) / 2) * 100));

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1 justify-between">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Summary statistics
        </h2>
        <p className="text-xs text-[#64726D] mt-0.5">
          Distribution spread and star-rating alignment across {stats.count} reviews.
        </p>

        {/* Minimal inline box-plot strip */}
        {stats.count > 0 && (
          <div className="mt-5 mb-4">
            <div className="relative h-6 flex items-center">
              <div className="w-full h-px bg-[#E2E6E3]" />
              {/* Whisker min to max */}
              <div
                style={{
                  left: `${toPct(stats.min)}%`,
                  width: `${Math.max(1, toPct(stats.max) - toPct(stats.min))}%`,
                }}
                className="absolute h-0.5 bg-[#9FAEA7]"
              />
              {/* IQR box */}
              <div
                style={{
                  left: `${toPct(stats.q1)}%`,
                  width: `${Math.max(2, toPct(stats.q3) - toPct(stats.q1))}%`,
                }}
                className="absolute h-4 rounded-sm bg-[#EBF3F0] border border-[#1E5B4C]"
              />
              {/* Median tick */}
              <div
                style={{ left: `${toPct(stats.median)}%` }}
                className="absolute h-5 w-0.5 bg-[#14231F]"
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-[#64726D]">
              <span>-1.0</span>
              <span>0.0</span>
              <span>+1.0</span>
            </div>
          </div>
        )}

        <dl className="divide-y divide-[#ECEFED] border-t border-[#E2E6E3]">
          {rows.map((row) => (
            <div key={row.label} className="py-2.5 flex items-baseline justify-between gap-2 text-xs">
              <dt className="text-[#475550]">{row.label}</dt>
              <dd className="text-right">
                <span className="font-mono font-semibold text-[#14231F] tabular-nums">
                  {row.value}
                </span>
                {row.note && (
                  <span className="block text-[10px] text-[#64726D]">{row.note}</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

import React from 'react';
import { Scale } from 'lucide-react';
import { NeighborhoodGapRow } from '../types';

interface NeighborhoodGapBenchmarkerProps {
  cityAvgPrice: number | null;
  cityAvgCompound: number;
  rows: NeighborhoodGapRow[];
  onSelectNeighborhood: (neighborhood: string) => void;
}

const POSITION_META: Record<
  NeighborhoodGapRow['positioning'],
  { label: string; cls: string }
> = {
  premium_leader: {
    label: 'Premium leader',
    cls: 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]',
  },
  value_gem: {
    label: 'Value gem',
    cls: 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]',
  },
  overpriced_risk: {
    label: 'Price-gap risk',
    cls: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
  },
  needs_polish: {
    label: 'Needs polish',
    cls: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
  },
};

export const NeighborhoodGapBenchmarker: React.FC<NeighborhoodGapBenchmarkerProps> = ({
  cityAvgPrice,
  cityAvgCompound,
  rows,
  onSelectNeighborhood,
}) => {
  if (rows.length === 0) return null;

  const fmtDelta = (n: number) => (n >= 0 ? `+${n.toFixed(3)}` : n.toFixed(3));
  const fmtPriceDelta = (n: number | null) => {
    if (n === null) return '—';
    if (n > 0) return `+$${n}/nt`;
    if (n < 0) return `-$${Math.abs(n)}/nt`;
    return '$0';
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Scale className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Neighborhood price &amp; amenity gap benchmarker
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Compares each neighborhood against city baselines
              {cityAvgPrice !== null ? ` ($${cityAvgPrice}/nt` : ' ('}
              {cityAvgPrice !== null ? ' · ' : ''}
              {cityAvgCompound >= 0 ? '+' : ''}
              {cityAvgCompound.toFixed(3)} mean sentiment).
            </p>
          </div>
        </div>
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden divide-y divide-[#ECEFED]">
        {rows.map((row) => {
          const badge = POSITION_META[row.positioning];
          return (
            <button
              key={row.neighborhood}
              type="button"
              onClick={() => onSelectNeighborhood(row.neighborhood)}
              className="w-full p-4 text-left hover:bg-[#FAFBF9] space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#14231F]">{row.neighborhood}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <span className="text-[#475550]">
                  Rate: {row.avgPrice !== null ? `$${row.avgPrice}/nt` : '—'} ({fmtPriceDelta(row.priceDeltaVsCity)})
                </span>
                <span
                  className={`text-right font-semibold ${
                    row.sentimentDeltaVsCity >= 0 ? 'text-[#15803D]' : 'text-[#BE123C]'
                  }`}
                >
                  {fmtDelta(row.sentimentDeltaVsCity)} vs city
                </span>
              </div>
              <p className="text-[11px] text-[#64726D]">
                Strength: <strong className="text-[#14231F]">{row.strongestTopic}</strong> · Gap:{' '}
                <strong className="text-[#14231F]">{row.weakestTopic}</strong>
              </p>
            </button>
          );
        })}
      </div>

      {/* Desktop table layout */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E6E3] text-[11px] font-medium text-[#64726D] bg-[#FAFBFA]">
              <th className="py-2.5 pl-6 pr-3">Neighborhood</th>
              <th className="py-2.5 px-3 text-right">Avg rate</th>
              <th className="py-2.5 px-3 text-right">Price gap</th>
              <th className="py-2.5 px-3 text-right">Sentiment gap</th>
              <th className="py-2.5 px-3">Strongest theme</th>
              <th className="py-2.5 px-3">Gap to close</th>
              <th className="py-2.5 pl-3 pr-6 text-right">Positioning</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFED] text-xs">
            {rows.map((row) => {
              const badge = POSITION_META[row.positioning];
              return (
                <tr
                  key={row.neighborhood}
                  onClick={() => onSelectNeighborhood(row.neighborhood)}
                  className="hover:bg-[#F6F7F5] transition-colors cursor-pointer"
                >
                  <td className="py-3 pl-6 pr-3 font-semibold text-[#14231F]">
                    {row.neighborhood}
                    <span className="ml-1.5 font-mono font-normal text-[11px] text-[#64726D]">
                      ({row.listingCount})
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#475550] tabular-nums">
                    {row.avgPrice !== null ? `$${row.avgPrice}/nt` : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#475550] tabular-nums">
                    {fmtPriceDelta(row.priceDeltaVsCity)}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono font-semibold tabular-nums ${
                      row.sentimentDeltaVsCity >= 0 ? 'text-[#15803D]' : 'text-[#BE123C]'
                    }`}
                  >
                    {fmtDelta(row.sentimentDeltaVsCity)}
                  </td>
                  <td className="py-3 px-3 text-[#15803D] font-medium">{row.strongestTopic}</td>
                  <td className="py-3 px-3 text-[#B45309] font-medium">{row.weakestTopic}</td>
                  <td className="py-3 pl-3 pr-6 text-right">
                    <span className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded border ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

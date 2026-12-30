import React from 'react';
import { Users, CheckCircle2, AlertTriangle } from 'lucide-react';
import { HostPortfolioRow, SentimentThresholds } from '../types';

interface HostPortfolioPanelProps {
  rows: HostPortfolioRow[];
  thresholds: SentimentThresholds;
  onFilterHost?: (hostName: string) => void;
}

export const HostPortfolioPanel: React.FC<HostPortfolioPanelProps> = ({
  rows,
  thresholds,
  onFilterHost,
}) => {
  if (rows.length === 0) return null;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 border-b border-[#E2E6E3] flex items-start gap-2.5">
        <Users className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Host portfolio scorecard &amp; SLA rollup
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Rolls up listing SLA pass/miss counts, open Follow-ups, and lowest-scoring friction topic per host.
          </p>
        </div>
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden divide-y divide-[#ECEFED]">
        {rows.map((row) => {
          const scoreCls =
            row.avgCompound >= thresholds.positive
              ? 'text-[#15803D]'
              : row.avgCompound <= thresholds.negative
              ? 'text-[#BE123C]'
              : 'text-[#14231F]';
          return (
            <button
              key={row.hostName}
              type="button"
              onClick={() => onFilterHost?.(row.hostName)}
              className="w-full p-4 text-left hover:bg-[#FAFBF9] space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#14231F]">{row.hostName}</span>
                <span className={`font-mono text-sm font-semibold tabular-nums ${scoreCls}`}>
                  {row.avgCompound > 0 ? `+${row.avgCompound.toFixed(3)}` : row.avgCompound.toFixed(3)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#64726D] font-mono">
                <span>{row.listingCount} listings</span>
                <span>{row.reviewCount} reviews</span>
                <span className="inline-flex items-center gap-1 text-[#15803D]">
                  <CheckCircle2 className="w-3 h-3" />
                  {row.passCount} pass
                </span>
                {row.missCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-[#BE123C]">
                    <AlertTriangle className="w-3 h-3" />
                    {row.missCount} miss
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#64726D]">
                <span>Watch: <strong className="text-[#14231F]">{row.worstTopic}</strong></span>
                {row.openFollowUps > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-mono font-semibold">
                    {row.openFollowUps} Follow-up{row.openFollowUps === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop table layout */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E2E6E3] text-[11px] font-medium text-[#64726D] bg-[#FAFBFA]">
              <th className="py-2.5 pl-6 pr-3">Host</th>
              <th className="py-2.5 px-3 text-right">Listings</th>
              <th className="py-2.5 px-3 text-right">Reviews</th>
              <th className="py-2.5 px-3 text-right">SLA status</th>
              <th className="py-2.5 px-3 text-right">Open Follow-ups</th>
              <th className="py-2.5 px-3">Watch topic</th>
              <th className="py-2.5 pl-3 pr-6 text-right">Mean sentiment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFED] text-xs">
            {rows.map((row) => {
              const scoreCls =
                row.avgCompound >= thresholds.positive
                  ? 'text-[#15803D]'
                  : row.avgCompound <= thresholds.negative
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]';
              return (
                <tr
                  key={row.hostName}
                  onClick={() => onFilterHost?.(row.hostName)}
                  className={`transition-colors ${onFilterHost ? 'cursor-pointer hover:bg-[#F6F7F5]' : ''}`}
                >
                  <td className="py-3 pl-6 pr-3 font-semibold text-[#14231F] whitespace-nowrap">
                    {row.hostName}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#475550] tabular-nums">
                    {row.listingCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#475550] tabular-nums">
                    {row.reviewCount}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="w-3 h-3" />
                        {row.passCount}
                      </span>
                      {row.missCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#BE123C]">
                          <AlertTriangle className="w-3 h-3" />
                          {row.missCount}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {row.openFollowUps > 0 ? (
                      <span className="px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-semibold">
                        {row.openFollowUps}
                      </span>
                    ) : (
                      <span className="text-[#64726D]">0</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-[#475550]">
                    {row.worstTopic}
                  </td>
                  <td className={`py-3 pl-3 pr-6 text-right font-mono font-semibold tabular-nums ${scoreCls}`}>
                    {row.avgCompound > 0 ? `+${row.avgCompound.toFixed(3)}` : row.avgCompound.toFixed(3)}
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

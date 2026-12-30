import React from 'react';
import { Award, ShieldAlert, DollarSign } from 'lucide-react';
import { RevenueRiskSummary } from '../types';

interface RevenueRiskPanelProps {
  summary: RevenueRiskSummary;
  onInspectListing: (listingId: string) => void;
}

export const RevenueRiskPanel: React.FC<RevenueRiskPanelProps> = ({
  summary,
  onInspectListing,
}) => {
  const superhostBadge =
    summary.superhostAtRiskCount > 0
      ? {
          label: `${summary.superhostAtRiskCount} below 4.6★ floor`,
          cls: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
        }
      : summary.superhostWatchCount > 0
      ? {
          label: `${summary.superhostWatchCount} near 4.8★ cutoff`,
          cls: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
        }
      : {
          label: 'Portfolio Superhost safe',
          cls: 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]',
        };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <DollarSign className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Revenue-at-risk &amp; Superhost score impact
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5 max-w-[66ch]">
              Estimates monthly booking revenue exposed by negative sentiment, low star averages, and proximity to Airbnb&apos;s 4.8★ Superhost cutoff.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold shrink-0 ${superhostBadge.cls}`}
        >
          <Award className="w-3.5 h-3.5" />
          {superhostBadge.label}
        </span>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2]/60 p-3">
          <p className="text-[11px] font-medium text-[#9F1239]">Est. monthly at risk</p>
          <p className="font-mono text-xl font-semibold text-[#BE123C] mt-0.5 tabular-nums">
            ${summary.totalMonthlyRisk.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3">
          <p className="text-[11px] font-medium text-[#64726D]">Annualized exposure</p>
          <p className="font-mono text-xl font-semibold text-[#14231F] mt-0.5 tabular-nums">
            ${summary.annualizedRisk.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3">
          <p className="text-[11px] font-medium text-[#64726D]">Listings exposed</p>
          <p className="font-mono text-xl font-semibold text-[#14231F] mt-0.5 tabular-nums">
            {summary.atRiskListingsCount}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3">
          <p className="text-[11px] font-medium text-[#64726D]">Portfolio avg rating</p>
          <p className="font-mono text-xl font-semibold text-[#14231F] mt-0.5 tabular-nums">
            {summary.portfolioAvgRating !== null ? `${summary.portfolioAvgRating.toFixed(2)}★` : '—'}
          </p>
        </div>
      </div>

      {summary.listings.length === 0 ? (
        <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3]/60 px-4 py-3 text-xs text-[#15803D] font-medium">
          Zero revenue exposure flagged under your current sentiment cutoffs—all listings hold strong ratings and sentiment.
        </div>
      ) : (
        <div className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
          {summary.listings.slice(0, 6).map((item) => {
            const statusPill =
              item.superhostStatus === 'at_risk'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                : item.superhostStatus === 'watch'
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                : 'bg-[#F6F7F5] border-[#E2E6E3] text-[#475550]';

            return (
              <button
                key={item.listingId}
                type="button"
                onClick={() => onInspectListing(item.listingId)}
                className="w-full px-4 py-3 bg-white hover:bg-[#FAFBF9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#14231F]">{item.title}</span>
                    <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${statusPill}`}>
                      {item.superhostStatus === 'at_risk'
                        ? 'Superhost at risk'
                        : item.superhostStatus === 'watch'
                        ? 'Superhost watch'
                        : 'Sentiment watch'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64726D] mt-0.5">
                    {item.neighborhood} · ${item.nightlyPrice}/nt · {item.riskReasons.join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#BE123C]" />
                  <span className="font-mono text-sm font-semibold text-[#BE123C] tabular-nums">
                    -${item.monthlyRevenueAtRisk.toLocaleString()}/mo
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

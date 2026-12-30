import React from 'react';
import { X, Printer, Download } from 'lucide-react';
import {
  HistogramBin,
  ListingMetrics,
  MismatchReview,
  NeighborhoodMetrics,
  SentimentOverview,
  SentimentThresholds,
  TopicInsight,
} from '../types';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetLabel: string;
  thresholds: SentimentThresholds;
  overview: SentimentOverview;
  histogramBins: HistogramBin[];
  topics: TopicInsight[];
  listings: ListingMetrics[];
  neighborhoods: NeighborhoodMetrics[];
  mismatches: MismatchReview[];
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  datasetLabel,
  thresholds,
  overview,
  histogramBins,
  topics,
  listings,
  neighborhoods,
  mismatches,
}) => {
  if (!isOpen) return null;

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const formatSigned = (n: number) => (n > 0 ? `+${n.toFixed(3)}` : n.toFixed(3));
  const maxBin = Math.max(...histogramBins.map((b) => b.count), 1);

  const handleDownloadSummaryText = () => {
    const lines = [
      `SEATTLE STAYS — SENTIMENT SUMMARY REPORT`,
      `Dataset: ${datasetLabel}`,
      `Generated: ${generatedDate}`,
      `VADER Thresholds: Positive > +${thresholds.positive.toFixed(2)} | Negative < ${thresholds.negative.toFixed(2)}`,
      ``,
      `OVERVIEW METRICS`,
      `Total reviews: ${overview.total}`,
      `Mean sentiment: ${formatSigned(overview.avgCompound)}`,
      `Average rating: ${overview.avgRating !== null ? `${overview.avgRating.toFixed(2)} / 5` : 'Unrated'}`,
      `Split: ${overview.positivePct}% positive (${overview.positiveCount}) · ${overview.neutralPct}% neutral (${overview.neutralCount}) · ${overview.negativePct}% negative (${overview.negativeCount})`,
      ``,
      `TOPIC INSIGHTS`,
      ...topics.map(
        (t) =>
          `- ${t.label}: ${t.mentionCount} mentions (${t.mentionPct}%) · Avg ${formatSigned(t.avgCompound)} · ${t.positivePct}% positive`
      ),
      ``,
      `TOP LISTINGS`,
      ...listings.slice(0, 8).map(
        (l, idx) =>
          `${idx + 1}. ${l.title}${l.neighborhood ? ` (${l.neighborhood})` : ''}: ${formatSigned(l.avgCompound)} · ${l.positivePct}% pos · ${l.reviewCount} reviews`
      ),
      ``,
      `FLAGGED RATING MISMATCHES: ${mismatches.length}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seattle_stays_summary_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/40 backdrop-blur-[2px] print-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Printable summary report"
        className="bg-white border border-[#E2E6E3] rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-xl overflow-hidden print-only-report"
      >
        {/* Non-printing action header */}
        <div className="px-6 py-4 border-b border-[#E2E6E3] flex flex-wrap items-center justify-between gap-3 bg-[#FAFBFA] no-print">
          <div>
            <h2 className="text-sm font-semibold text-[#14231F]">
              Executive summary report
            </h2>
            <p className="text-xs text-[#64726D]">
              Includes inline vector charts optimized for clean PDF export or printing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSummaryText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export .txt
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable report document body */}
        <div className="flex-1 overflow-y-auto p-8 space-y-7 text-[#14231F]">
          <header className="pb-5 border-b border-[#14231F]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium tracking-wide uppercase text-[#1E5B4C]">
                Seattle Stays · Sentiment Briefing
              </p>
              <h1 className="font-display text-3xl font-semibold mt-1">
                {datasetLabel}
              </h1>
            </div>
            <div className="text-xs font-mono text-[#64726D] sm:text-right">
              <p>Generated {generatedDate}</p>
              <p>
                Cutoffs: +{thresholds.positive.toFixed(2)} / {thresholds.negative.toFixed(2)}
              </p>
            </div>
          </header>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-[#E2E6E3] rounded-lg p-5">
            <div>
              <p className="text-xs text-[#64726D]">Total reviews</p>
              <p className="text-2xl font-semibold font-mono mt-1">{overview.total}</p>
            </div>
            <div>
              <p className="text-xs text-[#64726D]">Average rating</p>
              <p className="text-2xl font-semibold font-mono mt-1">
                {overview.avgRating !== null ? `${overview.avgRating.toFixed(2)}/5` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64726D]">Mean sentiment</p>
              <p className="text-2xl font-semibold font-mono mt-1 text-[#1E5B4C]">
                {formatSigned(overview.avgCompound)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64726D]">Positive share</p>
              <p className="text-2xl font-semibold font-mono mt-1 text-[#15803D]">
                {overview.positivePct}%
              </p>
            </div>
          </div>

          {/* Inline Vector Charts (Print-safe SVG) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Inline SVG Score Histogram */}
            <div className="border border-[#E2E6E3] rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-[#14231F]">
                Score distribution (−1.0 to +1.0)
              </h3>
              <svg viewBox="0 0 320 115" className="w-full h-auto" role="img" aria-label="Score distribution histogram">
                <line x1="8" y1="90" x2="312" y2="90" stroke="#CBD3CE" strokeWidth="1" />
                {histogramBins.map((bin, i) => {
                  const barW = 24;
                  const gap = 6;
                  const x = 12 + i * (barW + gap);
                  const h = Math.round((bin.count / maxBin) * 72);
                  const y = 90 - h;
                  const fill =
                    bin.sentiment === 'positive'
                      ? '#15803D'
                      : bin.sentiment === 'negative'
                      ? '#BE123C'
                      : '#D97706';
                  return (
                    <g key={bin.id}>
                      <rect x={x} y={y} width={barW} height={h} rx="2" fill={fill} opacity="0.9" />
                      {bin.count > 0 && (
                        <text
                          x={x + barW / 2}
                          y={Math.max(12, y - 3)}
                          textAnchor="middle"
                          fontSize="8"
                          fontFamily="JetBrains Mono"
                          fill="#475550"
                        >
                          {bin.count}
                        </text>
                      )}
                      {i % 2 === 0 && (
                        <text
                          x={x + barW / 2}
                          y="105"
                          textAnchor="middle"
                          fontSize="7.5"
                          fontFamily="JetBrains Mono"
                          fill="#64726D"
                        >
                          {bin.shortLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Inline SVG Sentiment Split + Legend */}
            <div className="border border-[#E2E6E3] rounded-lg p-4 flex flex-col justify-between space-y-3">
              <h3 className="text-xs font-semibold text-[#14231F]">
                Sentiment split breakdown
              </h3>
              <svg viewBox="0 0 320 36" className="w-full h-auto" role="img" aria-label="Sentiment split stacked bar">
                <rect x="0" y="6" width={Math.max(0, (overview.positivePct / 100) * 320)} height="24" rx="2" fill="#15803D" />
                <rect
                  x={(overview.positivePct / 100) * 320}
                  y="6"
                  width={Math.max(0, (overview.neutralPct / 100) * 320)}
                  height="24"
                  fill="#D97706"
                />
                <rect
                  x={((overview.positivePct + overview.neutralPct) / 100) * 320}
                  y="6"
                  width={Math.max(0, (overview.negativePct / 100) * 320)}
                  height="24"
                  rx="2"
                  fill="#BE123C"
                />
              </svg>
              <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                <div>
                  <span className="text-[#15803D] font-semibold">{overview.positivePct}%</span>
                  <p className="text-[11px] font-sans text-[#64726D]">{overview.positiveCount} positive</p>
                </div>
                <div>
                  <span className="text-[#B45309] font-semibold">{overview.neutralPct}%</span>
                  <p className="text-[11px] font-sans text-[#64726D]">{overview.neutralCount} neutral</p>
                </div>
                <div>
                  <span className="text-[#BE123C] font-semibold">{overview.negativePct}%</span>
                  <p className="text-[11px] font-sans text-[#64726D]">{overview.negativeCount} negative</p>
                </div>
              </div>
            </div>
          </div>

          {/* Topic table with inline SVG mini bars */}
          <section className="space-y-2.5">
            <h3 className="font-display text-lg font-semibold">Topic performance</h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E6E3] text-[#64726D]">
                  <th className="py-2 pr-3 font-medium">Topic</th>
                  <th className="py-2 px-3 font-medium w-40">Sentiment balance</th>
                  <th className="py-2 px-3 text-right font-medium">Mentions</th>
                  <th className="py-2 px-3 text-right font-medium">Positive</th>
                  <th className="py-2 pl-3 text-right font-medium">Mean score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFED]">
                {topics.map((t) => (
                  <tr key={t.key}>
                    <td className="py-2 pr-3 font-medium">{t.label}</td>
                    <td className="py-2 px-3">
                      <svg viewBox="0 0 120 10" className="w-28 h-2.5">
                        <rect x="0" y="0" width="120" height="10" rx="2" fill="#ECEFED" />
                        <rect x="0" y="0" width={(t.positivePct / 100) * 120} height="10" fill="#15803D" />
                        <rect x={(t.positivePct / 100) * 120} y="0" width={(t.neutralPct / 100) * 120} height="10" fill="#D97706" />
                        <rect x={((t.positivePct + t.neutralPct) / 100) * 120} y="0" width={(t.negativePct / 100) * 120} height="10" fill="#BE123C" />
                      </svg>
                    </td>
                    <td className="py-2 px-3 text-right font-mono">
                      {t.mentionCount} ({t.mentionPct}%)
                    </td>
                    <td className="py-2 px-3 text-right font-mono text-[#15803D]">
                      {t.positivePct}%
                    </td>
                    <td className="py-2 pl-3 text-right font-mono font-semibold">
                      {t.mentionCount > 0 ? formatSigned(t.avgCompound) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Listings & Neighborhoods */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="space-y-2.5">
              <h3 className="font-display text-lg font-semibold">Top listings</h3>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2E6E3] text-[#64726D]">
                    <th className="py-1.5 pr-2 font-medium">Listing</th>
                    <th className="py-1.5 px-2 text-right font-medium">Reviews</th>
                    <th className="py-1.5 pl-2 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFED]">
                  {listings.slice(0, 6).map((l) => (
                    <tr key={l.listingId}>
                      <td className="py-1.5 pr-2">{l.title}</td>
                      <td className="py-1.5 px-2 text-right font-mono">{l.reviewCount}</td>
                      <td className="py-1.5 pl-2 text-right font-mono font-semibold">
                        {formatSigned(l.avgCompound)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {neighborhoods.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="font-display text-lg font-semibold">Neighborhood rollup</h3>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E6E3] text-[#64726D]">
                      <th className="py-1.5 pr-2 font-medium">Neighborhood</th>
                      <th className="py-1.5 px-2 text-right font-medium">Avg rate</th>
                      <th className="py-1.5 pl-2 text-right font-medium">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEFED]">
                    {neighborhoods.slice(0, 6).map((n) => (
                      <tr key={n.neighborhood}>
                        <td className="py-1.5 pr-2">{n.neighborhood}</td>
                        <td className="py-1.5 px-2 text-right font-mono">
                          {n.avgPrice ? `$${n.avgPrice}` : '—'}
                        </td>
                        <td className="py-1.5 pl-2 text-right font-mono font-semibold">
                          {formatSigned(n.avgCompound)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
          </div>

          {mismatches.length > 0 && (
            <section className="space-y-2 pt-3 border-t border-[#E2E6E3]">
              <h3 className="font-display text-lg font-semibold">
                Notable rating vs. text mismatches ({mismatches.length})
              </h3>
              <ul className="space-y-2 text-xs text-[#475550]">
                {mismatches.slice(0, 3).map((m) => (
                  <li key={m.review.id} className="leading-relaxed">
                    <span className="font-mono font-semibold text-[#14231F]">
                      {m.review.rating?.toFixed(1)}★ vs {formatSigned(m.review.compound)}
                    </span>{' '}
                    — “{m.review.comment}”
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

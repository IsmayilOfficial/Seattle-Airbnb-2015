import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, ArrowRight, Printer, Copy, Check } from 'lucide-react';
import {
  DriverLiftItem,
  ExecutiveTakeaway,
  NeighborhoodMetrics,
  SentimentOverview,
  SentimentThresholds,
  SummaryStats,
} from '../types';

interface BriefingDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetLabel: string;
  takeaway: ExecutiveTakeaway;
  overview: SentimentOverview;
  thresholds: SentimentThresholds;
  neighborhoods: NeighborhoodMetrics[];
  driverLift: DriverLiftItem[];
  summaryStats: SummaryStats;
  mismatchCount: number;
  openFollowUpCount: number;
  starredCount: number;
  onOpenTriage: () => void;
  onCopyDigest?: () => void;
  onCopyMarkdown?: () => void;
}

const TOTAL_SLIDES = 5;

function fmt(n: number, digits = 2): string {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

export const BriefingDeckModal: React.FC<BriefingDeckModalProps> = ({
  isOpen,
  onClose,
  datasetLabel,
  takeaway,
  overview,
  thresholds,
  neighborhoods,
  driverLift,
  summaryStats,
  mismatchCount,
  openFollowUpCount,
  starredCount,
  onOpenTriage,
  onCopyDigest,
  onCopyMarkdown,
}) => {
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (isOpen) setSlide(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(0, s - 1));
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sortedHoods = [...neighborhoods].sort((a, b) => b.avgCompound - a.avgCompound);
  const topHoods = sortedHoods.slice(0, 4);
  const bottomHoods = sortedHoods.slice(-3).reverse();
  const topPosDrivers = driverLift.filter((d) => d.lift > 0).slice(0, 4);
  const topNegDrivers = [...driverLift].filter((d) => d.lift < 0).sort((a, b) => a.lift - b.lift).slice(0, 4);

  const slideLabels = [
    'Executive takeaway',
    'Metrics & split',
    'Neighborhood leaderboard',
    'Drivers & correlation',
    'Watchouts & triage',
  ];

  const handleCopy = () => {
    if (!onCopyDigest) return;
    onCopyDigest();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Presentation briefing deck"
        className="fixed inset-0 z-50 bg-[#F6F7F5] flex flex-col no-print"
      >
        {/* Minimal top chrome */}
        <header className="px-6 sm:px-10 h-16 border-b border-[#E2E6E3] bg-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-lg font-semibold text-[#14231F] whitespace-nowrap">
              Seattle Stays Briefing
            </span>
            <span className="text-[#CBD3CE]">/</span>
            <span className="text-xs text-[#64726D] truncate">{datasetLabel}</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="font-mono text-xs text-[#64726D] tabular-nums hidden sm:inline">
              {slide + 1} / {TOTAL_SLIDES}
            </span>
            {onCopyDigest && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5 text-[#1E5B4C]" />}
                <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy digest'}</span>
              </button>
            )}
            {onCopyMarkdown && (
              <button
                type="button"
                onClick={() => {
                  onCopyMarkdown();
                  setCopiedMd(true);
                  window.setTimeout(() => setCopiedMd(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
                title="Copy formatted Markdown summary for Slack or Notion"
              >
                {copiedMd ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5 text-[#1E5B4C]" />}
                <span className="hidden sm:inline">{copiedMd ? 'Copied MD' : 'Markdown'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              title="Print all 5 slides as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E5B4C]" />
              <span className="hidden sm:inline">Print PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit briefing mode"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E2E6E3] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </header>

      {/* Main slide canvas */}
      <main className="flex-1 flex items-center justify-center px-6 sm:px-12 py-10 overflow-y-auto">
        <div className="w-full max-w-4xl">
          {slide === 0 && (
            <div className="space-y-8">
              <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#1E5B4C]">
                Slide 01 · Executive Summary
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#14231F] leading-[1.12]">
                {takeaway.headline}
              </h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                {takeaway.bullets.map((b) => (
                  <div
                    key={b.label}
                    className="bg-white border border-[#E2E6E3] rounded-xl p-5 space-y-1.5"
                  >
                    <p
                      className={`text-xs font-semibold uppercase tracking-wide ${
                        b.tone === 'warning'
                          ? 'text-[#B45309]'
                          : b.tone === 'positive'
                          ? 'text-[#15803D]'
                          : 'text-[#64726D]'
                      }`}
                    >
                      {b.label}
                    </p>
                    <p className="text-sm text-[#14231F] leading-relaxed">{b.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#1E5B4C] mb-2">
                  Slide 02 · Headline Metrics &amp; Sentiment Split
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14231F]">
                  {overview.total.toLocaleString()} reviews analyzed
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Mean VADER compound</p>
                  <p className="font-mono text-4xl font-semibold text-[#1E5B4C] mt-2 tabular-nums">
                    {fmt(overview.avgCompound, 3)}
                  </p>
                  <p className="text-xs text-[#64726D] mt-2 font-mono">
                    Cutoffs +{thresholds.positive.toFixed(2)} / {thresholds.negative.toFixed(2)}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Positive share</p>
                  <p className="font-mono text-4xl font-semibold text-[#15803D] mt-2 tabular-nums">
                    {overview.positivePct}%
                  </p>
                  <p className="text-xs text-[#64726D] mt-2 font-mono">
                    {overview.positiveCount} reviews
                  </p>
                </div>
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Mean star rating</p>
                  <p className="font-mono text-4xl font-semibold text-[#14231F] mt-2 tabular-nums">
                    {overview.avgRating !== null ? overview.avgRating.toFixed(2) : '—'}
                  </p>
                  <p className="text-xs text-[#64726D] mt-2 font-mono">
                    {overview.ratedCount} rated reviews
                  </p>
                </div>
              </div>

              {/* Clean stacked proportion bar */}
              <div className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-3">
                <div className="h-6 rounded-lg overflow-hidden flex bg-[#ECEFED]">
                  <div
                    className="bg-[#15803D] h-full"
                    style={{ width: `${overview.positivePct}%` }}
                  />
                  <div
                    className="bg-[#D97706] h-full"
                    style={{ width: `${overview.neutralPct}%` }}
                  />
                  <div
                    className="bg-[#BE123C] h-full"
                    style={{ width: `${overview.negativePct}%` }}
                  />
                </div>
                <div className="flex flex-wrap justify-between text-xs font-mono text-[#475550] tabular-nums">
                  <span>Positive {overview.positivePct}% ({overview.positiveCount})</span>
                  <span>Neutral {overview.neutralPct}% ({overview.neutralCount})</span>
                  <span>Negative {overview.negativePct}% ({overview.negativeCount})</span>
                </div>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#1E5B4C] mb-2">
                  Slide 03 · Neighborhood Leaderboard
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14231F]">
                  Where guest satisfaction shines &amp; trails
                </h2>
              </div>

              {neighborhoods.length === 0 ? (
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-8 text-sm text-[#64726D]">
                  No neighborhood metadata is present in this dataset view.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#15803D]">
                      Top performing neighborhoods
                    </h3>
                    <div className="space-y-3">
                      {topHoods.map((n) => (
                        <div key={n.neighborhood} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-[#14231F]">{n.neighborhood}</span>
                            <span className="font-mono text-[#15803D] font-semibold tabular-nums">
                              {fmt(n.avgCompound, 3)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#ECEFED] overflow-hidden">
                            <div
                              className="h-full bg-[#15803D] rounded-full"
                              style={{ width: `${Math.max(8, Math.min(100, ((n.avgCompound + 1) / 2) * 100))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[#BE123C]">
                      Needs attention
                    </h3>
                    <div className="space-y-3">
                      {bottomHoods.map((n) => (
                        <div key={n.neighborhood} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-[#14231F]">{n.neighborhood}</span>
                            <span className="font-mono text-[#BE123C] font-semibold tabular-nums">
                              {fmt(n.avgCompound, 3)}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#ECEFED] overflow-hidden">
                            <div
                              className="h-full bg-[#BE123C] rounded-full"
                              style={{ width: `${Math.max(8, Math.min(100, ((n.avgCompound + 1) / 2) * 100))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {slide === 3 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#1E5B4C] mb-2">
                  Slide 04 · Drivers &amp; Statistical Rigor
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14231F]">
                  Topics &amp; terms moving sentiment most
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#15803D]">
                    Strongest positive lift
                  </h3>
                  {topPosDrivers.length === 0 ? (
                    <p className="text-xs text-[#64726D]">No positive lift drivers in view.</p>
                  ) : (
                    <ul className="divide-y divide-[#ECEFED] text-sm">
                      {topPosDrivers.map((d) => (
                        <li key={d.id} className="py-2.5 flex items-center justify-between">
                          <span className="text-[#14231F] font-medium">{d.label}</span>
                          <span className="font-mono font-semibold text-[#15803D] tabular-nums">
                            {fmt(d.lift, 3)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#BE123C]">
                    Strongest negative drag
                  </h3>
                  {topNegDrivers.length === 0 ? (
                    <p className="text-xs text-[#64726D]">No negative drag drivers in view.</p>
                  ) : (
                    <ul className="divide-y divide-[#ECEFED] text-sm">
                      {topNegDrivers.map((d) => (
                        <li key={d.id} className="py-2.5 flex items-center justify-between">
                          <span className="text-[#14231F] font-medium">{d.label}</span>
                          <span className="font-mono font-semibold text-[#BE123C] tabular-nums">
                            {fmt(d.lift, 3)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E2E6E3] rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center font-mono tabular-nums">
                <div>
                  <p className="font-sans text-[11px] text-[#64726D]">Median</p>
                  <p className="text-lg font-semibold text-[#14231F]">{fmt(summaryStats.median, 3)}</p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-[#64726D]">IQR</p>
                  <p className="text-lg font-semibold text-[#14231F]">{summaryStats.iqr.toFixed(3)}</p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-[#64726D]">Std. Dev</p>
                  <p className="text-lg font-semibold text-[#14231F]">{summaryStats.stdDev.toFixed(3)}</p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-[#64726D]">Rating Pearson r</p>
                  <p className="text-lg font-semibold text-[#1E5B4C]">
                    {summaryStats.ratingCorrelation !== null
                      ? summaryStats.ratingCorrelation.toFixed(2)
                      : '—'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {slide === 4 && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#1E5B4C] mb-2">
                  Slide 05 · Watchouts &amp; Next Actions
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#14231F]">
                  Items queued for host follow-up
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Open Follow-up tags</p>
                  <p className="font-mono text-4xl font-semibold text-[#B45309] mt-2 tabular-nums">
                    {openFollowUpCount}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Rating mismatches</p>
                  <p className="font-mono text-4xl font-semibold text-[#BE123C] mt-2 tabular-nums">
                    {mismatchCount}
                  </p>
                </div>
                <div className="bg-white border border-[#E2E6E3] rounded-xl p-6">
                  <p className="text-xs text-[#64726D]">Starred reviews</p>
                  <p className="font-mono text-4xl font-semibold text-[#1E5B4C] mt-2 tabular-nums">
                    {starredCount}
                  </p>
                </div>
              </div>

              <div className="bg-[#EBF3F0] border border-[#CFE0D9] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#14231F]">Ready to work through the queue?</p>
                  <p className="text-xs text-[#475550] mt-0.5">
                    Jump directly into the Triage tab to resolve items, add analyst notes, draft replies, and export CSV.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTriage();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer shrink-0"
                >
                  Open Triage queue
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer navigation */}
      <footer className="px-6 sm:px-10 h-16 border-t border-[#E2E6E3] bg-white flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          disabled={slide === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#E2E6E3] text-[#14231F] disabled:opacity-35 hover:border-[#1E5B4C] cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <div className="flex items-center gap-2">
          {slideLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setSlide(idx)}
              aria-label={`Slide ${idx + 1}: ${label}`}
              title={label}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === slide ? 'w-7 bg-[#1E5B4C]' : 'w-2 bg-[#CBD3CE] hover:bg-[#8A9A93]'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSlide((s) => Math.min(TOTAL_SLIDES - 1, s + 1))}
          disabled={slide === TOTAL_SLIDES - 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>
      </div>

      {/* Print-only 5-slide PDF export */}
      <div className="hidden briefing-print-deck">
        <div className="briefing-print-slide space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#1E5B4C]">
            Slide 1 of 5 · {datasetLabel}
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#14231F] leading-tight">
            {takeaway.headline}
          </h1>
          <div className="grid grid-cols-2 gap-4 pt-4">
            {takeaway.bullets.map((b) => (
              <div key={b.label} className="border border-[#E2E6E3] rounded-xl p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#1E5B4C]">
                  {b.label}
                </p>
                <p className="text-sm text-[#14231F]">{b.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="briefing-print-slide space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#1E5B4C]">
            Slide 2 of 5 · Headline Metrics &amp; Split
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#14231F]">
            {overview.total.toLocaleString()} reviews analyzed
          </h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Mean VADER compound</p>
              <p className="font-mono text-3xl font-semibold text-[#1E5B4C] mt-1">{fmt(overview.avgCompound, 3)}</p>
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Positive share</p>
              <p className="font-mono text-3xl font-semibold text-[#15803D] mt-1">{overview.positivePct}%</p>
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Mean star rating</p>
              <p className="font-mono text-3xl font-semibold text-[#14231F] mt-1">
                {overview.avgRating !== null ? overview.avgRating.toFixed(2) : '—'}
              </p>
            </div>
          </div>
          <p className="font-mono text-sm text-[#475550]">
            Positive: {overview.positivePct}% ({overview.positiveCount}) · Neutral: {overview.neutralPct}% ({overview.neutralCount}) · Negative: {overview.negativePct}% ({overview.negativeCount})
          </p>
        </div>

        <div className="briefing-print-slide space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#1E5B4C]">
            Slide 3 of 5 · Neighborhood Leaderboard
          </p>
          <div className="grid grid-cols-2 gap-6">
            <div className="border border-[#E2E6E3] rounded-xl p-5 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#15803D]">Top performing</h3>
              {topHoods.map((n) => (
                <div key={n.neighborhood} className="flex justify-between text-sm">
                  <span>{n.neighborhood}</span>
                  <span className="font-mono font-semibold text-[#15803D]">{fmt(n.avgCompound, 3)}</span>
                </div>
              ))}
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#BE123C]">Needs attention</h3>
              {bottomHoods.map((n) => (
                <div key={n.neighborhood} className="flex justify-between text-sm">
                  <span>{n.neighborhood}</span>
                  <span className="font-mono font-semibold text-[#BE123C]">{fmt(n.avgCompound, 3)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="briefing-print-slide space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#1E5B4C]">
            Slide 4 of 5 · Drivers &amp; Statistics
          </p>
          <div className="grid grid-cols-2 gap-6">
            <div className="border border-[#E2E6E3] rounded-xl p-5 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#15803D]">Positive lift</h3>
              {topPosDrivers.map((d) => (
                <div key={d.id} className="flex justify-between text-sm">
                  <span>{d.label}</span>
                  <span className="font-mono font-semibold text-[#15803D]">{fmt(d.lift, 3)}</span>
                </div>
              ))}
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5 space-y-2">
              <h3 className="text-xs font-semibold uppercase text-[#BE123C]">Negative drag</h3>
              {topNegDrivers.map((d) => (
                <div key={d.id} className="flex justify-between text-sm">
                  <span>{d.label}</span>
                  <span className="font-mono font-semibold text-[#BE123C]">{fmt(d.lift, 3)}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="font-mono text-xs text-[#475550]">
            Median {fmt(summaryStats.median, 3)} · IQR {summaryStats.iqr.toFixed(3)} · Std Dev {summaryStats.stdDev.toFixed(3)} · Rating Pearson r {summaryStats.ratingCorrelation !== null ? summaryStats.ratingCorrelation.toFixed(2) : '—'}
          </p>
        </div>

        <div className="briefing-print-slide space-y-6">
          <p className="font-mono text-xs uppercase tracking-widest text-[#1E5B4C]">
            Slide 5 of 5 · Watchouts &amp; Action Queue
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Open Follow-up tags</p>
              <p className="font-mono text-3xl font-semibold text-[#B45309] mt-1">{openFollowUpCount}</p>
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Rating mismatches</p>
              <p className="font-mono text-3xl font-semibold text-[#BE123C] mt-1">{mismatchCount}</p>
            </div>
            <div className="border border-[#E2E6E3] rounded-xl p-5">
              <p className="text-xs text-[#64726D]">Starred reviews</p>
              <p className="font-mono text-3xl font-semibold text-[#1E5B4C] mt-1">{starredCount}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import { Bell, AlertTriangle, ShieldAlert, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ReviewRecord, TabKey, TriggeredAlert, UrgencySignal } from '../types';

interface HeaderProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenImporter: () => void;
  followUpCount?: number;
  triggeredAlerts?: TriggeredAlert[];
  criticalUrgencySignals?: UrgencySignal[];
  onInspectAlert?: (alert: TriggeredAlert) => void;
  onInspectReview?: (review: ReviewRecord) => void;
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'listings', label: 'Listings' },
  { key: 'compare', label: 'Compare' },
  { key: 'keywords', label: 'Keywords' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'triage', label: 'Triage' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenImporter,
  followUpCount = 0,
  triggeredAlerts = [],
  criticalUrgencySignals = [],
  onInspectAlert,
  onInspectReview,
}) => {
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const totalBellCount = triggeredAlerts.length + criticalUrgencySignals.length;

  useEffect(() => {
    if (!bellOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBellOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [bellOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E6E3] no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="font-display text-xl font-semibold tracking-tight text-[#14231F] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#1E5B4C] transition-colors"
        >
          Seattle Stays
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            const showBadge = item.key === 'triage' && followUpCount > 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                className={`relative h-full flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1E5B4C] font-semibold'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                <span>{item.label}</span>
                {showBadge && (
                  <span
                    className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] tabular-nums leading-none"
                    title={`${followUpCount} open Follow-up review${followUpCount === 1 ? '' : 's'}`}
                  >
                    {followUpCount}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1E5B4C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Alert bell popover + Import CSV */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={() => setBellOpen((v) => !v)}
              aria-label={`Active alerts and urgency notifications (${totalBellCount})`}
              aria-expanded={bellOpen}
              className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${
                bellOpen
                  ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                  : totalBellCount > 0
                  ? 'bg-[#FFF1F2]/70 border-[#FECDD3] text-[#BE123C] hover:border-[#BE123C]'
                  : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
              }`}
            >
              <Bell className="w-4 h-4" />
              {totalBellCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#BE123C] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {totalBellCount > 99 ? '99+' : totalBellCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E6E3] rounded-xl shadow-xl z-50 overflow-hidden text-xs">
                <div className="px-4 py-3 border-b border-[#E2E6E3] bg-[#FAFBF9] flex items-center justify-between">
                  <span className="font-semibold text-[#14231F]">
                    Active alerts &amp; urgency ({totalBellCount})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      onSelectTab('triage');
                    }}
                    className="text-[11px] font-semibold text-[#1E5B4C] hover:underline cursor-pointer"
                  >
                    Open Triage →
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#ECEFED]">
                  {totalBellCount === 0 ? (
                    <div className="p-6 text-center text-[#64726D] space-y-1">
                      <CheckCircle2 className="w-6 h-6 text-[#15803D] mx-auto" />
                      <p className="font-medium text-[#14231F]">All clear</p>
                      <p className="text-[11px]">
                        No watchlist rules or critical urgency flags triggered right now.
                      </p>
                    </div>
                  ) : (
                    <>
                      {criticalUrgencySignals.slice(0, 4).map((sig) => (
                        <button
                          key={`urg-${sig.review.id}`}
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            onInspectReview?.(sig.review);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#FAFBF9] flex items-start justify-between gap-2.5 cursor-pointer"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-[#BE123C] inline-flex items-center gap-1">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>{sig.categoryLabel}</span>
                            </p>
                            <p className="font-medium text-[#14231F] truncate">{sig.listingTitle}</p>
                            <p className="text-[11px] text-[#64726D] line-clamp-1">
                              “{sig.review.comment}”
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#64726D] shrink-0 mt-1" />
                        </button>
                      ))}

                      {triggeredAlerts.slice(0, 5).map((alert, idx) => (
                        <button
                          key={`alt-${alert.ruleId}-${idx}`}
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            onInspectAlert?.(alert);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#FAFBF9] flex items-start justify-between gap-2.5 cursor-pointer"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-[#B45309] inline-flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>{alert.ruleName}</span>
                            </p>
                            <p className="font-medium text-[#14231F] truncate">
                              {alert.subjectLabel}
                            </p>
                            <p className="text-[11px] text-[#64726D]">{alert.message}</p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-[#64726D] shrink-0 mt-1" />
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenImporter}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Import CSV
          </button>
        </div>
      </div>
    </header>
  );
};

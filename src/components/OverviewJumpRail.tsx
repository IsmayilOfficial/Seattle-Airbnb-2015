import React, { useState } from 'react';
import { Compass, ArrowUp } from 'lucide-react';
import { OverviewMode } from '../types';

interface OverviewJumpRailProps {
  overviewMode: OverviewMode;
  hasActiveFilters?: boolean;
}

interface JumpTarget {
  id: string;
  label: string;
  modes: OverviewMode[];
}

const JUMP_TARGETS: JumpTarget[] = [
  { id: 'sec-overview-alerts', label: 'Alerts & Urgency', modes: ['all', 'executive', 'ops'] },
  { id: 'sec-overview-journey', label: 'Metrics & Journey', modes: ['all', 'executive', 'ops'] },
  { id: 'sec-overview-trends', label: 'Trends & Drift', modes: ['all', 'executive', 'ops'] },
  { id: 'sec-overview-simulator', label: 'Simulator & Pricing', modes: ['all', 'pricing', 'ops'] },
  { id: 'sec-overview-topics', label: 'Topics & Disclaimers', modes: ['all', 'ops'] },
  { id: 'sec-overview-listings', label: 'Listings & Health', modes: ['all', 'pricing'] },
];

export const OverviewJumpRail: React.FC<OverviewJumpRailProps> = ({
  overviewMode,
  hasActiveFilters = false,
}) => {
  const [activeId, setActiveId] = useState<string>('sec-overview-alerts');

  const visibleTargets = JUMP_TARGETS.filter((t) => t.modes.includes(overviewMode));
  if (visibleTargets.length <= 1) return null;

  const handleJump = (id: string) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <nav
      aria-label="Overview section jump rail"
      className={`sticky ${
        hasActiveFilters ? 'top-[108px]' : 'top-[68px]'
      } z-20 bg-white/95 backdrop-blur border border-[#E2E6E3] rounded-xl px-3 py-2 shadow-xs flex items-center justify-between gap-2 no-print`}
    >
      <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#64726D] px-1.5 shrink-0">
          <Compass className="w-3.5 h-3.5 text-[#1E5B4C]" />
          <span className="hidden sm:inline">Jump:</span>
        </span>
        {visibleTargets.map((target) => {
          const isCurrent = activeId === target.id;
          return (
            <button
              key={target.id}
              type="button"
              onClick={() => handleJump(target.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isCurrent
                  ? 'bg-[#EBF3F0] border border-[#CFE0D9] text-[#1E5B4C] font-semibold'
                  : 'border border-transparent text-[#475550] hover:bg-[#FAFBF9] hover:border-[#E2E6E3] hover:text-[#14231F]'
              }`}
            >
              {target.label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Scroll back to top"
        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-[#FAFBF9] text-[11px] font-medium text-[#475550] shrink-0 cursor-pointer"
      >
        <ArrowUp className="w-3 h-3" />
        <span className="hidden sm:inline">Top</span>
      </button>
    </nav>
  );
};

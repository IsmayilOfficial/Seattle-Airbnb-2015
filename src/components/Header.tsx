import React from 'react';
import { TabKey } from '../types';

interface HeaderProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onOpenImporter: () => void;
  followUpCount?: number;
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
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E6E3] no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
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

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenImporter}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Import CSV
          </button>
        </div>
      </div>

      {/* Compact horizontal nav for mobile only */}
      <nav
        aria-label="Mobile"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-[#F0F2F0]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          const showBadge = item.key === 'triage' && followUpCount > 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors inline-flex items-center gap-1 ${
                isActive
                  ? 'border-[#1E5B4C] text-[#1E5B4C] font-semibold'
                  : 'border-transparent text-[#475550]'
              }`}
            >
              <span>{item.label}</span>
              {showBadge && (
                <span className="font-mono text-[10px] font-semibold px-1 rounded bg-[#FFFBEB] text-[#B45309] leading-tight">
                  {followUpCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};

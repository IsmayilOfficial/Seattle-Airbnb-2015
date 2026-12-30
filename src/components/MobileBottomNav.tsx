import React from 'react';
import {
  LayoutDashboard,
  Building2,
  GitCompare,
  Hash,
  MessageSquareText,
  ListChecks,
} from 'lucide-react';
import { TabKey } from '../types';

interface MobileBottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  followUpCount?: number;
}

const ITEMS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'listings', label: 'Listings', icon: Building2 },
  { key: 'compare', label: 'Compare', icon: GitCompare },
  { key: 'keywords', label: 'Words', icon: Hash },
  { key: 'reviews', label: 'Reviews', icon: MessageSquareText },
  { key: 'triage', label: 'Triage', icon: ListChecks },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  followUpCount = 0,
}) => {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E2E6E3] no-print"
    >
      <div className="grid grid-cols-6 h-14">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          const showBadge = item.key === 'triage' && followUpCount > 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#1E5B4C] font-semibold' : 'text-[#64726D]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-2 h-[2px] rounded-b bg-[#1E5B4C]"
                />
              )}
              <span className="relative">
                <Icon className="w-4 h-4" />
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 font-mono text-[9px] font-bold px-1 rounded-full bg-[#B45309] text-white leading-tight min-w-[14px] text-center">
                    {followUpCount > 99 ? '99+' : followUpCount}
                  </span>
                )}
              </span>
              <span className="truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

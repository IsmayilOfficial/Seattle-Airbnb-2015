import React from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface CollapsibleGroupProps {
  id: string;
  title: string;
  subtitle: string;
  summary?: string;
  collapsed: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
}

export const CollapsibleGroup: React.FC<CollapsibleGroupProps> = ({
  id,
  title,
  subtitle,
  summary,
  collapsed,
  onToggle,
  children,
}) => {
  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={!collapsed}
        className="w-full flex items-center justify-between gap-4 py-2.5 px-1 border-b border-[#DCE2DE] text-left group cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {collapsed ? (
            <ChevronRight className="w-4 h-4 text-[#64726D] group-hover:text-[#1E5B4C] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#1E5B4C] shrink-0" />
          )}
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-[#14231F] group-hover:text-[#1E5B4C] transition-colors leading-tight">
              {title}
            </h2>
            <p className="text-xs text-[#64726D] truncate">{subtitle}</p>
          </div>
        </div>
        {summary && (
          <span className="font-mono text-[11px] text-[#475550] shrink-0 hidden sm:inline tabular-nums">
            {summary}
          </span>
        )}
      </button>

      {!collapsed && <div className="space-y-6">{children}</div>}
    </div>
  );
};

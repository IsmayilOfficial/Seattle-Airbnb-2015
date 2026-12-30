import React from 'react';
import { Layers, Briefcase, Wrench, DollarSign } from 'lucide-react';
import { OverviewMode } from '../types';

interface OverviewModeBarProps {
  mode: OverviewMode;
  onChangeMode: (mode: OverviewMode) => void;
}

const MODES: Array<{
  key: OverviewMode;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'all',
    label: 'All views',
    description: 'Full analytics workspace across executive, ops, and pricing.',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  {
    key: 'executive',
    label: 'Executive',
    description: 'KPIs, alerts, revenue risk, trends, and Superhost health.',
    icon: <Briefcase className="w-3.5 h-3.5" />,
  },
  {
    key: 'ops',
    label: 'Ops & triage',
    description: 'Auto-triage rules, SOP checklist, topic velocity, clusters, and host rollup.',
    icon: <Wrench className="w-3.5 h-3.5" />,
  },
  {
    key: 'pricing',
    label: 'Pricing & gaps',
    description: 'Value scatter, nightly sweet-spot elasticity, and neighborhood benchmarks.',
    icon: <DollarSign className="w-3.5 h-3.5" />,
  },
];

export const OverviewModeBar: React.FC<OverviewModeBarProps> = ({ mode, onChangeMode }) => {
  const activeMeta = MODES.find((m) => m.key === mode) ?? MODES[0];

  return (
    <div className="bg-white border border-[#E2E6E3] rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D] mr-1">
          Overview mode:
        </span>
        {MODES.map((m) => {
          const active = mode === m.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => onChangeMode(m.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1E5B4C] border-[#1E5B4C] text-white'
                  : 'bg-[#F6F7F5] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F]'
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#64726D]">{activeMeta.description}</p>
    </div>
  );
};

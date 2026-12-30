import React from 'react';
import { AlertTriangle, Clock, Layers, ShieldAlert } from 'lucide-react';
import { PersonaPresetKey } from '../types';

interface QuickSliceBarProps {
  activePreset: PersonaPresetKey;
  onSelectPreset: (preset: PersonaPresetKey) => void;
  counts: {
    all: number;
    atRisk: number;
    mismatches: number;
    recent: number;
  };
}

export const QuickSliceBar: React.FC<QuickSliceBarProps> = ({
  activePreset,
  onSelectPreset,
  counts,
}) => {
  const items: Array<{
    key: PersonaPresetKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    activeTone: string;
  }> = [
    {
      key: 'all',
      label: 'All reviews',
      count: counts.all,
      icon: Layers,
      activeTone: 'bg-[#1E5B4C] border-[#1E5B4C] text-white',
    },
    {
      key: 'at_risk',
      label: 'At-Risk',
      count: counts.atRisk,
      icon: ShieldAlert,
      activeTone: 'bg-[#BE123C] border-[#BE123C] text-white',
    },
    {
      key: 'mismatches',
      label: 'Mismatches',
      count: counts.mismatches,
      icon: AlertTriangle,
      activeTone: 'bg-[#B45309] border-[#B45309] text-white',
    },
    {
      key: 'recent',
      label: 'Recent 90d',
      count: counts.recent,
      icon: Clock,
      activeTone: 'bg-[#2B5964] border-[#2B5964] text-white',
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 no-print" role="group" aria-label="Quick-slice persona presets">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64726D] mr-1">
        Quick slice
      </span>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activePreset === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelectPreset(item.key)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              active
                ? item.activeTone
                : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{item.label}</span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                active ? 'text-white/85' : 'text-[#64726D]'
              }`}
            >
              {item.count}
            </span>
          </button>
        );
      })}
    </div>
  );
};

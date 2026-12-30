import React from 'react';
import { X, RotateCcw, Eye } from 'lucide-react';
import { OverviewSectionVisibility } from '../types';
import { DEFAULT_OVERVIEW_SECTIONS } from '../services/storage';

interface OverviewConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  sections: OverviewSectionVisibility;
  onChangeSections: (next: OverviewSectionVisibility) => void;
}

const SECTION_META: Array<{
  key: keyof OverviewSectionVisibility;
  label: string;
  description: string;
}> = [
  { key: 'executiveTakeaway', label: 'Executive takeaway banner', description: 'Auto-generated plain-English summary of sentiment, gaps, and triage' },
  { key: 'metrics', label: 'Headline metrics', description: 'KPI cards for average sentiment, ratings, and split counts' },
  { key: 'distribution', label: 'Distribution & listing chart', description: 'Sentiment split donut, score histogram, and top listing bars' },
  { key: 'mapAndRatings', label: 'Seattle map & star ratings', description: 'Interactive neighborhood map with metric switcher and 1–5★ bars' },
  { key: 'trends', label: 'Monthly trends', description: 'Time-series polarity and review volume chart with 3-mo MA toggle' },
  { key: 'sparklines', label: 'Neighborhood sparkline grid', description: 'Small-multiples monthly sentiment trajectories per neighborhood' },
  { key: 'seasonality', label: 'Seasons & day-of-week', description: 'Seasonal and weekday sentiment breakdown chart' },
  { key: 'driverLiftAndStats', label: 'Driver lift & summary stats', description: 'Topic/term lift diverging bars and quartile statistics panel' },
  { key: 'periodCompare', label: 'Period comparison (H1 vs. H2)', description: 'Date-window filter and half-year momentum deltas' },
  { key: 'valueAndMismatches', label: 'Price value & mismatches', description: 'Price vs. sentiment scatter plot and rating mismatch detector' },
  { key: 'breakdowns', label: 'Room type & host performance', description: 'Breakdown charts comparing room types and hosts' },
  { key: 'topics', label: 'Topic insights', description: 'Cross-filterable theme cards and custom topic trigger' },
  { key: 'topicCoOccurrence', label: 'Topic co-occurrence matrix', description: 'Symmetric heatmap showing which topics appear together' },
  { key: 'phraseContrast', label: 'Positive vs. negative phrase contrast', description: 'Distinctive praise phrases contrasted against complaint terms' },
  { key: 'listingsAndKeywords', label: 'Listings table & word cloud', description: 'Compact rollup table and frequent keywords/bigrams' },
  { key: 'healthAudit', label: 'Dataset health audit', description: 'Duplicates, deduplication, missing ratings/dates, and outliers' },
];

const LAYOUT_PRESETS: Array<{
  id: string;
  label: string;
  config: OverviewSectionVisibility;
}> = [
  {
    id: 'executive',
    label: 'Executive',
    config: {
      executiveTakeaway: true,
      metrics: true,
      distribution: true,
      mapAndRatings: true,
      trends: true,
      sparklines: true,
      seasonality: false,
      driverLiftAndStats: false,
      periodCompare: true,
      valueAndMismatches: false,
      breakdowns: false,
      topics: false,
      topicCoOccurrence: false,
      phraseContrast: false,
      listingsAndKeywords: true,
      healthAudit: false,
    },
  },
  {
    id: 'host_ops',
    label: 'Host Ops',
    config: {
      executiveTakeaway: true,
      metrics: true,
      distribution: false,
      mapAndRatings: false,
      trends: false,
      sparklines: true,
      seasonality: false,
      driverLiftAndStats: false,
      periodCompare: false,
      valueAndMismatches: true,
      breakdowns: true,
      topics: true,
      topicCoOccurrence: false,
      phraseContrast: true,
      listingsAndKeywords: true,
      healthAudit: true,
    },
  },
  {
    id: 'research',
    label: 'Research',
    config: {
      executiveTakeaway: false,
      metrics: true,
      distribution: true,
      mapAndRatings: false,
      trends: true,
      sparklines: false,
      seasonality: true,
      driverLiftAndStats: true,
      periodCompare: true,
      valueAndMismatches: true,
      breakdowns: false,
      topics: true,
      topicCoOccurrence: true,
      phraseContrast: true,
      listingsAndKeywords: false,
      healthAudit: true,
    },
  },
  {
    id: 'all',
    label: 'All sections',
    config: { ...DEFAULT_OVERVIEW_SECTIONS },
  },
];

export const OverviewConfigModal: React.FC<OverviewConfigModalProps> = ({
  isOpen,
  onClose,
  sections,
  onChangeSections,
}) => {
  if (!isOpen) return null;

  const visibleCount = SECTION_META.filter((s) => sections[s.key]).length;

  const handleToggle = (key: keyof OverviewSectionVisibility) => {
    onChangeSections({ ...sections, [key]: !sections[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Customize overview sections"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Customize overview layout
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Choose which analytical sections appear on Overview ({visibleCount} of {SECTION_META.length} visible). Saved locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close layout customizer"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#FAFBF9] border-b border-[#E2E6E3] flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D] mr-1">
            Presets
          </span>
          {LAYOUT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChangeSections({ ...preset.config })}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto divide-y divide-[#ECEFED] px-6 py-2">
          {SECTION_META.map((item) => {
            const enabled = sections[item.key];
            return (
              <label
                key={item.key}
                className="py-3 flex items-center justify-between gap-4 cursor-pointer select-none"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#14231F]">{item.label}</p>
                  <p className="text-xs text-[#64726D]">{item.description}</p>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={() => handleToggle(item.key)}
                  className="w-4 h-4 accent-[#1E5B4C] shrink-0 cursor-pointer"
                />
              </label>
            );
          })}
        </div>

        <div className="px-6 py-4 border-t border-[#E2E6E3] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeSections({ ...DEFAULT_OVERVIEW_SECTIONS })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475550] hover:text-[#1E5B4C] cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Show all
            </button>
            <button
              type="button"
              onClick={() => onChangeSections({ ...DEFAULT_OVERVIEW_SECTIONS })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475550] hover:text-[#1E5B4C] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset defaults
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

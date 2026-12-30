import React, { useState, useRef, useEffect } from 'react';
import { SlidersHorizontal, PenLine, X, ChevronDown, Trash2 } from 'lucide-react';
import {
  ActiveFilters,
  SavedCustomDataset,
  SentimentThresholds,
} from '../types';
import { THRESHOLD_PRESETS } from '../services/vaderSentiment';
import { TOPIC_DEFINITIONS } from '../services/textAnalytics';

interface WorkspaceBarProps {
  activeDatasetId: string;
  onSelectDataset: (datasetId: string) => void;
  seattleCount: number;
  repoCount: number;
  customDatasets: SavedCustomDataset[];
  onDeleteCustomDataset: (datasetId: string) => void;
  thresholds: SentimentThresholds;
  onChangeThresholds: (next: SentimentThresholds) => void;
  onOpenSandbox: () => void;
  filters: ActiveFilters;
  onUpdateFilters: (patch: Partial<ActiveFilters>) => void;
  onClearAllFilters: () => void;
  filteredCount: number;
  totalCount: number;
  listingTitleMap: Record<string, string>;
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  activeDatasetId,
  onSelectDataset,
  seattleCount,
  repoCount,
  customDatasets,
  onDeleteCustomDataset,
  thresholds,
  onChangeThresholds,
  onOpenSandbox,
  filters,
  onUpdateFilters,
  onClearAllFilters,
  filteredCount,
  totalCount,
  listingTitleMap,
}) => {
  const [thresholdOpen, setThresholdOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setThresholdOpen(false);
      }
    };
    if (thresholdOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [thresholdOpen]);

  const hasActiveFilters =
    filters.sentiment !== 'all' ||
    Boolean(filters.listingId) ||
    Boolean(filters.neighborhood) ||
    Boolean(filters.topic) ||
    Boolean(filters.keyword) ||
    Boolean(filters.scoreRange) ||
    Boolean(filters.search.trim());

  const topicLabel = filters.topic
    ? TOPIC_DEFINITIONS.find((t) => t.key === filters.topic)?.label ?? filters.topic
    : '';

  const matchingPreset = THRESHOLD_PRESETS.find(
    (p) =>
      Math.abs(p.thresholds.positive - thresholds.positive) < 0.001 &&
      Math.abs(p.thresholds.negative - thresholds.negative) < 0.001
  );

  return (
    <div className="space-y-3">
      {/* Main single-row workspace toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-4 border-b border-[#E2E6E3]">
        {/* Dataset switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Dataset selector"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EAECE9]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDatasetId === 'seattle_airbnb'}
              onClick={() => onSelectDataset('seattle_airbnb')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDatasetId === 'seattle_airbnb'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              Seattle Airbnb ({seattleCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeDatasetId === 'repo_comments'}
              onClick={() => onSelectDataset('repo_comments')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDatasetId === 'repo_comments'
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              Repo CSV Comments ({repoCount})
            </button>
            {customDatasets.map((ds) => (
              <div key={ds.id} className="inline-flex items-center">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeDatasetId === ds.id}
                  onClick={() => onSelectDataset(ds.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate cursor-pointer ${
                    activeDatasetId === ds.id
                      ? 'bg-white text-[#14231F] shadow-sm'
                      : 'text-[#475550] hover:text-[#14231F]'
                  }`}
                  title={ds.name}
                >
                  {ds.name} ({ds.reviews.length})
                </button>
                {activeDatasetId === ds.id && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomDataset(ds.id)}
                    aria-label={`Delete ${ds.name}`}
                    className="ml-0.5 p-1 text-[#64726D] hover:text-[#BE123C] transition-colors cursor-pointer"
                    title="Remove saved dataset"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Threshold control + live sandbox trigger */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setThresholdOpen((v) => !v)}
              aria-expanded={thresholdOpen}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#CBD3CE] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E5B4C]" />
              <span>Thresholds:</span>
              <span className="font-mono text-[#1E5B4C]">
                +{thresholds.positive.toFixed(2)} / {thresholds.negative.toFixed(2)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#64726D]" />
            </button>

            {thresholdOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E6E3] rounded-xl shadow-lg p-5 z-50 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#14231F]">
                    VADER Sentiment Cutoffs
                  </h3>
                  <p className="text-xs text-[#64726D] mt-0.5">
                    Adjust how compound scores classify reviews as positive, neutral, or negative. Changes update every chart live.
                  </p>
                </div>

                {/* Preset buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {THRESHOLD_PRESETS.map((preset) => {
                    const isActive = matchingPreset?.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onChangeThresholds(preset.thresholds)}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#1E5B4C] text-white border-[#1E5B4C]'
                            : 'bg-[#F6F7F5] text-[#475550] border-[#E2E6E3] hover:border-[#CBD3CE] hover:text-[#14231F]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Fine-tune sliders */}
                <div className="space-y-4 pt-2 border-t border-[#E2E6E3]">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <label htmlFor="pos-threshold" className="font-medium text-[#14231F]">
                        Positive above
                      </label>
                      <span className="font-mono font-semibold text-[#15803D]">
                        +{thresholds.positive.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="pos-threshold"
                      type="range"
                      min={0.05}
                      max={0.85}
                      step={0.05}
                      value={thresholds.positive}
                      onChange={(e) =>
                        onChangeThresholds({
                          ...thresholds,
                          positive: Number(e.target.value),
                        })
                      }
                      className="w-full threshold-slider"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <label htmlFor="neg-threshold" className="font-medium text-[#14231F]">
                        Negative below
                      </label>
                      <span className="font-mono font-semibold text-[#BE123C]">
                        {thresholds.negative.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="neg-threshold"
                      type="range"
                      min={-0.85}
                      max={-0.05}
                      step={0.05}
                      value={thresholds.negative}
                      onChange={(e) =>
                        onChangeThresholds({
                          ...thresholds,
                          negative: Number(e.target.value),
                        })
                      }
                      className="w-full threshold-slider"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E6E3] flex items-center justify-between text-xs text-[#64726D]">
                  <span>Neutral band</span>
                  <span className="font-mono text-[#14231F]">
                    {thresholds.negative.toFixed(2)} to +{thresholds.positive.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSandbox}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            Score text
          </button>
        </div>
      </div>

      {/* Interactive Cross-Filter Bar (appears only when filters are active) */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#EBF3F0] border border-[#CFE0D9] text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#14231F]">
              Cross-filter active · Showing{' '}
              <span className="font-mono font-semibold">{filteredCount}</span> of{' '}
              <span className="font-mono">{totalCount}</span> reviews
            </span>

            {filters.sentiment !== 'all' && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ sentiment: 'all' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Sentiment: <strong className="capitalize">{filters.sentiment}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.neighborhood && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ neighborhood: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Neighborhood: <strong>{filters.neighborhood}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.listingId && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ listingId: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer max-w-[260px]"
              >
                <span className="truncate">
                  Listing: <strong>{listingTitleMap[filters.listingId] ?? filters.listingId}</strong>
                </span>
                <X className="w-3 h-3 text-[#64726D] shrink-0" />
              </button>
            )}

            {filters.topic && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ topic: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Topic: <strong>{topicLabel}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.keyword && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ keyword: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Keyword: <strong>{filters.keyword}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.scoreRange && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ scoreRange: null })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer font-mono"
              >
                Score: <strong>{filters.scoreRange.label}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.search.trim() && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ search: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Search: <strong>{filters.search}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClearAllFilters}
            className="text-xs font-semibold text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
};

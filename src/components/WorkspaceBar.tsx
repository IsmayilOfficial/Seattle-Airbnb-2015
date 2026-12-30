import React, { useState, useRef, useEffect } from 'react';
import {
  SlidersHorizontal,
  PenLine,
  X,
  ChevronDown,
  Trash2,
  Pencil,
  Check,
  Printer,
  Search,
  Bookmark,
  Rows3,
  Share2,
  LayoutGrid,
  BookOpenCheck,
  Camera,
  Presentation,
} from 'lucide-react';
import {
  ActiveFilters,
  DensityMode,
  SavedBookmark,
  SavedCustomDataset,
  SentimentThresholds,
  TopicDefinition,
} from '../types';
import { THRESHOLD_PRESETS } from '../services/vaderSentiment';

interface WorkspaceBarProps {
  activeDatasetId: string;
  onSelectDataset: (datasetId: string) => void;
  seattleCount: number;
  repoCount: number;
  customDatasets: SavedCustomDataset[];
  onRenameCustomDataset: (datasetId: string, nextName: string) => void;
  onDeleteCustomDataset: (datasetId: string) => void;
  thresholds: SentimentThresholds;
  onChangeThresholds: (next: SentimentThresholds) => void;
  onOpenSandbox: () => void;
  onOpenReport: () => void;
  onOpenCommand: () => void;
  onOpenCustomizeOverview: () => void;
  onOpenLexicon: () => void;
  lexiconOverrideCount: number;
  onOpenSnapshots: () => void;
  snapshotsCount: number;
  onOpenBriefing: () => void;
  onShareView: () => void;
  shareCopied: boolean;
  density: DensityMode;
  onToggleDensity: () => void;
  bookmarks: SavedBookmark[];
  onSaveBookmark: (name: string) => void;
  onApplyBookmark: (bookmark: SavedBookmark) => void;
  onDeleteBookmark: (id: string) => void;
  topicDefinitions: TopicDefinition[];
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
  onRenameCustomDataset,
  onDeleteCustomDataset,
  thresholds,
  onChangeThresholds,
  onOpenSandbox,
  onOpenReport,
  onOpenCommand,
  onOpenCustomizeOverview,
  onOpenLexicon,
  lexiconOverrideCount,
  onOpenSnapshots,
  snapshotsCount,
  onOpenBriefing,
  onShareView,
  shareCopied,
  density,
  onToggleDensity,
  bookmarks,
  onSaveBookmark,
  onApplyBookmark,
  onDeleteBookmark,
  topicDefinitions,
  filters,
  onUpdateFilters,
  onClearAllFilters,
  filteredCount,
  totalCount,
  listingTitleMap,
}) => {
  const [thresholdOpen, setThresholdOpen] = useState(false);
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [bookmarkName, setBookmarkName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);
  const bookmarkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setThresholdOpen(false);
      }
      if (bookmarkRef.current && !bookmarkRef.current.contains(e.target as Node)) {
        setBookmarkOpen(false);
      }
    };
    if (thresholdOpen || bookmarkOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [thresholdOpen, bookmarkOpen]);

  const hasActiveFilters =
    filters.sentiment !== 'all' ||
    Boolean(filters.listingId) ||
    Boolean(filters.neighborhood) ||
    Boolean(filters.topic) ||
    Boolean(filters.topicB) ||
    Boolean(filters.keyword) ||
    Boolean(filters.month) ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.rating !== null ||
    filters.mismatchOnly ||
    filters.starredOnly ||
    Boolean(filters.tag) ||
    Boolean(filters.scoreRange) ||
    Boolean(filters.search.trim());

  const topicLabel = filters.topic
    ? topicDefinitions.find((t) => t.key === filters.topic)?.label ?? filters.topic
    : '';

  const matchingPreset = THRESHOLD_PRESETS.find(
    (p) =>
      Math.abs(p.thresholds.positive - thresholds.positive) < 0.001 &&
      Math.abs(p.thresholds.negative - thresholds.negative) < 0.001
  );

  const commitRename = (id: string) => {
    if (renameDraft.trim()) {
      onRenameCustomDataset(id, renameDraft.trim());
    }
    setRenamingId(null);
  };

  const handleSaveBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookmarkName.trim()) return;
    onSaveBookmark(bookmarkName.trim());
    setBookmarkName('');
  };

  return (
    <div className="space-y-3 no-print">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-4 border-b border-[#E2E6E3]">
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
            {customDatasets.map((ds) => {
              const isSelected = activeDatasetId === ds.id;
              const isRenaming = renamingId === ds.id;

              return (
                <div key={ds.id} className="inline-flex items-center">
                  {isRenaming ? (
                    <div className="inline-flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-md shadow-sm">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(ds.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        autoFocus
                        className="w-28 text-xs text-[#14231F] px-1 py-0.5 border border-[#1E5B4C] rounded"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(ds.id)}
                        aria-label="Save dataset name"
                        className="p-0.5 text-[#15803D] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        aria-label="Cancel rename"
                        className="p-0.5 text-[#64726D] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => onSelectDataset(ds.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate cursor-pointer ${
                          isSelected
                            ? 'bg-white text-[#14231F] shadow-sm'
                            : 'text-[#475550] hover:text-[#14231F]'
                        }`}
                        title={ds.name}
                      >
                        {ds.name} ({ds.reviews.length})
                      </button>
                      {isSelected && (
                        <span className="inline-flex items-center ml-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(ds.id);
                              setRenameDraft(ds.name);
                            }}
                            aria-label={`Rename ${ds.name}`}
                            className="p-1 text-[#64726D] hover:text-[#1E5B4C] transition-colors cursor-pointer"
                            title="Rename dataset"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomDataset(ds.id)}
                            aria-label={`Delete ${ds.name}`}
                            className="p-1 text-[#64726D] hover:text-[#BE123C] transition-colors cursor-pointer"
                            title="Remove saved dataset"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Workspace Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCommand}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Quick jump (Cmd/Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Jump</span>
            <kbd className="font-mono text-[10px] text-[#64726D] px-1 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3]">
              ⌘K
            </kbd>
          </button>

          {/* Threshold popover */}
          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setThresholdOpen((v) => !v)}
              aria-expanded={thresholdOpen}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#CBD3CE] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E5B4C]" />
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
                    Adjust how compound scores classify reviews. Updates every chart live.
                  </p>
                </div>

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
              </div>
            )}
          </div>

          {/* Bookmarks popover */}
          <div className="relative" ref={bookmarkRef}>
            <button
              type="button"
              onClick={() => setBookmarkOpen((v) => !v)}
              aria-expanded={bookmarkOpen}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Saved filter bookmarks"
            >
              <Bookmark className="w-3.5 h-3.5 text-[#1E5B4C]" />
              <span className="hidden sm:inline">Bookmarks</span>
              {bookmarks.length > 0 && (
                <span className="font-mono text-[#64726D]">({bookmarks.length})</span>
              )}
            </button>

            {bookmarkOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E2E6E3] rounded-xl shadow-lg p-4 z-50 space-y-3">
                <h3 className="text-xs font-semibold text-[#14231F]">
                  Saved filter bookmarks
                </h3>

                <form onSubmit={handleSaveBookmark} className="flex gap-1.5">
                  <input
                    type="text"
                    value={bookmarkName}
                    onChange={(e) => setBookmarkName(e.target.value)}
                    placeholder="Name current filter view…"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                  />
                  <button
                    type="submit"
                    disabled={!bookmarkName.trim()}
                    className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#1E5B4C] text-white disabled:opacity-40 cursor-pointer"
                  >
                    Save
                  </button>
                </form>

                {bookmarks.length === 0 ? (
                  <p className="text-[11px] text-[#64726D] py-2">
                    Apply any filters and save them here for one-click access.
                  </p>
                ) : (
                  <div className="divide-y divide-[#ECEFED] max-h-48 overflow-y-auto">
                    {bookmarks.map((bm) => (
                      <div key={bm.id} className="py-1.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyBookmark(bm);
                            setBookmarkOpen(false);
                          }}
                          className="text-left text-xs font-medium text-[#14231F] hover:text-[#1E5B4C] truncate flex-1 cursor-pointer"
                        >
                          {bm.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBookmark(bm.id)}
                          aria-label={`Delete bookmark ${bm.name}`}
                          className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleDensity}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={`Switch to ${density === 'compact' ? 'comfortable' : 'compact'} spacing`}
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span className="hidden md:inline capitalize">{density}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLexicon}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lexiconOverrideCount > 0
                ? 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]'
                : 'bg-white border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F]'
            }`}
            title="Tune custom VADER domain word scores"
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Lexicon</span>
            {lexiconOverrideCount > 0 && (
              <span className="font-mono text-[11px]">({lexiconOverrideCount})</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCustomizeOverview}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Show or hide Overview sections"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Layout</span>
          </button>

          <button
            type="button"
            onClick={onShareView}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Copy shareable link with active filters & tab"
          >
            {shareCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
                <span className="text-[#15803D]">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Share</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSnapshots}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] hover:text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Save and diff analysis snapshots"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Snapshots</span>
            {snapshotsCount > 0 && (
              <span className="font-mono text-[11px] text-[#64726D]">({snapshotsCount})</span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenBriefing}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Open full-screen briefing deck (B)"
          >
            <Presentation className="w-3.5 h-3.5 text-[#1E5B4C]" />
            <span className="hidden lg:inline">Briefing</span>
          </button>

          <button
            type="button"
            onClick={onOpenSandbox}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PenLine className="w-3.5 h-3.5" />
            Score
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-[#14231F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Report
          </button>
        </div>
      </div>

      {/* Interactive Cross-Filter Bar */}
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

            {filters.rating !== null && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ rating: null })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer font-mono"
              >
                Rating: <strong>{filters.rating}★</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.month && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ month: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer font-mono"
              >
                Month: <strong>{filters.month}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {(filters.dateFrom || filters.dateTo) && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ dateFrom: '', dateTo: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer font-mono"
              >
                Dates: <strong>{filters.dateFrom || 'Start'} → {filters.dateTo || 'End'}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.mismatchOnly && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ mismatchOnly: false })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                <strong>Rating mismatches only</strong>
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
                onClick={() => onUpdateFilters({ topic: '', topicB: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Topic:{' '}
                <strong>
                  {topicLabel}
                  {filters.topicB
                    ? ` + ${topicDefinitions.find((t) => t.key === filters.topicB)?.label ?? filters.topicB}`
                    : ''}
                </strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.starredOnly && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ starredOnly: false })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                <strong>Starred only</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.tag && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ tag: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Tag: <strong>{filters.tag}</strong>
                <X className="w-3 h-3 text-[#64726D]" />
              </button>
            )}

            {filters.keyword && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ keyword: '' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CFE0D9] text-[#14231F] hover:border-[#1E5B4C] cursor-pointer"
              >
                Phrase/word: <strong>{filters.keyword}</strong>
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

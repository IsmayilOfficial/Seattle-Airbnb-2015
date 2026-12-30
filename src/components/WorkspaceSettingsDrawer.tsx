import React, { useMemo, useState } from 'react';
import {
  X,
  SlidersHorizontal,
  Palette,
  BookOpenCheck,
  Tag,
  MessageSquareText,
  LayoutGrid,
  Users,
  Plus,
  Trash2,
  DatabaseBackup,
  Upload,
  Moon,
  Sun,
  Rows3,
  Eye,
} from 'lucide-react';
import {
  DensityMode,
  PaletteMode,
  ReviewRecord,
  SentimentThresholds,
  ThemeMode,
} from '../types';
import { getSentimentCategory, THRESHOLD_PRESETS } from '../services/vaderSentiment';

interface WorkspaceSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  thresholds: SentimentThresholds;
  onChangeThresholds: (next: SentimentThresholds) => void;
  reviews: ReviewRecord[];
  listingTitleMap: Record<string, string>;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  paletteMode: PaletteMode;
  onChangePaletteMode: (mode: PaletteMode) => void;
  density: DensityMode;
  onToggleDensity: () => void;
  coHostRoster: string[];
  onChangeCoHostRoster: (next: string[]) => void;
  lexiconCount: number;
  topicCount: number;
  onOpenTopics: () => void;
  onOpenLexicon: () => void;
  onOpenTemplates: () => void;
  onOpenCustomizeOverview: () => void;
  onOpenImporter: () => void;
  onOpenBackup: () => void;
}

export const WorkspaceSettingsDrawer: React.FC<WorkspaceSettingsDrawerProps> = ({
  isOpen,
  onClose,
  thresholds,
  onChangeThresholds,
  reviews,
  listingTitleMap,
  themeMode,
  onToggleTheme,
  paletteMode,
  onChangePaletteMode,
  density,
  onToggleDensity,
  coHostRoster,
  onChangeCoHostRoster,
  lexiconCount,
  topicCount,
  onOpenTopics,
  onOpenLexicon,
  onOpenTemplates,
  onOpenCustomizeOverview,
  onOpenImporter,
  onOpenBackup,
}) => {
  const [draftThresholds, setDraftThresholds] = useState<SentimentThresholds>(thresholds);
  const [newMember, setNewMember] = useState('');

  React.useEffect(() => {
    if (isOpen) setDraftThresholds(thresholds);
  }, [isOpen, thresholds]);

  // Live VADER threshold calibration preview
  const calibrationPreview = useMemo(() => {
    let curPos = 0;
    let curNeu = 0;
    let curNeg = 0;
    let nextPos = 0;
    let nextNeu = 0;
    let nextNeg = 0;
    const flippedSamples: Array<{
      id: string | number;
      listing: string;
      comment: string;
      compound: number;
      from: string;
      to: string;
    }> = [];

    for (const r of reviews) {
      const fromCat = getSentimentCategory(r.compound, thresholds);
      const toCat = getSentimentCategory(r.compound, draftThresholds);
      if (fromCat === 'positive') curPos += 1;
      else if (fromCat === 'negative') curNeg += 1;
      else curNeu += 1;

      if (toCat === 'positive') nextPos += 1;
      else if (toCat === 'negative') nextNeg += 1;
      else nextNeu += 1;

      if (fromCat !== toCat && flippedSamples.length < 4) {
        flippedSamples.push({
          id: r.id,
          listing: listingTitleMap[r.listingId] ?? r.listingId,
          comment: r.comment,
          compound: r.compound,
          from: fromCat,
          to: toCat,
        });
      }
    }

    const total = Math.max(1, reviews.length);
    return {
      total: reviews.length,
      curPosPct: Math.round((curPos / total) * 100),
      curNeuPct: Math.round((curNeu / total) * 100),
      curNegPct: Math.round((curNeg / total) * 100),
      nextPosPct: Math.round((nextPos / total) * 100),
      nextNeuPct: Math.round((nextNeu / total) * 100),
      nextNegPct: Math.round((nextNeg / total) * 100),
      flippedCount: reviews.filter(
        (r) =>
          getSentimentCategory(r.compound, thresholds) !==
          getSentimentCategory(r.compound, draftThresholds)
      ).length,
      flippedSamples,
    };
  }, [reviews, thresholds, draftThresholds, listingTitleMap]);

  if (!isOpen) return null;

  const isDirty =
    Math.abs(draftThresholds.positive - thresholds.positive) > 0.001 ||
    Math.abs(draftThresholds.negative - thresholds.negative) > 0.001;

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMember.trim();
    if (!clean) return;
    if (!coHostRoster.includes(clean)) {
      onChangeCoHostRoster([...coHostRoster, clean]);
    }
    setNewMember('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Settings & Calibration"
      onClick={onClose}
    >
      <div
        className="bg-white border-l border-[#E2E6E3] w-full max-w-lg h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E6E3] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Workspace Settings &amp; Calibration
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Accessibility, VADER threshold preview, co-host roster, and dictionaries.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings drawer"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* Appearance & Accessibility */}
          <section className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64726D]">
              Appearance &amp; Accessibility
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] hover:border-[#1E5B4C] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#14231F]">
                  {themeMode === 'dark' ? (
                    <Sun className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  )}
                  Reading theme
                </span>
                <span className="font-mono text-[11px] capitalize text-[#64726D]">
                  {themeMode}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleDensity}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] hover:border-[#1E5B4C] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#14231F]">
                  <Rows3 className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  Spacing density
                </span>
                <span className="font-mono text-[11px] capitalize text-[#64726D]">
                  {density}
                </span>
              </button>
            </div>

            {/* Colorblind-safe & high-contrast chart palette toggle */}
            <div className="rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold text-[#14231F]">
                  <Palette className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  Chart palette &amp; contrast
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64726D]">
                  <Eye className="w-3 h-3" />
                  Okabe-Ito safe
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangePaletteMode('default')}
                  className={`px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                    paletteMode === 'default'
                      ? 'bg-white border-[#1E5B4C] ring-1 ring-[#1E5B4C]'
                      : 'bg-white/60 border-[#E2E6E3] text-[#475550]'
                  }`}
                >
                  <p className="font-semibold text-[#14231F]">Editorial Pine</p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-3 h-3 rounded-sm bg-[#15803D]" />
                    <span className="w-3 h-3 rounded-sm bg-[#D97706]" />
                    <span className="w-3 h-3 rounded-sm bg-[#BE123C]" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangePaletteMode('colorblind')}
                  className={`px-3 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                    paletteMode === 'colorblind'
                      ? 'bg-white border-[#0072B2] ring-1 ring-[#0072B2]'
                      : 'bg-white/60 border-[#E2E6E3] text-[#475550]'
                  }`}
                >
                  <p className="font-semibold text-[#14231F]">Colorblind High-Contrast</p>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-3 h-3 rounded-sm bg-[#0072B2]" />
                    <span className="w-3 h-3 rounded-sm bg-[#E69F00]" />
                    <span className="w-3 h-3 rounded-sm bg-[#D55E00]" />
                  </div>
                </button>
              </div>
            </div>
          </section>

          {/* Interactive VADER Calibration Preview */}
          <section className="space-y-3 rounded-xl border border-[#CFE0D9] bg-[#F4F8F6] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#1E5B4C]" />
                <h3 className="font-semibold text-sm text-[#14231F]">
                  Interactive VADER Calibration Preview
                </h3>
              </div>
              {isDirty && (
                <button
                  type="button"
                  onClick={() => onChangeThresholds(draftThresholds)}
                  className="px-3 py-1 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white font-semibold cursor-pointer"
                >
                  Apply cutoffs
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {THRESHOLD_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraftThresholds(preset.thresholds)}
                  className="px-2.5 py-1 rounded-md border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-[11px] font-medium text-[#14231F] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-[#14231F]">Positive &ge;</span>
                  <span className="font-mono font-semibold text-[#15803D]">
                    +{draftThresholds.positive.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.85}
                  step={0.05}
                  value={draftThresholds.positive}
                  onChange={(e) =>
                    setDraftThresholds((p) => ({ ...p, positive: Number(e.target.value) }))
                  }
                  className="w-full threshold-slider"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-[#14231F]">Negative &le;</span>
                  <span className="font-mono font-semibold text-[#BE123C]">
                    {draftThresholds.negative.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.85}
                  max={-0.05}
                  step={0.05}
                  value={draftThresholds.negative}
                  onChange={(e) =>
                    setDraftThresholds((p) => ({ ...p, negative: Number(e.target.value) }))
                  }
                  className="w-full threshold-slider"
                />
              </div>
            </div>

            {/* Live Shift Summary */}
            <div className="rounded-lg border border-[#E2E6E3] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#14231F]">
                  Live split preview ({calibrationPreview.total} reviews)
                </span>
                <span className="font-mono font-semibold text-[#1E5B4C]">
                  {calibrationPreview.flippedCount} review{calibrationPreview.flippedCount === 1 ? '' : 's'} shift
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="p-1.5 rounded bg-[#ECFDF3]/60 text-[#15803D]">
                  Pos: {calibrationPreview.curPosPct}% → <strong>{calibrationPreview.nextPosPct}%</strong>
                </div>
                <div className="p-1.5 rounded bg-[#FFFBEB]/60 text-[#B45309]">
                  Neu: {calibrationPreview.curNeuPct}% → <strong>{calibrationPreview.nextNeuPct}%</strong>
                </div>
                <div className="p-1.5 rounded bg-[#FFF1F2]/60 text-[#BE123C]">
                  Neg: {calibrationPreview.curNegPct}% → <strong>{calibrationPreview.nextNegPct}%</strong>
                </div>
              </div>

              {calibrationPreview.flippedSamples.length > 0 && (
                <div className="pt-2 border-t border-[#ECEFED] space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase text-[#64726D]">
                    Sample borderline reviews that flip:
                  </p>
                  {calibrationPreview.flippedSamples.map((s) => (
                    <div key={s.id} className="text-[11px] bg-[#FAFBF9] rounded p-2 border border-[#ECEFED]">
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-[#64726D] truncate">{s.listing} ({s.compound.toFixed(2)})</span>
                        <span className="font-semibold text-[#1E5B4C] shrink-0">
                          {s.from} → {s.to}
                        </span>
                      </div>
                      <p className="text-[#475550] line-clamp-1 mt-0.5">{s.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Co-host / Cleaner Triage Roster */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-[#1E5B4C]" />
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64726D]">
                Co-host &amp; cleaner triage roster
              </h3>
            </div>
            <form onSubmit={handleAddMember} className="flex gap-2">
              <input
                type="text"
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                placeholder="Add teammate or vendor (e.g. Sam Plumbing)…"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F]"
              />
              <button
                type="submit"
                disabled={!newMember.trim()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E5B4C] text-white font-medium disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {coHostRoster.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E2E6E3] bg-[#FAFBF9] text-[#14231F]"
                >
                  {name}
                  {coHostRoster.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onChangeCoHostRoster(coHostRoster.filter((n) => n !== name))}
                      aria-label={`Remove ${name}`}
                      className="text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </section>

          {/* Dictionaries, Rules & Data Tools */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64726D]">
              Dictionaries, Layouts &amp; Data
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { onClose(); onOpenTopics(); }}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#14231F]">
                  <Tag className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  Topic rules
                </span>
                <span className="font-mono text-[11px] text-[#64726D]">{topicCount}</span>
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenLexicon(); }}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#14231F]">
                  <BookOpenCheck className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  Custom lexicon
                </span>
                <span className="font-mono text-[11px] text-[#64726D]">{lexiconCount}</span>
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenTemplates(); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white font-medium text-[#14231F] cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5 text-[#1E5B4C]" />
                Reply templates
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenCustomizeOverview(); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white font-medium text-[#14231F] cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#1E5B4C]" />
                Overview section visibility
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenImporter(); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white font-medium text-[#14231F] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#1E5B4C]" />
                Import CSV dataset
              </button>

              <button
                type="button"
                onClick={() => { onClose(); onOpenBackup(); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white font-medium text-[#14231F] cursor-pointer"
              >
                <DatabaseBackup className="w-3.5 h-3.5 text-[#1E5B4C]" />
                Backup / restore JSON
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

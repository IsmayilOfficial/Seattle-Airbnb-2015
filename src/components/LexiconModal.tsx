import React, { useState } from 'react';
import { X, Plus, Trash2, RotateCcw } from 'lucide-react';
import { CustomLexiconMap } from '../types';

interface LexiconImpactSummary {
  flippedCount: number;
  affectedCount: number;
  avgDelta: number;
  totalReviews: number;
}

interface LexiconModalProps {
  isOpen: boolean;
  onClose: () => void;
  lexicon: CustomLexiconMap;
  onChangeLexicon: (next: CustomLexiconMap) => void;
  impactSummary?: LexiconImpactSummary;
}

const DOMAIN_SUGGESTIONS: Array<{ word: string; score: number; hint: string }> = [
  { word: 'cozy', score: 0.55, hint: 'Warm hospitality praise' },
  { word: 'compact', score: -0.25, hint: 'Mild space drawback' },
  { word: 'walkable', score: 0.65, hint: 'Location strength' },
  { word: 'steep', score: -0.35, hint: 'Hill/stairs friction' },
  { word: 'spotless', score: 0.85, hint: 'Strong cleanliness praise' },
  { word: 'musty', score: -0.75, hint: 'Damp odor penalty' },
];

export const LexiconModal: React.FC<LexiconModalProps> = ({
  isOpen,
  onClose,
  lexicon,
  onChangeLexicon,
  impactSummary,
}) => {
  const [word, setWord] = useState('');
  const [score, setScore] = useState(0.5);

  if (!isOpen) return null;

  const entries = Object.entries(lexicon).sort((a, b) => a[0].localeCompare(b[0]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = word.trim().toLowerCase();
    if (!clean) return;
    onChangeLexicon({ ...lexicon, [clean]: Number(score.toFixed(2)) });
    setWord('');
  };

  const handleRemove = (target: string) => {
    const next = { ...lexicon };
    delete next[target];
    onChangeLexicon(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Custom VADER lexicon overrides"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Custom lexicon overrides
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Tune how VADER scores hospitality words (-1.00 negative to +1.00 positive). Every review and chart updates immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lexicon modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5">
                <label htmlFor="lex-word" className="block text-xs font-medium text-[#14231F] mb-1">
                  Word or term
                </label>
                <input
                  id="lex-word"
                  type="text"
                  value={word}
                  onChange={(e) => setWord(e.target.value)}
                  placeholder="e.g. walkable, steep…"
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                />
              </div>
              <div className="sm:col-span-4">
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="lex-score" className="font-medium text-[#14231F]">
                    Score
                  </label>
                  <span
                    className={`font-mono font-semibold ${
                      score > 0 ? 'text-[#15803D]' : score < 0 ? 'text-[#BE123C]' : 'text-[#64726D]'
                    }`}
                  >
                    {score > 0 ? `+${score.toFixed(2)}` : score.toFixed(2)}
                  </span>
                </div>
                <input
                  id="lex-score"
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="w-full threshold-slider"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={!word.trim()}
                  className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Apply
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[11px] text-[#64726D] mr-1">Quick presets:</span>
              {DOMAIN_SUGGESTIONS.map((s) => (
                <button
                  key={s.word}
                  type="button"
                  title={s.hint}
                  onClick={() => onChangeLexicon({ ...lexicon, [s.word]: s.score })}
                  className="px-2 py-1 rounded-md text-[11px] font-mono bg-[#F6F7F5] border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer"
                >
                  {s.word} ({s.score > 0 ? `+${s.score}` : s.score})
                </button>
              ))}
            </div>
          </form>

          {impactSummary && entries.length > 0 && (
            <div className="rounded-lg border border-[#CFE0D9] bg-[#EBF3F0]/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold text-[#14231F]">Live impact preview</p>
                <p className="text-[11px] text-[#475550] mt-0.5">
                  Comparing active rules against stock VADER across {impactSummary.totalReviews} reviews.
                </p>
              </div>
              <div className="flex items-center gap-4 font-mono tabular-nums">
                <div className="text-right">
                  <p className="font-sans text-[10px] uppercase tracking-wide text-[#64726D]">Flipped</p>
                  <p className={`text-sm font-semibold ${impactSummary.flippedCount > 0 ? 'text-[#B45309]' : 'text-[#14231F]'}`}>
                    {impactSummary.flippedCount}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-sans text-[10px] uppercase tracking-wide text-[#64726D]">Touched</p>
                  <p className="text-sm font-semibold text-[#14231F]">
                    {impactSummary.affectedCount}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-sans text-[10px] uppercase tracking-wide text-[#64726D]">Mean shift</p>
                  <p
                    className={`text-sm font-semibold ${
                      impactSummary.avgDelta > 0.0005
                        ? 'text-[#15803D]'
                        : impactSummary.avgDelta < -0.0005
                        ? 'text-[#BE123C]'
                        : 'text-[#64726D]'
                    }`}
                  >
                    {impactSummary.avgDelta > 0 ? `+${impactSummary.avgDelta.toFixed(3)}` : impactSummary.avgDelta.toFixed(3)}
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-[#E2E6E3]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#14231F]">
                Active overrides ({entries.length})
              </h3>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeLexicon({})}
                  className="inline-flex items-center gap-1 text-xs text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear all
                </button>
              )}
            </div>

            {entries.length === 0 ? (
              <p className="text-xs text-[#64726D] py-4">
                No overrides active. Using stock VADER sentiment lexicon.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
                {entries.map(([term, val]) => (
                  <li key={term} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#14231F]">{term}</span>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={-1}
                        max={1}
                        step={0.05}
                        value={val}
                        onChange={(e) =>
                          onChangeLexicon({ ...lexicon, [term]: Number(e.target.value) })
                        }
                        className="w-24 threshold-slider"
                      />
                      <span
                        className={`font-mono w-12 text-right font-semibold tabular-nums ${
                          val > 0 ? 'text-[#15803D]' : val < 0 ? 'text-[#BE123C]' : 'text-[#64726D]'
                        }`}
                      >
                        {val > 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemove(term)}
                        aria-label={`Remove ${term}`}
                        className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E6E3] bg-[#FAFBF9] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

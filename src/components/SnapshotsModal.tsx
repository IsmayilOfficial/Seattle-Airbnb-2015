import React, { useState, useEffect } from 'react';
import { X, Camera, Trash2, ArrowRight } from 'lucide-react';
import { AnalysisSnapshot } from '../types';

interface SnapshotsModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshots: AnalysisSnapshot[];
  currentDatasetLabel: string;
  currentTotal: number;
  currentAvgCompound: number;
  onCaptureSnapshot: (name: string) => void;
  onDeleteSnapshot: (id: string) => void;
}

function fmtSigned(n: number, digits = 2): string {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

export const SnapshotsModal: React.FC<SnapshotsModalProps> = ({
  isOpen,
  onClose,
  snapshots,
  currentDatasetLabel,
  currentTotal,
  currentAvgCompound,
  onCaptureSnapshot,
  onDeleteSnapshot,
}) => {
  const [name, setName] = useState('');
  const [baselineId, setBaselineId] = useState<string>('');
  const [compareId, setCompareId] = useState<string>('');

  useEffect(() => {
    if (snapshots.length >= 2) {
      if (!baselineId || !snapshots.some((s) => s.id === baselineId)) {
        setBaselineId(snapshots[1].id);
      }
      if (!compareId || !snapshots.some((s) => s.id === compareId)) {
        setCompareId(snapshots[0].id);
      }
    } else if (snapshots.length === 1) {
      setBaselineId(snapshots[0].id);
      setCompareId('');
    }
  }, [snapshots, baselineId, compareId]);

  if (!isOpen) return null;

  const baseline = snapshots.find((s) => s.id === baselineId) ?? null;
  const compare = snapshots.find((s) => s.id === compareId) ?? null;

  const handleCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      name.trim() || `${currentDatasetLabel} · ${new Date().toLocaleDateString()}`;
    onCaptureSnapshot(label);
    setName('');
  };

  const diffRows =
    baseline && compare
      ? [
          {
            label: 'Total reviews',
            before: String(baseline.totalReviews),
            after: String(compare.totalReviews),
            delta: fmtSigned(compare.totalReviews - baseline.totalReviews, 0),
            rawDelta: compare.totalReviews - baseline.totalReviews,
            neutral: true,
          },
          {
            label: 'Mean VADER sentiment',
            before: fmtSigned(baseline.avgCompound, 3),
            after: fmtSigned(compare.avgCompound, 3),
            delta: fmtSigned(compare.avgCompound - baseline.avgCompound, 3),
            rawDelta: compare.avgCompound - baseline.avgCompound,
            neutral: false,
          },
          {
            label: 'Mean star rating',
            before: baseline.avgRating !== null ? `${baseline.avgRating.toFixed(2)}★` : '—',
            after: compare.avgRating !== null ? `${compare.avgRating.toFixed(2)}★` : '—',
            delta:
              baseline.avgRating !== null && compare.avgRating !== null
                ? fmtSigned(compare.avgRating - baseline.avgRating, 2)
                : '—',
            rawDelta:
              baseline.avgRating !== null && compare.avgRating !== null
                ? compare.avgRating - baseline.avgRating
                : 0,
            neutral: false,
          },
          {
            label: 'Positive share',
            before: `${baseline.positivePct}%`,
            after: `${compare.positivePct}%`,
            delta: `${fmtSigned(compare.positivePct - baseline.positivePct, 0)} pp`,
            rawDelta: compare.positivePct - baseline.positivePct,
            neutral: false,
          },
          {
            label: 'Negative share',
            before: `${baseline.negativePct}%`,
            after: `${compare.negativePct}%`,
            delta: `${fmtSigned(compare.negativePct - baseline.negativePct, 0)} pp`,
            // Lower negative share is better
            rawDelta: -(compare.negativePct - baseline.negativePct),
            neutral: false,
          },
          {
            label: 'Rating mismatches',
            before: String(baseline.mismatchCount),
            after: String(compare.mismatchCount),
            delta: fmtSigned(compare.mismatchCount - baseline.mismatchCount, 0),
            rawDelta: -(compare.mismatchCount - baseline.mismatchCount),
            neutral: false,
          },
        ]
      : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Saved analysis snapshots and diffing"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Analysis snapshots
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Save point-in-time metrics before adjusting thresholds, lexicon rules, or filters, then compare any two runs side by side.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close snapshots modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Capture form */}
          <form onSubmit={handleCapture} className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`Label snapshot (e.g. "Before lexicon tuning" or "Summer peak")…`}
                className="flex-1 px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer shrink-0"
              >
                <Camera className="w-3.5 h-3.5" />
                Save snapshot
              </button>
            </div>
            <p className="text-[11px] text-[#64726D] font-mono">
              Current view: {currentDatasetLabel} · {currentTotal} reviews · mean{' '}
              {fmtSigned(currentAvgCompound, 3)}
            </p>
          </form>

          {/* Before / After diff panel */}
          {snapshots.length >= 2 && (
            <div className="space-y-3 pt-4 border-t border-[#E2E6E3]">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64726D]">
                Before &amp; after comparison
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center">
                <select
                  aria-label="Baseline snapshot"
                  value={baselineId}
                  onChange={(e) => setBaselineId(e.target.value)}
                  className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#FAFBF9] border border-[#E2E6E3] text-xs text-[#14231F]"
                >
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({fmtSigned(s.avgCompound, 2)})
                    </option>
                  ))}
                </select>
                <div className="hidden sm:flex justify-center text-[#9FAEA7]">
                  <ArrowRight className="w-4 h-4" />
                </div>
                <select
                  aria-label="Comparison snapshot"
                  value={compareId}
                  onChange={(e) => setCompareId(e.target.value)}
                  className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#FAFBF9] border border-[#E2E6E3] text-xs text-[#14231F]"
                >
                  {snapshots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({fmtSigned(s.avgCompound, 2)})
                    </option>
                  ))}
                </select>
              </div>

              {baseline && compare && (
                <div className="border border-[#E2E6E3] rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-[#FAFBFA] border-b border-[#E2E6E3] text-[#64726D]">
                      <tr>
                        <th className="text-left font-medium px-3.5 py-2">Metric</th>
                        <th className="text-right font-medium px-3 py-2">Baseline</th>
                        <th className="text-right font-medium px-3 py-2">Comparison</th>
                        <th className="text-right font-medium px-3.5 py-2">Delta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFED] font-mono tabular-nums">
                      {diffRows.map((row) => {
                        const deltaColor = row.neutral
                          ? 'text-[#475550]'
                          : row.rawDelta > 0
                          ? 'text-[#15803D]'
                          : row.rawDelta < 0
                          ? 'text-[#BE123C]'
                          : 'text-[#64726D]';
                        return (
                          <tr key={row.label}>
                            <td className="font-sans px-3.5 py-2 text-[#14231F]">
                              {row.label}
                            </td>
                            <td className="text-right px-3 py-2 text-[#64726D]">
                              {row.before}
                            </td>
                            <td className="text-right px-3 py-2 text-[#14231F] font-medium">
                              {row.after}
                            </td>
                            <td className={`text-right px-3.5 py-2 font-semibold ${deltaColor}`}>
                              {row.delta}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Saved snapshot list */}
          <div className="space-y-2.5 pt-4 border-t border-[#E2E6E3]">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64726D]">
              Saved snapshots ({snapshots.length})
            </h3>
            {snapshots.length === 0 ? (
              <p className="text-xs text-[#64726D] py-4">
                No snapshots saved yet. Capture one above to start tracking before-and-after changes.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
                {snapshots.map((snap) => (
                  <li
                    key={snap.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-xs bg-white"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-[#14231F] truncate">{snap.name}</p>
                      <p className="text-[#64726D] font-mono text-[11px] tabular-nums">
                        {snap.datasetLabel} · {snap.totalReviews} reviews ·{' '}
                        {fmtSigned(snap.avgCompound, 3)} · {snap.positivePct}% pos ·{' '}
                        {snap.lexiconCount} lexicon rules ·{' '}
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                      {(snap.topNeighborhood || snap.weakestNeighborhood) && (
                        <p className="text-[11px] text-[#64726D]">
                          Top: <span className="text-[#15803D]">{snap.topNeighborhood || '—'}</span> ·
                          Weakest:{' '}
                          <span className="text-[#BE123C]">{snap.weakestNeighborhood || '—'}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSnapshot(snap.id)}
                      aria-label={`Delete snapshot ${snap.name}`}
                      className="p-1.5 text-[#64726D] hover:text-[#BE123C] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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

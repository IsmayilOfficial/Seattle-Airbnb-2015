import React, { useMemo, useState } from 'react';
import { Target, CheckCircle2, AlertCircle, XCircle, SlidersHorizontal } from 'lucide-react';
import { ListingGoals, ListingMetrics } from '../types';

interface ListingGoalsPanelProps {
  listings: ListingMetrics[];
  goals: ListingGoals;
  onChangeGoals: (next: ListingGoals) => void;
  onOpenScorecard: (listingId: string) => void;
}

type GoalStatus = 'pass' | 'at_risk' | 'miss';

export const ListingGoalsPanel: React.FC<ListingGoalsPanelProps> = ({
  listings,
  goals,
  onChangeGoals,
  onOpenScorecard,
}) => {
  const [editing, setEditing] = useState(false);

  const evaluated = useMemo(() => {
    return listings.map((l) => {
      const checks: Array<{ label: string; ok: boolean }> = [
        { label: `sentiment ≥ ${goals.minAvgCompound.toFixed(2)}`, ok: l.avgCompound >= goals.minAvgCompound },
        { label: `neg ≤ ${goals.maxNegativePct}%`, ok: l.negativePct <= goals.maxNegativePct },
        { label: `pos ≥ ${goals.minPositivePct}%`, ok: l.positivePct >= goals.minPositivePct },
      ];
      if (l.avgRating !== null) {
        checks.push({ label: `rating ≥ ${goals.minAvgRating.toFixed(1)}★`, ok: l.avgRating >= goals.minAvgRating });
      }
      const passed = checks.filter((c) => c.ok).length;
      const failedLabels = checks.filter((c) => !c.ok).map((c) => c.label);
      const status: GoalStatus =
        passed === checks.length ? 'pass' : passed >= checks.length - 1 ? 'at_risk' : 'miss';

      return { listing: l, passed, total: checks.length, status, failedLabels };
    });
  }, [listings, goals]);

  const counts = useMemo(
    () => ({
      pass: evaluated.filter((e) => e.status === 'pass').length,
      at_risk: evaluated.filter((e) => e.status === 'at_risk').length,
      miss: evaluated.filter((e) => e.status === 'miss').length,
    }),
    [evaluated]
  );

  if (listings.length === 0) return null;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Target className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Listing SLA target goals
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5 font-mono tabular-nums">
              {counts.pass} pass · {counts.at_risk} at risk · {counts.miss} miss (across {listings.length} listings)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAFBF9] border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer self-start sm:self-center"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1E5B4C]" />
          {editing ? 'Hide targets' : 'Edit targets'}
        </button>
      </div>

      {editing && (
        <div className="px-6 py-4 bg-[#FAFBF9] border-b border-[#E2E6E3] grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-[#475550] block">Min avg sentiment</span>
            <input
              type="number"
              step={0.05}
              min={-1}
              max={1}
              value={goals.minAvgCompound}
              onChange={(e) => onChangeGoals({ ...goals, minAvgCompound: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] font-mono text-[#14231F]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-[#475550] block">Min star rating</span>
            <input
              type="number"
              step={0.1}
              min={1}
              max={5}
              value={goals.minAvgRating}
              onChange={(e) => onChangeGoals({ ...goals, minAvgRating: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] font-mono text-[#14231F]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-[#475550] block">Min positive %</span>
            <input
              type="number"
              step={5}
              min={0}
              max={100}
              value={goals.minPositivePct}
              onChange={(e) => onChangeGoals({ ...goals, minPositivePct: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] font-mono text-[#14231F]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-[#475550] block">Max negative %</span>
            <input
              type="number"
              step={5}
              min={0}
              max={100}
              value={goals.maxNegativePct}
              onChange={(e) => onChangeGoals({ ...goals, maxNegativePct: Number(e.target.value) })}
              className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] font-mono text-[#14231F]"
            />
          </label>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#FAFBFA] border-b border-[#E2E6E3] text-[#64726D]">
            <tr>
              <th className="text-left font-medium px-6 py-2.5">Listing</th>
              <th className="text-left font-medium px-3 py-2.5">Status</th>
              <th className="text-right font-medium px-3 py-2.5">Sentiment</th>
              <th className="text-right font-medium px-3 py-2.5">Rating</th>
              <th className="text-right font-medium px-3 py-2.5">Pos / Neg</th>
              <th className="text-left font-medium px-6 py-2.5">Missed targets</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFED]">
            {evaluated
              .sort((a, b) => a.passed - b.passed || a.listing.avgCompound - b.listing.avgCompound)
              .slice(0, 12)
              .map(({ listing, status, passed, total, failedLabels }) => (
                <tr
                  key={listing.listingId}
                  onClick={() => onOpenScorecard(listing.listingId)}
                  className="hover:bg-[#FAFBFA] cursor-pointer transition-colors"
                >
                  <td className="px-6 py-2.5 font-medium text-[#14231F] whitespace-nowrap max-w-[240px] truncate">
                    {listing.title}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {status === 'pass' ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Pass ({passed}/{total})
                      </span>
                    ) : status === 'at_risk' ? (
                      <span className="inline-flex items-center gap-1 text-[#B45309] font-semibold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        At risk ({passed}/{total})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#BE123C] font-semibold">
                        <XCircle className="w-3.5 h-3.5" />
                        Miss ({passed}/{total})
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#14231F]">
                    {listing.avgCompound > 0 ? `+${listing.avgCompound.toFixed(2)}` : listing.avgCompound.toFixed(2)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#475550]">
                    {listing.avgRating !== null ? listing.avgRating.toFixed(2) : '—'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#475550]">
                    {listing.positivePct}% / {listing.negativePct}%
                  </td>
                  <td className="px-6 py-2.5 text-[#64726D] font-mono text-[11px]">
                    {failedLabels.length > 0 ? failedLabels.join(' · ') : 'All met'}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

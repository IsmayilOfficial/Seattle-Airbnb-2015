import React from 'react';
import { Compass, ArrowRight, Eye } from 'lucide-react';
import { GuestJourneyStageMetric, ReviewRecord, SentimentThresholds } from '../types';

interface GuestJourneyPanelProps {
  stages: GuestJourneyStageMetric[];
  thresholds: SentimentThresholds;
  onFilterStageQuery: (searchQuery: string) => void;
  onInspectReview: (review: ReviewRecord) => void;
}

export const GuestJourneyPanel: React.FC<GuestJourneyPanelProps> = ({
  stages,
  thresholds,
  onFilterStageQuery,
  onInspectReview,
}) => {
  const activeStages = stages.filter((s) => s.mentionCount > 0);
  if (activeStages.length === 0) return null;

  const weakest = [...activeStages].sort((a, b) => a.avgCompound - b.avgCompound)[0];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Compass className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Guest journey stage audit
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Tracks guest sentiment from pre-arrival expectations through check-in, in-stay comfort, and checkout value.
            </p>
          </div>
        </div>
        {weakest && weakest.avgCompound < thresholds.positive && (
          <span className="px-2.5 py-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[11px] font-medium text-[#B45309] shrink-0">
            Biggest friction: <strong className="font-semibold">{weakest.label}</strong> (
            {weakest.negativePct}% neg)
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {stages.map((st) => {
          const isStrong = st.avgCompound >= thresholds.positive;
          const isWeak = st.avgCompound < 0.25 || st.negativePct >= 20;
          const scoreStr =
            st.avgCompound > 0 ? `+${st.avgCompound.toFixed(2)}` : st.avgCompound.toFixed(2);

          return (
            <div
              key={st.stage}
              className="rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#14231F]">{st.label}</h3>
                    <p className="text-[11px] text-[#64726D] mt-0.5 leading-snug">
                      {st.subtitle}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                      isWeak
                        ? 'bg-[#FFF1F2] text-[#BE123C]'
                        : isStrong
                        ? 'bg-[#ECFDF3] text-[#15803D]'
                        : 'bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {st.mentionCount > 0 ? scoreStr : '—'}
                  </span>
                </div>

                {/* Delight bar */}
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#64726D] mb-1">
                    <span>{st.mentionCount} mentions</span>
                    <span className="font-mono">
                      {st.positivePct}% pos · {st.negativePct}% neg
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E8ECE9] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isWeak ? 'bg-[#BE123C]' : isStrong ? 'bg-[#15803D]' : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${Math.max(6, st.delightIndex)}%` }}
                    />
                  </div>
                </div>

                {st.sampleFriction ? (
                  <button
                    type="button"
                    onClick={() => st.sampleFriction && onInspectReview(st.sampleFriction)}
                    className="w-full text-left p-2 rounded-lg bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] text-[#475550] cursor-pointer transition-colors group"
                  >
                    <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[#BE123C] mb-0.5">
                      <span>Friction example</span>
                      <Eye className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                    </span>
                    <span className="line-clamp-2 leading-relaxed">
                      “{st.sampleFriction.comment}”
                    </span>
                  </button>
                ) : st.samplePraise ? (
                  <button
                    type="button"
                    onClick={() => st.samplePraise && onInspectReview(st.samplePraise)}
                    className="w-full text-left p-2 rounded-lg bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] text-[#475550] cursor-pointer transition-colors group"
                  >
                    <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[#15803D] mb-0.5">
                      <span>Highlight quote</span>
                      <Eye className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                    </span>
                    <span className="line-clamp-2 leading-relaxed">
                      “{st.samplePraise.comment}”
                    </span>
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                disabled={st.mentionCount === 0}
                onClick={() => onFilterStageQuery(st.searchQuery)}
                className="inline-flex items-center justify-between text-[11px] font-semibold text-[#1E5B4C] hover:underline disabled:opacity-40 cursor-pointer pt-1 border-t border-[#E2E6E3]"
              >
                <span>Explore stage reviews</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

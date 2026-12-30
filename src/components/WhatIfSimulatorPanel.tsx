import React, { useMemo, useState } from 'react';
import { Sliders, Sparkles, Award, ArrowRight, RotateCcw } from 'lucide-react';
import {
  ListingMetrics,
  ReviewRecord,
  SentimentThresholds,
  TopicDefinition,
  TopicKey,
} from '../types';
import { simulateWhatIfLift } from '../services/simulatorAndUrgencyEngine';

interface WhatIfSimulatorPanelProps {
  reviews: ReviewRecord[];
  listings: ListingMetrics[];
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
  onOpenScorecard?: (listingId: string) => void;
}

const SUPERHOST_LABELS: Record<'safe' | 'watch' | 'at_risk', { label: string; cls: string }> = {
  safe: {
    label: 'Superhost safe (4.8★+)',
    cls: 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]',
  },
  watch: {
    label: 'Watch (4.6–4.79★)',
    cls: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
  },
  at_risk: {
    label: 'At risk (<4.6★)',
    cls: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
  },
};

export const WhatIfSimulatorPanel: React.FC<WhatIfSimulatorPanelProps> = ({
  reviews,
  listings,
  topicDefinitions,
  thresholds,
  onOpenScorecard,
}) => {
  const [listingId, setListingId] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<TopicKey[]>(['noise', 'cleanliness']);
  const [fixRatePct, setFixRatePct] = useState(75);
  const [nightlyPriceDelta, setNightlyPriceDelta] = useState(0);

  const sim = useMemo(
    () =>
      simulateWhatIfLift(
        reviews,
        listings,
        {
          listingId,
          targetTopicKeys: selectedTopics,
          fixRatePct,
          nightlyPriceDelta,
        },
        thresholds
      ),
    [reviews, listings, listingId, selectedTopics, fixRatePct, nightlyPriceDelta, thresholds]
  );

  const toggleTopic = (key: TopicKey) => {
    setSelectedTopics((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const reset = () => {
    setListingId('');
    setSelectedTopics(['noise', 'cleanliness']);
    setFixRatePct(75);
    setNightlyPriceDelta(0);
  };

  const compoundLift = sim.projectedCompound - sim.currentCompound;
  const ratingLift =
    sim.projectedRating !== null && sim.currentRating !== null
      ? sim.projectedRating - sim.currentRating
      : null;

  const beforeBadge = SUPERHOST_LABELS[sim.superhostBefore];
  const afterBadge = SUPERHOST_LABELS[sim.superhostAfter];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Sliders className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              What-if complaint &amp; rating lift simulator
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5 max-w-[70ch]">
              Model how resolving top complaint themes shifts sentiment, Superhost standing, and monthly booking revenue.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#FAFBF9] border border-[#E2E6E3] rounded-xl p-4">
        <div className="lg:col-span-4 space-y-3">
          <div>
            <label
              htmlFor="sim-scope"
              className="block text-[11px] font-semibold uppercase tracking-wide text-[#64726D] mb-1"
            >
              Property scope
            </label>
            <select
              id="sim-scope"
              value={listingId}
              onChange={(e) => setListingId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
            >
              <option value="">Portfolio-wide ({listings.length} listings)</option>
              {listings.map((l) => (
                <option key={l.listingId} value={l.listingId}>
                  {l.title} ({l.negativePct}% neg)
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="sim-fix-rate" className="font-medium text-[#14231F]">
                Complaint resolution rate
              </label>
              <span className="font-mono font-semibold text-[#1E5B4C]">{fixRatePct}%</span>
            </div>
            <input
              id="sim-fix-rate"
              type="range"
              min={25}
              max={100}
              step={5}
              value={fixRatePct}
              onChange={(e) => setFixRatePct(Number(e.target.value))}
              className="w-full threshold-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="sim-rate-delta" className="font-medium text-[#14231F]">
                Nightly rate change
              </label>
              <span className="font-mono font-semibold text-[#14231F]">
                {nightlyPriceDelta > 0
                  ? `+$${nightlyPriceDelta}/nt`
                  : nightlyPriceDelta < 0
                  ? `-$${Math.abs(nightlyPriceDelta)}/nt`
                  : '$0/nt'}
              </span>
            </div>
            <input
              id="sim-rate-delta"
              type="range"
              min={-30}
              max={60}
              step={5}
              value={nightlyPriceDelta}
              onChange={(e) => setNightlyPriceDelta(Number(e.target.value))}
              className="w-full threshold-slider"
            />
          </div>
        </div>

        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
              Target complaint topics to resolve (leave blank for all negative reviews)
            </span>
            <span className="font-mono text-[11px] text-[#64726D]">
              Fixes {sim.fixedCount} of {sim.affectedNegativeCount} critical mentions
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topicDefinitions.map((topic) => {
              const active = selectedTopics.includes(topic.key);
              return (
                <button
                  key={topic.key}
                  type="button"
                  onClick={() => toggleTopic(topic.key)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E5B4C] border-[#1E5B4C] text-white'
                      : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>

          {/* Superhost transition bar */}
          <div className="mt-3 pt-3 border-t border-[#ECEFED] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-[#14231F]">
                <Award className="w-3.5 h-3.5 text-[#1E5B4C]" />
                Superhost forecast:
              </span>
              <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${beforeBadge.cls}`}>
                {beforeBadge.label}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#64726D]" />
              <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${afterBadge.cls}`}>
                {afterBadge.label}
              </span>
            </div>
            {listingId && onOpenScorecard && (
              <button
                type="button"
                onClick={() => onOpenScorecard(listingId)}
                className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
              >
                Open listing scorecard →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Projected KPI output */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3.5">
          <p className="text-[11px] font-medium text-[#64726D]">Mean sentiment</p>
          <p className="font-mono text-base font-semibold text-[#14231F] mt-1 tabular-nums">
            {sim.currentCompound >= 0 ? '+' : ''}
            {sim.currentCompound.toFixed(2)}{' '}
            <span className="text-[#15803D]">
              → {sim.projectedCompound >= 0 ? '+' : ''}
              {sim.projectedCompound.toFixed(2)}
            </span>
          </p>
          <p className="font-mono text-[11px] text-[#15803D] mt-0.5">
            {compoundLift >= 0 ? '+' : ''}
            {compoundLift.toFixed(3)} lift
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3.5">
          <p className="text-[11px] font-medium text-[#64726D]">Projected star avg</p>
          <p className="font-mono text-base font-semibold text-[#14231F] mt-1 tabular-nums">
            {sim.currentRating !== null ? `${sim.currentRating.toFixed(2)}★` : '—'}{' '}
            {sim.projectedRating !== null && (
              <span className="text-[#15803D]">→ {sim.projectedRating.toFixed(2)}★</span>
            )}
          </p>
          <p className="font-mono text-[11px] text-[#15803D] mt-0.5">
            {ratingLift !== null ? `${ratingLift >= 0 ? '+' : ''}${ratingLift.toFixed(2)}★ lift` : 'Unrated dataset'}
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3.5">
          <p className="text-[11px] font-medium text-[#64726D]">Negative review share</p>
          <p className="font-mono text-base font-semibold text-[#14231F] mt-1 tabular-nums">
            {sim.currentNegativePct}% <span className="text-[#15803D]">→ {sim.projectedNegativePct}%</span>
          </p>
          <p className="font-mono text-[11px] text-[#64726D] mt-0.5">
            Positive: {sim.currentPositivePct}% → {sim.projectedPositivePct}%
          </p>
        </div>

        <div className="rounded-lg border border-[#BBF7D0] bg-[#ECFDF3]/70 p-3.5">
          <p className="text-[11px] font-medium text-[#15803D] inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Est. monthly net upside
          </p>
          <p className="font-mono text-base font-semibold text-[#15803D] mt-1 tabular-nums">
            +${(sim.monthlyRevenueSaved + sim.monthlyPriceUpside).toLocaleString()}/mo
          </p>
          <p className="font-mono text-[11px] text-[#475550] mt-0.5">
            ${sim.monthlyRevenueSaved.toLocaleString()} risk saved
            {sim.monthlyPriceUpside !== 0
              ? ` · ${sim.monthlyPriceUpside > 0 ? '+' : '-'}$${Math.abs(sim.monthlyPriceUpside).toLocaleString()} pricing`
              : ''}
          </p>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { MessageSquare, TrendingUp, Smile, Award, Activity, Sparkles, BookOpen } from 'lucide-react';
import { SentimentOverview } from '../types';

interface OverviewMetricsProps {
  overview: SentimentOverview;
  totalWordsCount: number;
  uniqueWordsCount: number;
  datasetName: string;
}

export const OverviewMetrics: React.FC<OverviewMetricsProps> = ({
  overview,
  totalWordsCount,
  uniqueWordsCount,
  datasetName,
}) => {
  const {
    total,
    positiveCount,
    positivePct,
    neutralCount,
    neutralPct,
    negativeCount,
    negativePct,
    avgCompound,
    topListings,
  } = overview;

  const topListing = topListings[0];

  // Compound score normalization (maps -1..+1 to 0..100% for progress bar)
  const compoundNormalizedPct = Math.round(((avgCompound + 1) / 2) * 100);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Reviews Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Total Reviews
          </span>
          <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            <MessageSquare className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-extrabold text-slate-100 font-mono tracking-tight">
            {total.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400">comments</span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 mt-3 pt-2.5 border-t border-slate-800/80">
          <span className="truncate max-w-[150px]">{datasetName}</span>
          <span className="font-mono text-emerald-400 font-medium">100% Scored</span>
        </div>
      </div>

      {/* Average Polarity Compound Score */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Mean Sentiment Score
          </span>
          <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-1">
          <span
            className={`text-3xl font-extrabold font-mono tracking-tight ${
              avgCompound > 0.2
                ? 'text-emerald-400'
                : avgCompound >= 0
                ? 'text-teal-400'
                : 'text-rose-400'
            }`}
          >
            {avgCompound > 0 ? `+${avgCompound}` : avgCompound}
          </span>
          <span className="text-xs text-slate-400">VADER Compound</span>
        </div>

        {/* Polarity Slider Bar (-1.00 to +1.00) */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80">
          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden relative">
            <div
              style={{ width: `${compoundNormalizedPct}%` }}
              className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 rounded-full"
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>-1.0 (Neg)</span>
            <span>0.0 (Neu)</span>
            <span>+1.0 (Pos)</span>
          </div>
        </div>
      </div>

      {/* Positive Satisfaction Rate */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Positive Satisfaction
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Smile className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-extrabold text-emerald-400 font-mono tracking-tight">
            {positivePct}%
          </span>
          <span className="text-xs text-slate-400">
            ({positiveCount} reviews)
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 mt-3 pt-2.5 border-t border-slate-800/80">
          <span>Neutral: {neutralPct}%</span>
          <span className="text-rose-400">Negative: {negativePct}%</span>
        </div>
      </div>

      {/* Top Listing Rank Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-slate-700 transition">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            #1 Top Ranked Listing
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-1 truncate">
          <span className="text-xl font-bold text-slate-100 font-mono truncate" title={topListing?.listingId}>
            {topListing ? topListing.listingId : 'N/A'}
          </span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 mt-3 pt-2.5 border-t border-slate-800/80 font-mono">
          <span className="text-emerald-400 font-semibold">
            {topListing ? `+${topListing.avgCompound.toFixed(3)} Score` : '0'}
          </span>
          <span>{topListing?.reviewCount} reviews</span>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { PieChart, Smile, Meh, Frown, Activity, Info } from 'lucide-react';
import { SentimentOverview, SentimentCategory } from '../types';

interface SentimentDistributionProps {
  overview: SentimentOverview;
  selectedCategory: SentimentCategory | 'all';
  onSelectCategory: (category: SentimentCategory | 'all') => void;
}

export const SentimentDistribution: React.FC<SentimentDistributionProps> = ({
  overview,
  selectedCategory,
  onSelectCategory,
}) => {
  const { total, positiveCount, neutralCount, negativeCount, positivePct, neutralPct, negativePct, avgCompound, avgPos, avgNeu, avgNeg } = overview;

  // Calculate SVG Pie/Donut parameters
  const size = 220;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Angles for pie strokeDasharray
  const posStroke = (positivePct / 100) * circumference;
  const neuStroke = (neutralPct / 100) * circumference;
  const negStroke = (negativePct / 100) * circumference;

  // Offsets
  const posOffset = 0;
  const neuOffset = -posStroke;
  const negOffset = -(posStroke + neuStroke);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-800 gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-rose-400" />
            Sentiment Distribution &amp; Polarity Analysis
          </h2>
          <p className="text-xs text-slate-400">
            Categorization based on VADER compound threshold: &gt; 0.4 Positive, &lt; -0.4 Negative, [-0.4, 0.4] Neutral
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Filter by sentiment:</span>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-xs text-rose-400 hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Donut Chart Visualizer */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative">
            <svg width={size} height={size} className="transform -rotate-90">
              {/* Background circle */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-slate-800"
              />
              {/* Positive slice */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#10b981"
                strokeWidth={strokeWidth}
                strokeDasharray={`${posStroke} ${circumference - posStroke}`}
                strokeDashoffset={posOffset}
                strokeLinecap="round"
                className="cursor-pointer transition-all duration-500 hover:opacity-80"
                onClick={() => onSelectCategory(selectedCategory === 'positive' ? 'all' : 'positive')}
              />
              {/* Neutral slice */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={strokeWidth}
                strokeDasharray={`${neuStroke} ${circumference - neuStroke}`}
                strokeDashoffset={neuOffset}
                className="cursor-pointer transition-all duration-500 hover:opacity-80"
                onClick={() => onSelectCategory(selectedCategory === 'neutral' ? 'all' : 'neutral')}
              />
              {/* Negative slice */}
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#f43f5e"
                strokeWidth={strokeWidth}
                strokeDasharray={`${negStroke} ${circumference - negStroke}`}
                strokeDashoffset={negOffset}
                strokeLinecap="round"
                className="cursor-pointer transition-all duration-500 hover:opacity-80"
                onClick={() => onSelectCategory(selectedCategory === 'negative' ? 'all' : 'negative')}
              />
            </svg>

            {/* Inner Center Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-3xl font-extrabold text-slate-100 font-mono tracking-tight">
                {total}
              </span>
              <span className="text-xs text-slate-400 uppercase tracking-wider font-medium">
                Reviews
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-semibold mt-1">
                {avgCompound > 0 ? `+${avgCompound}` : avgCompound} Avg
              </span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-4 text-center">
            Click on any segment or badge below to filter reviews in the data explorer
          </p>
        </div>

        {/* Breakdown Cards & Stats */}
        <div className="lg:col-span-7 space-y-4">
          {/* Positive Card */}
          <button
            type="button"
            onClick={() => onSelectCategory(selectedCategory === 'positive' ? 'all' : 'positive')}
            className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
              selectedCategory === 'positive'
                ? 'bg-emerald-500/15 border-emerald-500/50 shadow-md shadow-emerald-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Smile className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-100">Positive Reviews</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                    Compound &gt; +0.40
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Reviews expressing high satisfaction, enjoyment, praise, or enthusiasm
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-xl font-bold font-mono text-emerald-400">
                {positivePct}%
              </span>
              <div className="text-xs text-slate-400 font-mono">
                {positiveCount} reviews
              </div>
            </div>
          </button>

          {/* Neutral Card */}
          <button
            type="button"
            onClick={() => onSelectCategory(selectedCategory === 'neutral' ? 'all' : 'neutral')}
            className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
              selectedCategory === 'neutral'
                ? 'bg-amber-500/15 border-amber-500/50 shadow-md shadow-amber-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Meh className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-100">Neutral Reviews</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono">
                    -0.40 &le; Compound &le; +0.40
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Factual, balanced statements, routine queries, or balanced feedback
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-xl font-bold font-mono text-amber-400">
                {neutralPct}%
              </span>
              <div className="text-xs text-slate-400 font-mono">
                {neutralCount} reviews
              </div>
            </div>
          </button>

          {/* Negative Card */}
          <button
            type="button"
            onClick={() => onSelectCategory(selectedCategory === 'negative' ? 'all' : 'negative')}
            className={`w-full text-left p-4 rounded-xl border transition-all flex items-center justify-between ${
              selectedCategory === 'negative'
                ? 'bg-rose-500/15 border-rose-500/50 shadow-md shadow-rose-500/10'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                <Frown className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-100">Negative Reviews</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-400 font-mono">
                    Compound &lt; -0.40
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Critical remarks, dissatisfaction, complaints, or negative sentiment
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-xl font-bold font-mono text-rose-400">
                {negativePct}%
              </span>
              <div className="text-xs text-slate-400 font-mono">
                {negativeCount} reviews
              </div>
            </div>
          </button>

          {/* VADER Polarity Metric Breakdown Chips */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-teal-400" />
              <span className="text-slate-300 font-medium">Dataset VADER Dimensions:</span>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <span title="Average positive ratio">
                Pos: <strong className="text-emerald-400">{avgPos}</strong>
              </span>
              <span title="Average neutral ratio">
                Neu: <strong className="text-amber-400">{avgNeu}</strong>
              </span>
              <span title="Average negative ratio">
                Neg: <strong className="text-rose-400">{avgNeg}</strong>
              </span>
              <span title="Mean normalized compound polarity">
                Compound: <strong className="text-teal-400">{avgCompound}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

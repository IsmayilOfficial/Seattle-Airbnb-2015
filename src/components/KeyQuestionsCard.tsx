import React from 'react';
import { HelpCircle, CheckCircle2, TrendingUp, Award, MessageSquare, ArrowRight, Sparkles } from 'lucide-react';
import { SentimentOverview, WordFrequency } from '../types';

interface KeyQuestionsCardProps {
  overview: SentimentOverview;
  topWords: WordFrequency[];
  onViewListings: () => void;
  onViewWordCloud: () => void;
  onViewExplorer: () => void;
}

export const KeyQuestionsCard: React.FC<KeyQuestionsCardProps> = ({
  overview,
  topWords,
  onViewListings,
  onViewWordCloud,
  onViewExplorer,
}) => {
  const isNetPositive = overview.positivePct > overview.negativePct;
  const top5Listings = overview.topListings.slice(0, 5);

  return (
    <div className="bg-gradient-to-b from-slate-900 to-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Core Research Questions &amp; Findings
                <span className="text-xs font-normal text-slate-400">
                  (Project 1.ipynb NLP Analysis)
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Answers derived directly from VADER polarity scoring &amp; text frequency models
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs">
            <span className="text-slate-400">Sample size:</span>
            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 font-mono font-bold">
              {overview.total} Reviews
            </span>
          </div>
        </div>

        {/* The 3 Core Questions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Question 1: Majority Happiness */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between hover:border-slate-700 transition">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <span className="text-xs uppercase tracking-wider font-semibold text-rose-400">
                  Question 1
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100 mb-3">
                Are the majority of people happy with their stay or not?
              </h3>

              {/* Verdict badge */}
              <div className="mb-4 p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="flex items-center gap-2 mb-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-emerald-400">
                    {isNetPositive
                      ? 'Verdict: Overwhelmingly Neutral to Positive'
                      : 'Verdict: Mixed Sentiment'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <strong className="text-emerald-400">{overview.positivePct}%</strong> positive reviews (compound &gt; 0.4) against only{' '}
                  <strong className="text-rose-400">{overview.negativePct}%</strong> negative reviews (compound &lt; -0.4).{' '}
                  <span className="text-slate-400">
                    The remaining {overview.neutralPct}% hold neutral sentiments (-0.4 &le; compound &le; 0.4). Average compound score is{' '}
                    <span className="font-mono text-slate-200 font-medium">
                      {overview.avgCompound > 0 ? `+${overview.avgCompound}` : overview.avgCompound}
                    </span>.
                  </span>
                </p>
              </div>

              {/* Sentiment ratio bar */}
              <div className="space-y-1.5 mb-2">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-emerald-400">Positive: {overview.positivePct}%</span>
                  <span className="text-amber-400">Neutral: {overview.neutralPct}%</span>
                  <span className="text-rose-400">Negative: {overview.negativePct}%</span>
                </div>
                <div className="h-2.5 w-full bg-slate-800 rounded-full flex overflow-hidden">
                  <div
                    style={{ width: `${overview.positivePct}%` }}
                    className="bg-emerald-500 hover:opacity-90 transition-all"
                    title={`Positive: ${overview.positiveCount} (${overview.positivePct}%)`}
                  />
                  <div
                    style={{ width: `${overview.neutralPct}%` }}
                    className="bg-amber-400 hover:opacity-90 transition-all"
                    title={`Neutral: ${overview.neutralCount} (${overview.neutralPct}%)`}
                  />
                  <div
                    style={{ width: `${overview.negativePct}%` }}
                    className="bg-rose-500 hover:opacity-90 transition-all"
                    title={`Negative: ${overview.negativeCount} (${overview.negativePct}%)`}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onViewExplorer}
              className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-rose-400 hover:text-rose-300 flex items-center justify-between group"
            >
              <span>Explore all {overview.total} individual reviews</span>
              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
            </button>
          </div>

          {/* Question 2: Top 5 Houses */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between hover:border-slate-700 transition">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-teal-500/20 text-teal-400 flex items-center justify-center text-xs font-bold">
                  2
                </span>
                <span className="text-xs uppercase tracking-wider font-semibold text-teal-400">
                  Question 2
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100 mb-3">
                Which were the top 5 houses / listings by review sentiment?
              </h3>

              <div className="space-y-2 mb-3">
                {top5Listings.map((listing, idx) => (
                  <div
                    key={listing.listingId}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900 border border-slate-850 hover:bg-slate-850 transition"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center font-bold text-[11px] text-slate-300 shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="font-mono text-slate-200 font-medium truncate" title={listing.listingId}>
                        {listing.listingId}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        ({listing.reviewCount} reviews)
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono font-medium">
                        {listing.positivePct}% Pos
                      </span>
                      <span className="font-mono font-bold text-slate-100 text-xs">
                        +{listing.avgCompound.toFixed(3)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onViewListings}
              className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-teal-400 hover:text-teal-300 flex items-center justify-between group"
            >
              <span>View full listings leaderboard</span>
              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
            </button>
          </div>

          {/* Question 3: Most Popular Words */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between hover:border-slate-700 transition">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-bold">
                  3
                </span>
                <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                  Question 3
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100 mb-3">
                What are the most popular words in the reviews?
              </h3>

              <p className="text-xs text-slate-400 mb-3">
                Top keywords identified after tokenizing and excluding standard English stopwords:
              </p>

              {/* Tag Cloud preview */}
              <div className="flex flex-wrap gap-1.5 mb-3">
                {topWords.slice(0, 16).map((item) => (
                  <span
                    key={item.text}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border ${
                      item.sentiment === 'positive'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                        : item.sentiment === 'negative'
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    <span>{item.text}</span>
                    <span className="text-[10px] opacity-60 font-mono">({item.count})</span>
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onViewWordCloud}
              className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center justify-between group"
            >
              <span>Open interactive WordCloud (top 100)</span>
              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

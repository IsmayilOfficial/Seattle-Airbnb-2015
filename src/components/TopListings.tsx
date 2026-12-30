import React, { useState } from 'react';
import { Award, Star, TrendingUp, MessageSquare, ExternalLink, ChevronDown, ChevronUp, Quote } from 'lucide-react';
import { ListingMetrics, ReviewRecord } from '../types';

interface TopListingsProps {
  listings: ListingMetrics[];
  onSelectListing: (listingId: string) => void;
  activeListingFilter?: string;
}

export const TopListings: React.FC<TopListingsProps> = ({
  listings,
  onSelectListing,
  activeListingFilter,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-800 gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            Top Listings Ranked by Sentiment Polarity
          </h2>
          <p className="text-xs text-slate-400">
            Replicating Notebook Cell 16 analysis: Grouping compound sentiment polarity ratings by listing ID
          </p>
        </div>

        {activeListingFilter && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Filtering listing:</span>
            <span className="font-mono text-rose-400 font-bold">{activeListingFilter}</span>
            <button
              type="button"
              onClick={() => onSelectListing('')}
              className="text-xs text-slate-400 hover:text-white underline ml-1"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {listings.map((listing, idx) => {
          const isTop5 = idx < 5;
          const isSelected = activeListingFilter === listing.listingId;
          const isExpanded = expandedId === listing.listingId;

          return (
            <div
              key={listing.listingId}
              className={`rounded-xl border transition-all ${
                isSelected
                  ? 'bg-rose-500/10 border-rose-500/50 shadow-md shadow-rose-500/10'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Left: Rank, ID & Quick Stats */}
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold font-mono text-sm shrink-0 ${
                      idx === 0
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : idx === 1
                        ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-500 border border-amber-700/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-slate-100 text-sm">
                        {listing.listingId}
                      </span>
                      {isTop5 && (
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Top 5
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        ({listing.reviewCount} total reviews)
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {listing.positivePct}% Positive
                      </span>
                      <span className="flex items-center gap-1 text-amber-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        {listing.neutralPct}% Neutral
                      </span>
                      <span className="flex items-center gap-1 text-rose-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                        {listing.negativePct}% Negative
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Scores & Actions */}
                <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                  <div className="text-left md:text-right">
                    <span className="text-xs text-slate-400 block">Mean Polarity:</span>
                    <span
                      className={`text-base font-bold font-mono ${
                        listing.avgCompound > 0.3
                          ? 'text-emerald-400'
                          : listing.avgCompound > 0
                          ? 'text-teal-400'
                          : 'text-slate-300'
                      }`}
                    >
                      {listing.avgCompound > 0 ? `+${listing.avgCompound}` : listing.avgCompound}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectListing(isSelected ? '' : listing.listingId)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        isSelected
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      {isSelected ? 'Filtering Active' : 'Filter Reviews'}
                    </button>

                    {listing.topReview && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(listing.listingId)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                        title="Show highlight review"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Expandable Top Review Quote */}
              {isExpanded && listing.topReview && (
                <div className="px-4 pb-4 pt-1 border-t border-slate-850 bg-slate-900/50 rounded-b-xl">
                  <div className="flex items-start gap-2 text-xs text-slate-300 italic p-3 rounded-lg bg-slate-950/80 border border-slate-800">
                    <Quote className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>"{listing.topReview}"</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

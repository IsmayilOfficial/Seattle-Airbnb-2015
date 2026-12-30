import React, { useState, useMemo } from 'react';
import { Search, Filter, ArrowUpDown, Download, ChevronLeft, ChevronRight, FileText, CheckCircle2, AlertCircle, HelpCircle } from 'lucide-react';
import { ReviewRecord, SentimentCategory } from '../types';

interface ReviewExplorerProps {
  reviews: ReviewRecord[];
  selectedCategory: SentimentCategory | 'all';
  onSelectCategory: (category: SentimentCategory | 'all') => void;
  selectedListing: string;
  onSelectListing: (listingId: string) => void;
  selectedWord: string;
  onSelectWord: (word: string) => void;
}

export const ReviewExplorer: React.FC<ReviewExplorerProps> = ({
  reviews,
  selectedCategory,
  onSelectCategory,
  selectedListing,
  onSelectListing,
  selectedWord,
  onSelectWord,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'highest' | 'lowest' | 'longest' | 'shortest' | 'id'>('highest');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Unique listings for dropdown
  const uniqueListings = useMemo(() => {
    const set = new Set<string>();
    for (const r of reviews) set.add(r.listingId);
    return Array.from(set).sort();
  }, [reviews]);

  // Filtered reviews
  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      // Category filter
      if (selectedCategory !== 'all' && r.sentiment !== selectedCategory) {
        return false;
      }
      // Listing filter
      if (selectedListing && r.listingId !== selectedListing) {
        return false;
      }
      // Word filter
      if (selectedWord && !r.comment.toLowerCase().includes(selectedWord.toLowerCase())) {
        return false;
      }
      // Text search
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (!r.comment.toLowerCase().includes(q) && !r.listingId.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [reviews, selectedCategory, selectedListing, selectedWord, searchTerm]);

  // Sorted reviews
  const sorted = useMemo(() => {
    const list = [...filtered];
    switch (sortBy) {
      case 'highest':
        return list.sort((a, b) => b.compound - a.compound);
      case 'lowest':
        return list.sort((a, b) => a.compound - b.compound);
      case 'longest':
        return list.sort((a, b) => b.comment.length - a.comment.length);
      case 'shortest':
        return list.sort((a, b) => a.comment.length - b.comment.length);
      default:
        return list;
    }
  }, [filtered, sortBy]);

  // Paginated
  const totalPages = Math.ceil(sorted.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginated = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safeCurrentPage, pageSize]);

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['id', 'listing_id', 'comment', 'positive', 'neutral', 'negative', 'compound', 'sentiment'];
    const rows = sorted.map((r) => [
      r.id,
      `"${r.listingId}"`,
      `"${r.comment.replace(/"/g, '""')}"`,
      r.positive,
      r.neutral,
      r.negative,
      r.compound,
      r.sentiment,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reviews_sentiment_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      {/* Top Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 mb-6 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-rose-400" />
            Review Explorer &amp; VADER Detail Table
          </h2>
          <p className="text-xs text-slate-400">
            Search, sort, filter, and inspect detailed polarity scores (Pos, Neu, Neg, Compound) for each comment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportToCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5 text-teal-400" />
            Export CSV ({sorted.length})
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 bg-slate-950 p-4 rounded-xl border border-slate-800">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search review text..."
            className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500/50"
          />
        </div>

        {/* Sentiment Filter */}
        <div>
          <select
            value={selectedCategory}
            onChange={(e) => {
              onSelectCategory(e.target.value as SentimentCategory | 'all');
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="all">All Sentiments</option>
            <option value="positive">Positive Only (&gt; 0.4)</option>
            <option value="neutral">Neutral Only ([-0.4, 0.4])</option>
            <option value="negative">Negative Only (&lt; -0.4)</option>
          </select>
        </div>

        {/* Listing Filter */}
        <div>
          <select
            value={selectedListing}
            onChange={(e) => {
              onSelectListing(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-rose-500/50 cursor-pointer font-mono"
          >
            <option value="">All Listings / Videos ({uniqueListings.length})</option>
            {uniqueListings.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {/* Sort dropdown */}
        <div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-rose-500/50 cursor-pointer"
          >
            <option value="highest">Highest Sentiment First</option>
            <option value="lowest">Lowest Sentiment First</option>
            <option value="longest">Longest Reviews First</option>
            <option value="shortest">Shortest Reviews First</option>
          </select>
        </div>
      </div>

      {/* Active filters chips */}
      {(selectedCategory !== 'all' || selectedListing || selectedWord || searchTerm) && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-xs">
          <span className="text-slate-400">Active filters:</span>
          {selectedCategory !== 'all' && (
            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1.5">
              Sentiment: <strong className="capitalize">{selectedCategory}</strong>
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="hover:text-rose-400 ml-1"
              >
                &times;
              </button>
            </span>
          )}
          {selectedListing && (
            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 font-mono flex items-center gap-1.5">
              Listing: <strong>{selectedListing}</strong>
              <button
                type="button"
                onClick={() => onSelectListing('')}
                className="hover:text-rose-400 ml-1"
              >
                &times;
              </button>
            </span>
          )}
          {selectedWord && (
            <span className="px-2.5 py-1 rounded-md bg-teal-500/10 text-teal-300 border border-teal-500/30 flex items-center gap-1.5">
              Word: <strong>"{selectedWord}"</strong>
              <button
                type="button"
                onClick={() => onSelectWord('')}
                className="hover:text-white ml-1"
              >
                &times;
              </button>
            </span>
          )}
          {searchTerm && (
            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-1.5">
              Search: <strong>"{searchTerm}"</strong>
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="hover:text-rose-400 ml-1"
              >
                &times;
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              onSelectListing('');
              onSelectWord('');
              setSearchTerm('');
            }}
            className="text-xs text-rose-400 hover:underline font-medium"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Review List */}
      <div className="space-y-3">
        {paginated.length === 0 ? (
          <div className="p-12 text-center text-slate-500 bg-slate-950 rounded-xl border border-slate-800">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium">No reviews match the selected filters</p>
            <p className="text-xs text-slate-600 mt-1">Try resetting the filters or clearing the search query</p>
          </div>
        ) : (
          paginated.map((review) => {
            let badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
            if (review.sentiment === 'positive') {
              badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
            } else if (review.sentiment === 'negative') {
              badgeClass = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
            }

            return (
              <div
                key={review.id}
                className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4.5 hover:border-slate-750 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold text-slate-300 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      {review.listingId}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border uppercase tracking-wider ${badgeClass}`}>
                      {review.sentiment}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      #{review.id}
                    </span>
                  </div>

                  {/* VADER Dimension Scores */}
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <span className="text-slate-400" title="VADER positive score">
                      Pos: <strong className="text-emerald-400">{review.positive.toFixed(3)}</strong>
                    </span>
                    <span className="text-slate-400" title="VADER neutral score">
                      Neu: <strong className="text-amber-400">{review.neutral.toFixed(3)}</strong>
                    </span>
                    <span className="text-slate-400" title="VADER negative score">
                      Neg: <strong className="text-rose-400">{review.negative.toFixed(3)}</strong>
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        review.compound > 0.4
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : review.compound < -0.4
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                      title="VADER Normalized Compound Score"
                    >
                      {review.compound > 0 ? `+${review.compound.toFixed(4)}` : review.compound.toFixed(4)}
                    </span>
                  </div>
                </div>

                {/* Review Text */}
                <p className="text-sm text-slate-200 leading-relaxed break-words font-normal">
                  {review.comment}
                </p>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between mt-6 pt-4 border-t border-slate-800 gap-3 text-xs">
          <span className="text-slate-400 font-medium">
            Showing {(safeCurrentPage - 1) * pageSize + 1} -{' '}
            {Math.min(safeCurrentPage * pageSize, sorted.length)} of {sorted.length} reviews
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 font-mono text-slate-300 font-medium">
              Page {safeCurrentPage} of {totalPages}
            </span>

            <button
              type="button"
              disabled={safeCurrentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

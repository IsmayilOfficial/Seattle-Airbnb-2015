import React, { useState, useMemo } from 'react';
import { ArrowUpDown, GitCompare, Download, ClipboardCheck, Pin, PanelRightOpen } from 'lucide-react';
import {
  DensityMode,
  ListingMetrics,
  NeighborhoodMetrics,
  SentimentThresholds,
} from '../types';

interface TopListingsProps {
  listings: ListingMetrics[];
  neighborhoodsRollup: NeighborhoodMetrics[];
  thresholds: SentimentThresholds;
  activeListingId: string;
  activeNeighborhood: string;
  density?: DensityMode;
  pinnedListingIds?: string[];
  onTogglePinListing?: (listingId: string) => void;
  onOpenDetail?: (listingId: string) => void;
  onSelectListing: (listingId: string) => void;
  onSelectNeighborhood: (neighborhood: string) => void;
  onCompareListing: (listingId: string) => void;
  onCompareNeighborhood: (neighborhood: string) => void;
  onOpenScorecard: (listingId: string) => void;
  compact?: boolean;
  onViewAll?: () => void;
}

type SortKey = 'sentiment' | 'rating' | 'reviews' | 'positive' | 'price';

function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const TopListings: React.FC<TopListingsProps> = ({
  listings,
  neighborhoodsRollup,
  thresholds,
  activeListingId,
  activeNeighborhood,
  density = 'comfortable',
  pinnedListingIds = [],
  onTogglePinListing,
  onOpenDetail,
  onSelectListing,
  onSelectNeighborhood,
  onCompareListing,
  onCompareNeighborhood,
  onOpenScorecard,
  compact = false,
  onViewAll,
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('sentiment');
  const [viewMode, setViewMode] = useState<'listings' | 'neighborhoods'>('listings');

  const rowPad = density === 'compact' ? 'py-2' : 'py-3';

  const neighborhoods = useMemo(() => {
    const set = new Set<string>();
    for (const l of listings) {
      if (l.neighborhood) set.add(l.neighborhood);
    }
    return Array.from(set).sort();
  }, [listings]);

  const effectiveMode =
    !compact && viewMode === 'neighborhoods' && neighborhoodsRollup.length > 0
      ? 'neighborhoods'
      : 'listings';

  const displayedListings = useMemo(() => {
    const list = activeNeighborhood
      ? listings.filter((l) => l.neighborhood === activeNeighborhood)
      : [...listings];

    list.sort((a, b) => {
      switch (sortKey) {
        case 'rating':
          return (b.avgRating ?? -1) - (a.avgRating ?? -1);
        case 'reviews':
          return b.reviewCount - a.reviewCount;
        case 'positive':
          return b.positivePct - a.positivePct;
        case 'price':
          return (b.nightlyPrice ?? 0) - (a.nightlyPrice ?? 0);
        default:
          return b.avgCompound - a.avgCompound;
      }
    });

    return compact ? list.slice(0, 6) : list;
  }, [listings, activeNeighborhood, sortKey, compact]);

  const displayedNeighborhoods = useMemo(() => {
    const list = [...neighborhoodsRollup];
    list.sort((a, b) => {
      switch (sortKey) {
        case 'rating':
          return (b.avgRating ?? -1) - (a.avgRating ?? -1);
        case 'reviews':
          return b.reviewCount - a.reviewCount;
        case 'positive':
          return b.positivePct - a.positivePct;
        case 'price':
          return (b.avgPrice ?? 0) - (a.avgPrice ?? 0);
        default:
          return b.avgCompound - a.avgCompound;
      }
    });
    return list;
  }, [neighborhoodsRollup, sortKey]);

  const hasRatings = listings.some((l) => l.avgRating !== null);
  const hasPrices = listings.some((l) => Boolean(l.nightlyPrice));

  const handleExportRollup = () => {
    if (effectiveMode === 'neighborhoods') {
      triggerCsvDownload(
        `seattle_stays_neighborhood_rollup_${Date.now()}.csv`,
        ['neighborhood', 'listings', 'reviews', 'avg_price', 'avg_rating', 'avg_sentiment', 'positive_pct', 'neutral_pct', 'negative_pct'],
        displayedNeighborhoods.map((n) => [
          n.neighborhood,
          n.listingCount,
          n.reviewCount,
          n.avgPrice ?? '',
          n.avgRating ?? '',
          n.avgCompound,
          n.positivePct,
          n.neutralPct,
          n.negativePct,
        ])
      );
    } else {
      triggerCsvDownload(
        `seattle_stays_listings_rollup_${Date.now()}.csv`,
        ['listing_id', 'title', 'neighborhood', 'room_type', 'nightly_price', 'host_name', 'reviews', 'avg_rating', 'avg_sentiment', 'positive_pct', 'neutral_pct', 'negative_pct'],
        displayedListings.map((l) => [
          l.listingId,
          l.title,
          l.neighborhood ?? '',
          l.roomType ?? '',
          l.nightlyPrice ?? '',
          l.hostName ?? '',
          l.reviewCount,
          l.avgRating ?? '',
          l.avgCompound,
          l.positivePct,
          l.neutralPct,
          l.negativePct,
        ])
      );
    }
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E6E3]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            {compact
              ? 'Top listings'
              : effectiveMode === 'neighborhoods'
              ? 'Neighborhood rollup'
              : 'Listings leaderboard'}
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            {compact
              ? 'Highest mean VADER sentiment across current dataset.'
              : effectiveMode === 'neighborhoods'
              ? 'Aggregated metrics grouped by neighborhood. Click a row to filter reviews.'
              : 'Click any row to filter reviews, open a scorecard, or compare side by side.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!compact && neighborhoodsRollup.length > 0 && (
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9]">
              <button
                type="button"
                onClick={() => setViewMode('listings')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  effectiveMode === 'listings'
                    ? 'bg-white text-[#14231F] shadow-sm'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                Listings ({listings.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('neighborhoods')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  effectiveMode === 'neighborhoods'
                    ? 'bg-white text-[#14231F] shadow-sm'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                Neighborhoods ({neighborhoodsRollup.length})
              </button>
            </div>
          )}

          {!compact && effectiveMode === 'listings' && neighborhoods.length > 0 && (
            <select
              aria-label="Filter by neighborhood"
              value={activeNeighborhood}
              onChange={(e) => onSelectNeighborhood(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
            >
              <option value="">All neighborhoods</option>
              {neighborhoods.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}

          {!compact && (
            <>
              <div className="inline-flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#64726D]" />
                <select
                  aria-label="Sort rows"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className="px-3 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
                >
                  <option value="sentiment">Sort by sentiment</option>
                  {hasRatings && <option value="rating">Sort by rating</option>}
                  <option value="positive">Sort by % positive</option>
                  <option value="reviews">Sort by review count</option>
                  {hasPrices && <option value="price">Sort by price</option>}
                </select>
              </div>
              <button
                type="button"
                onClick={handleExportRollup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </>
          )}

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all {listings.length}
            </button>
          )}
        </div>
      </div>

      {/* Mobile card layout */}
      <div className="md:hidden divide-y divide-[#ECEFED]">
        {effectiveMode === 'neighborhoods'
          ? displayedNeighborhoods.map((hood, idx) => {
              const isSelected = activeNeighborhood === hood.neighborhood;
              const scoreText =
                hood.avgCompound > 0
                  ? `+${hood.avgCompound.toFixed(3)}`
                  : hood.avgCompound.toFixed(3);
              const scoreClass =
                hood.avgCompound > thresholds.positive
                  ? 'text-[#15803D]'
                  : hood.avgCompound < thresholds.negative
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]';

              return (
                <div
                  key={hood.neighborhood}
                  onClick={() => onSelectNeighborhood(isSelected ? '' : hood.neighborhood)}
                  className={`p-4 space-y-2 cursor-pointer ${
                    isSelected ? 'bg-[#EBF3F0]' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] text-[#64726D] mr-1.5">#{idx + 1}</span>
                      <span className="text-sm font-semibold text-[#14231F]">{hood.neighborhood}</span>
                      <p className="text-xs text-[#64726D] mt-0.5">
                        {hood.listingCount} {hood.listingCount === 1 ? 'listing' : 'listings'} · {hood.reviewCount} rev
                        {hood.avgPrice !== null ? ` · $${hood.avgPrice}/nt` : ''}
                      </p>
                    </div>
                    <span className={`font-mono text-sm font-semibold tabular-nums ${scoreClass}`}>
                      {scoreText}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] font-mono text-[#64726D]">
                      {hood.positivePct}% pos
                      {hood.avgRating !== null ? ` · ${hood.avgRating.toFixed(2)}★` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCompareNeighborhood(hood.neighborhood)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E6E3] text-xs font-medium text-[#475550] hover:text-[#1E5B4C] cursor-pointer"
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      Compare
                    </button>
                  </div>
                </div>
              );
            })
          : displayedListings.map((listing, idx) => {
              const isSelected = activeListingId === listing.listingId;
              const scoreText =
                listing.avgCompound > 0
                  ? `+${listing.avgCompound.toFixed(3)}`
                  : listing.avgCompound.toFixed(3);
              const scoreClass =
                listing.avgCompound > thresholds.positive
                  ? 'text-[#15803D]'
                  : listing.avgCompound < thresholds.negative
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]';

              return (
                <div
                  key={listing.listingId}
                  onClick={() => onSelectListing(isSelected ? '' : listing.listingId)}
                  className={`p-4 space-y-2.5 cursor-pointer ${
                    isSelected ? 'bg-[#EBF3F0]' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14231F] leading-snug">
                        <span className="font-mono text-xs text-[#64726D] mr-1.5">#{idx + 1}</span>
                        {listing.title}
                      </p>
                      <p className="text-xs text-[#64726D] mt-0.5">
                        {[
                          listing.neighborhood,
                          listing.nightlyPrice ? `$${listing.nightlyPrice}/nt` : null,
                          `${listing.reviewCount} rev`,
                          listing.avgRating !== null ? `${listing.avgRating.toFixed(2)}★` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`font-mono text-sm font-semibold tabular-nums ${scoreClass}`}>
                        {scoreText}
                      </span>
                      <p className="text-[11px] font-mono text-[#64726D]">{listing.positivePct}% pos</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {onTogglePinListing && (
                      <button
                        type="button"
                        onClick={() => onTogglePinListing(listing.listingId)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                          pinnedListingIds.includes(listing.listingId)
                            ? 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]'
                            : 'bg-white border-[#E2E6E3] text-[#475550]'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        {pinnedListingIds.includes(listing.listingId) ? 'Pinned' : 'Pin'}
                      </button>
                    )}
                    {onOpenDetail && (
                      <button
                        type="button"
                        onClick={() => onOpenDetail(listing.listingId)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E6E3] bg-white text-[11px] font-medium text-[#475550] cursor-pointer"
                      >
                        <PanelRightOpen className="w-3 h-3" />
                        Details
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenScorecard(listing.listingId)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E6E3] bg-white text-[11px] font-medium text-[#475550] cursor-pointer"
                    >
                      <ClipboardCheck className="w-3 h-3" />
                      Scorecard
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompareListing(listing.listingId)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E2E6E3] bg-white text-[11px] font-medium text-[#475550] cursor-pointer"
                    >
                      <GitCompare className="w-3 h-3" />
                      Compare
                    </button>
                  </div>
                </div>
              );
            })}
      </div>

      {/* Desktop table layout */}
      <div className="hidden md:block overflow-x-auto">
        {effectiveMode === 'neighborhoods' ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6E3] text-[11px] font-medium text-[#64726D] bg-[#FAFBFA]">
                <th className="py-2.5 pl-6 pr-3 w-12">Rank</th>
                <th className="py-2.5 px-3">Neighborhood</th>
                {hasPrices && <th className="py-2.5 px-3 text-right">Avg rate</th>}
                {hasRatings && <th className="py-2.5 px-3 text-right">Rating</th>}
                <th className="py-2.5 px-3 text-right">Reviews</th>
                <th className="py-2.5 px-3 text-right">Split</th>
                <th className="py-2.5 px-3 text-right">Sentiment</th>
                <th className="py-2.5 pl-3 pr-6 text-right w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFED] text-sm">
              {displayedNeighborhoods.map((hood, idx) => {
                const isSelected = activeNeighborhood === hood.neighborhood;
                const scoreText =
                  hood.avgCompound > 0
                    ? `+${hood.avgCompound.toFixed(3)}`
                    : hood.avgCompound.toFixed(3);
                const scoreClass =
                  hood.avgCompound > thresholds.positive
                    ? 'text-[#15803D]'
                    : hood.avgCompound < thresholds.negative
                    ? 'text-[#BE123C]'
                    : 'text-[#14231F]';

                return (
                  <tr
                    key={hood.neighborhood}
                    onClick={() =>
                      onSelectNeighborhood(isSelected ? '' : hood.neighborhood)
                    }
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EBF3F0]' : 'hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <td className={`${rowPad} pl-6 pr-3 font-mono text-xs text-[#64726D] tabular-nums`}>
                      {idx + 1}
                    </td>
                    <td className={`${rowPad} px-3 min-w-[190px]`}>
                      <p className="font-medium text-[#14231F] text-sm">{hood.neighborhood}</p>
                      <p className="text-xs text-[#64726D] mt-0.5">
                        {hood.listingCount} {hood.listingCount === 1 ? 'listing' : 'listings'}
                        {hood.topKeywords.length > 0
                          ? ` · ${hood.topKeywords.slice(0, 3).map((k) => k.text).join(', ')}`
                          : ''}
                      </p>
                    </td>
                    {hasPrices && (
                      <td className={`${rowPad} px-3 text-right font-mono text-xs text-[#475550] tabular-nums`}>
                        {hood.avgPrice !== null ? `$${hood.avgPrice}/nt` : '—'}
                      </td>
                    )}
                    {hasRatings && (
                      <td className={`${rowPad} px-3 text-right font-mono text-xs text-[#14231F] tabular-nums`}>
                        {hood.avgRating !== null ? hood.avgRating.toFixed(2) : '—'}
                      </td>
                    )}
                    <td className={`${rowPad} px-3 text-right font-mono text-xs text-[#475550] tabular-nums`}>
                      {hood.reviewCount}
                    </td>
                    <td className={`${rowPad} px-3 text-right`}>
                      <div className="inline-flex flex-col items-end gap-1">
                        <div className="w-20 h-1.5 bg-[#ECEFED] rounded-full overflow-hidden flex">
                          <div style={{ width: `${hood.positivePct}%` }} className="bg-[#15803D]" />
                          <div style={{ width: `${hood.neutralPct}%` }} className="bg-[#D97706]" />
                          <div style={{ width: `${hood.negativePct}%` }} className="bg-[#BE123C]" />
                        </div>
                        <span className="text-[11px] font-mono text-[#64726D] tabular-nums">
                          {hood.positivePct}% pos
                        </span>
                      </div>
                    </td>
                    <td className={`${rowPad} px-3 text-right font-mono text-sm font-semibold tabular-nums ${scoreClass}`}>
                      {scoreText}
                    </td>
                    <td
                      className={`${rowPad} pl-3 pr-6 text-right`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onCompareNeighborhood(hood.neighborhood)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#475550] hover:text-[#1E5B4C] hover:bg-[#EBF3F0] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                        Compare
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6E3] text-[11px] font-medium text-[#64726D] bg-[#FAFBFA]">
                <th className="py-2.5 pl-6 pr-3 w-12">Rank</th>
                <th className="py-2.5 px-3">Listing</th>
                {hasRatings && <th className="py-2.5 px-3 text-right">Rating</th>}
                <th className="py-2.5 px-3 text-right">Reviews</th>
                <th className="py-2.5 px-3 text-right">Split</th>
                <th className="py-2.5 px-3 text-right">Sentiment</th>
                <th className="py-2.5 pl-3 pr-6 text-right w-44">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFED] text-sm">
              {displayedListings.map((listing, idx) => {
                const isSelected = activeListingId === listing.listingId;
                const scoreText =
                  listing.avgCompound > 0
                    ? `+${listing.avgCompound.toFixed(3)}`
                    : listing.avgCompound.toFixed(3);
                const scoreClass =
                  listing.avgCompound > thresholds.positive
                    ? 'text-[#15803D]'
                    : listing.avgCompound < thresholds.negative
                    ? 'text-[#BE123C]'
                    : 'text-[#14231F]';

                return (
                  <tr
                    key={listing.listingId}
                    onClick={() => onSelectListing(isSelected ? '' : listing.listingId)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EBF3F0]' : 'hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <td className={`${rowPad} pl-6 pr-3 font-mono text-xs text-[#64726D] tabular-nums`}>
                      {idx + 1}
                    </td>
                    <td className={`${rowPad} px-3 min-w-[200px]`}>
                      <p className="font-medium text-[#14231F] text-sm leading-snug">
                        {listing.title}
                      </p>
                      <p className="text-xs text-[#64726D] mt-0.5">
                        {[
                          listing.neighborhood,
                          listing.roomType,
                          listing.nightlyPrice ? `$${listing.nightlyPrice}/nt` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || listing.listingId}
                      </p>
                    </td>
                    {hasRatings && (
                      <td className={`${rowPad} px-3 text-right font-mono text-xs text-[#14231F] tabular-nums`}>
                        {listing.avgRating !== null ? listing.avgRating.toFixed(2) : '—'}
                      </td>
                    )}
                    <td className={`${rowPad} px-3 text-right font-mono text-xs text-[#475550] tabular-nums`}>
                      {listing.reviewCount}
                    </td>
                    <td className={`${rowPad} px-3 text-right`}>
                      <div className="inline-flex flex-col items-end gap-1">
                        <div className="w-20 h-1.5 bg-[#ECEFED] rounded-full overflow-hidden flex">
                          <div style={{ width: `${listing.positivePct}%` }} className="bg-[#15803D]" />
                          <div style={{ width: `${listing.neutralPct}%` }} className="bg-[#D97706]" />
                          <div style={{ width: `${listing.negativePct}%` }} className="bg-[#BE123C]" />
                        </div>
                        <span className="text-[11px] font-mono text-[#64726D] tabular-nums">
                          {listing.positivePct}% pos
                        </span>
                      </div>
                    </td>
                    <td className={`${rowPad} px-3 text-right font-mono text-sm font-semibold tabular-nums ${scoreClass}`}>
                      {scoreText}
                    </td>
                    <td
                      className={`${rowPad} pl-3 pr-6 text-right`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1">
                        {onTogglePinListing && (
                          <button
                            type="button"
                            onClick={() => onTogglePinListing(listing.listingId)}
                            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                              pinnedListingIds.includes(listing.listingId)
                                ? 'bg-[#EBF3F0] text-[#1E5B4C]'
                                : 'text-[#64726D] hover:text-[#1E5B4C] hover:bg-[#EBF3F0]'
                            }`}
                            title={
                              pinnedListingIds.includes(listing.listingId)
                                ? 'Unpin listing'
                                : 'Pin listing to compare tray'
                            }
                            aria-label="Pin listing"
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onOpenDetail && (
                          <button
                            type="button"
                            onClick={() => onOpenDetail(listing.listingId)}
                            className="p-1.5 rounded-md text-[#64726D] hover:text-[#1E5B4C] hover:bg-[#EBF3F0] transition-colors cursor-pointer"
                            title="Quick drill-down drawer"
                            aria-label="Open quick drill-down"
                          >
                            <PanelRightOpen className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenScorecard(listing.listingId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#475550] hover:text-[#1E5B4C] hover:bg-[#EBF3F0] transition-colors cursor-pointer whitespace-nowrap"
                          title="Open automated scorecard"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Scorecard
                        </button>
                        <button
                          type="button"
                          onClick={() => onCompareListing(listing.listingId)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#475550] hover:text-[#1E5B4C] hover:bg-[#EBF3F0] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                          Compare
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};

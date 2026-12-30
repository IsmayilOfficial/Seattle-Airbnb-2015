import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Plus, X } from 'lucide-react';
import {
  ListingMetrics,
  NeighborhoodMetrics,
  SentimentThresholds,
  TopicDefinition,
} from '../types';

interface ComparableEntity {
  id: string;
  label: string;
  subtitle: string;
  avgCompound: number;
  avgRating: number | null;
  nightlyPrice: number | null;
  reviewCount: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  topKeywords: Array<{ text: string; count: number }>;
  topReview: string;
  topReviewScore: number;
  criticalReview: string;
  criticalReviewScore: number;
  topicScores: Record<string, { count: number; avgCompound: number | null; positivePct: number }>;
}

interface ListingComparisonProps {
  mode: 'listings' | 'neighborhoods';
  onChangeMode: (mode: 'listings' | 'neighborhoods') => void;
  listings: ListingMetrics[];
  neighborhoods: NeighborhoodMetrics[];
  selectedIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
  onFilterListingReviews: (listingId: string) => void;
  onFilterNeighborhoodReviews: (neighborhood: string) => void;
}

const SERIES_COLORS = ['#1E5B4C', '#6D929C', '#B4652A', '#475569'];

export const ListingComparison: React.FC<ListingComparisonProps> = ({
  mode,
  onChangeMode,
  listings,
  neighborhoods,
  selectedIds,
  onChangeSelectedIds,
  topicDefinitions,
  thresholds,
  onFilterListingReviews,
  onFilterNeighborhoodReviews,
}) => {
  const effectiveMode =
    mode === 'neighborhoods' && neighborhoods.length >= 2 ? 'neighborhoods' : 'listings';

  const pool: ComparableEntity[] = useMemo(() => {
    if (effectiveMode === 'neighborhoods') {
      return neighborhoods.map((n) => ({
        id: n.neighborhood,
        label: n.neighborhood,
        subtitle: [
          `${n.listingCount} ${n.listingCount === 1 ? 'listing' : 'listings'}`,
          n.avgPrice ? `~$${n.avgPrice}/night` : null,
          `${n.reviewCount} reviews`,
        ]
          .filter(Boolean)
          .join(' · '),
        avgCompound: n.avgCompound,
        avgRating: n.avgRating,
        nightlyPrice: n.avgPrice,
        reviewCount: n.reviewCount,
        positiveCount: n.positiveCount,
        neutralCount: n.neutralCount,
        negativeCount: n.negativeCount,
        positivePct: n.positivePct,
        neutralPct: n.neutralPct,
        negativePct: n.negativePct,
        topKeywords: n.topKeywords,
        topReview: n.topReview,
        topReviewScore: n.topReviewScore,
        criticalReview: n.criticalReview,
        criticalReviewScore: n.criticalReviewScore,
        topicScores: n.topicScores,
      }));
    }

    return listings.map((l) => ({
      id: l.listingId,
      label: l.title,
      subtitle: [
        l.neighborhood,
        l.roomType,
        l.nightlyPrice ? `$${l.nightlyPrice}/night` : null,
        `${l.reviewCount} reviews`,
      ]
        .filter(Boolean)
        .join(' · '),
      avgCompound: l.avgCompound,
      avgRating: l.avgRating,
      nightlyPrice: l.nightlyPrice ?? null,
      reviewCount: l.reviewCount,
      positiveCount: l.positiveCount,
      neutralCount: l.neutralCount,
      negativeCount: l.negativeCount,
      positivePct: l.positivePct,
      neutralPct: l.neutralPct,
      negativePct: l.negativePct,
      topKeywords: l.topKeywords,
      topReview: l.topReview,
      topReviewScore: l.topReviewScore,
      criticalReview: l.criticalReview,
      criticalReviewScore: l.criticalReviewScore,
      topicScores: l.topicScores,
    }));
  }, [effectiveMode, listings, neighborhoods]);

  if (pool.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Side-by-side comparison
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          At least two {effectiveMode} are required to compare metrics. Upload a multi-listing CSV or switch back to Seattle Airbnb.
        </p>
      </section>
    );
  }

  // Ensure selected slots are always valid items from pool (2 to 4 items)
  const resolvedItems: ComparableEntity[] = [];
  for (const id of selectedIds) {
    const found = pool.find((item) => item.id === id);
    if (found && !resolvedItems.some((r) => r.id === found.id)) {
      resolvedItems.push(found);
    }
  }
  while (resolvedItems.length < 2) {
    const fallback = pool.find((p) => !resolvedItems.some((r) => r.id === p.id));
    if (!fallback) break;
    resolvedItems.push(fallback);
  }

  const formatSigned = (n: number, digits = 3) =>
    n > 0 ? `+${n.toFixed(digits)}` : n.toFixed(digits);

  const topicChartData = topicDefinitions.map((def) => {
    const row: Record<string, string | number> = { topic: def.label };
    resolvedItems.forEach((item, idx) => {
      const scoreObj = item.topicScores[def.key];
      row[`series_${idx}`] = scoreObj?.avgCompound ?? 0;
      row[`count_${idx}`] = scoreObj?.count ?? 0;
    });
    return row;
  });

  const handleSlotChange = (slotIdx: number, nextId: string) => {
    const next = resolvedItems.map((i) => i.id);
    next[slotIdx] = nextId;
    onChangeSelectedIds(next);
  };

  const handleAddSlot = () => {
    if (resolvedItems.length >= 4) return;
    const candidate = pool.find((p) => !resolvedItems.some((r) => r.id === p.id));
    if (!candidate) return;
    onChangeSelectedIds([...resolvedItems.map((i) => i.id), candidate.id]);
  };

  const handleRemoveSlot = (slotIdx: number) => {
    if (resolvedItems.length <= 2) return;
    onChangeSelectedIds(resolvedItems.filter((_, i) => i !== slotIdx).map((item) => item.id));
  };

  const gridCols =
    resolvedItems.length === 2
      ? 'md:grid-cols-2'
      : resolvedItems.length === 3
      ? 'md:grid-cols-3'
      : 'md:grid-cols-2 xl:grid-cols-4';

  const selectorGridCols =
    resolvedItems.length === 2
      ? 'md:grid-cols-2'
      : resolvedItems.length === 3
      ? 'md:grid-cols-3'
      : 'md:grid-cols-2 xl:grid-cols-4';

  return (
    <div className="space-y-6">
      {/* Selector & Mode Toolbar */}
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#14231F]">
              Compare {effectiveMode === 'neighborhoods' ? 'neighborhoods' : 'listings'}
            </h1>
            <p className="text-sm text-[#64726D] mt-1">
              Compare 2 to 4 {effectiveMode} side by side across sentiment, topic scores, and guest quotes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {neighborhoods.length >= 2 && (
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9]">
                <button
                  type="button"
                  onClick={() => onChangeMode('listings')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    effectiveMode === 'listings'
                      ? 'bg-white text-[#14231F] shadow-sm'
                      : 'text-[#475550] hover:text-[#14231F]'
                  }`}
                >
                  Listings
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode('neighborhoods')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    effectiveMode === 'neighborhoods'
                      ? 'bg-white text-[#14231F] shadow-sm'
                      : 'text-[#475550] hover:text-[#14231F]'
                  }`}
                >
                  Neighborhoods
                </button>
              </div>
            )}

            {resolvedItems.length < 4 && pool.length > resolvedItems.length && (
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] hover:text-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add {effectiveMode === 'neighborhoods' ? 'neighborhood' : 'listing'}
              </button>
            )}
          </div>
        </div>

        <div className={`grid grid-cols-1 ${selectorGridCols} gap-3`}>
          {resolvedItems.map((item, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={`compare-slot-${idx}`}
                  className="font-medium text-[#475550] inline-flex items-center gap-1.5"
                >
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: SERIES_COLORS[idx] }}
                  />
                  Selection {String.fromCharCode(65 + idx)}
                </label>
                {resolvedItems.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label={`Remove selection ${String.fromCharCode(65 + idx)}`}
                    className="text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <select
                id={`compare-slot-${idx}`}
                value={item.id}
                onChange={(e) => handleSlotChange(idx, e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs sm:text-sm text-[#14231F] cursor-pointer focus:border-[#1E5B4C]"
              >
                {pool.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({formatSigned(opt.avgCompound)})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* Topic-by-topic grouped bar comparison */}
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Topic sentiment comparison
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Mean compound polarity across all {topicDefinitions.length} active topics.
          </p>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topicChartData}
              margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
              <XAxis
                dataKey="topic"
                tick={{ fill: '#14231F', fontSize: 12 }}
                axisLine={{ stroke: '#E2E6E3' }}
                tickLine={false}
              />
              <YAxis
                domain={[-0.6, 1]}
                tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={0} stroke="#CBD3CE" />
              <Tooltip
                cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as Record<string, string | number>;
                  return (
                    <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                      <p className="font-semibold text-[#14231F] mb-1">{label}</p>
                      {resolvedItems.map((item, idx) => {
                        const val = Number(row[`series_${idx}`] ?? 0);
                        const cnt = Number(row[`count_${idx}`] ?? 0);
                        return (
                          <p
                            key={item.id}
                            className="font-mono"
                            style={{ color: SERIES_COLORS[idx] }}
                          >
                            {String.fromCharCode(65 + idx)}: {cnt > 0 ? formatSigned(val) : 'No mentions'} ({cnt})
                          </p>
                        );
                      })}
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              {resolvedItems.map((item, idx) => (
                <Bar
                  key={item.id}
                  dataKey={`series_${idx}`}
                  name={`${String.fromCharCode(65 + idx)} · ${item.label.length > 18 ? `${item.label.slice(0, 17)}…` : item.label}`}
                  fill={SERIES_COLORS[idx]}
                  radius={[4, 4, 0, 0]}
                  barSize={resolvedItems.length >= 3 ? 18 : 26}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Multi-column detailed readout */}
      <section className={`bg-white border border-[#E2E6E3] rounded-xl grid grid-cols-1 ${gridCols} overflow-hidden`}>
        {resolvedItems.map((item, idx) => (
          <div
            key={item.id}
            className={`p-5 space-y-4 flex flex-col border-[#E2E6E3] ${
              idx > 0 ? 'border-t md:border-t-0 md:border-l' : ''
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: SERIES_COLORS[idx] }}
                />
                <h3 className="font-display text-base font-semibold text-[#14231F] truncate">
                  {item.label}
                </h3>
              </div>
              <p className="text-[11px] text-[#64726D]">{item.subtitle}</p>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#E2E6E3]">
              <div>
                <p className="text-[10px] text-[#64726D]">Sentiment</p>
                <p
                  className={`mt-0.5 text-base font-semibold font-mono tabular-nums ${
                    item.avgCompound > thresholds.positive
                      ? 'text-[#15803D]'
                      : item.avgCompound < thresholds.negative
                      ? 'text-[#BE123C]'
                      : 'text-[#14231F]'
                  }`}
                >
                  {formatSigned(item.avgCompound)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#64726D]">Rating</p>
                <p className="mt-0.5 text-base font-semibold font-mono text-[#14231F] tabular-nums">
                  {item.avgRating !== null ? item.avgRating.toFixed(2) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#64726D]">Positive</p>
                <p className="mt-0.5 text-base font-semibold font-mono text-[#15803D] tabular-nums">
                  {item.positivePct}%
                </p>
              </div>
            </div>

            <div>
              <div className="h-2 w-full bg-[#ECEFED] rounded-full overflow-hidden flex">
                <div style={{ width: `${item.positivePct}%` }} className="bg-[#15803D]" />
                <div style={{ width: `${item.neutralPct}%` }} className="bg-[#D97706]" />
                <div style={{ width: `${item.negativePct}%` }} className="bg-[#BE123C]" />
              </div>
              <p className="mt-1 text-[10px] font-mono text-[#64726D] tabular-nums">
                {item.positiveCount} pos · {item.neutralCount} neu · {item.negativeCount} neg
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-[#14231F] mb-1">Frequent words</p>
              <p className="text-xs text-[#475550] leading-relaxed">
                {item.topKeywords.length > 0
                  ? item.topKeywords.slice(0, 5).map((k) => `${k.text} (${k.count})`).join(' · ')
                  : 'Not enough text'}
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#ECEFED] flex-1">
              <div>
                <p className="text-[10px] font-medium text-[#15803D] mb-0.5">
                  Highest · <span className="font-mono">{formatSigned(item.topReviewScore)}</span>
                </p>
                <p className="text-xs text-[#475550] leading-relaxed line-clamp-3">
                  “{item.topReview}”
                </p>
              </div>
              {item.criticalReview && (
                <div>
                  <p className="text-[10px] font-medium text-[#BE123C] mb-0.5">
                    Most critical ·{' '}
                    <span className="font-mono">{formatSigned(item.criticalReviewScore)}</span>
                  </p>
                  <p className="text-xs text-[#475550] leading-relaxed line-clamp-3">
                    “{item.criticalReview}”
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                effectiveMode === 'neighborhoods'
                  ? onFilterNeighborhoodReviews(item.id)
                  : onFilterListingReviews(item.id)
              }
              className="self-start text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              View {item.reviewCount} reviews
            </button>
          </div>
        ))}
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import { NeighborhoodMetrics, SentimentThresholds } from '../types';

interface SeattleMapProps {
  neighborhoods: NeighborhoodMetrics[];
  thresholds: SentimentThresholds;
  activeNeighborhood: string;
  onSelectNeighborhood: (neighborhood: string) => void;
}

// Accurate stylized SVG coordinates inside 560x420 viewBox framing Seattle waterways
const NEIGHBORHOOD_COORDS: Record<string, { x: number; y: number; dx?: number; dy?: number; align?: 'start' | 'end' | 'middle' }> = {
  'Ballard':             { x: 185, y: 112, dx: -14, dy: 4, align: 'end' },
  'Fremont':             { x: 256, y: 138, dx: -12, dy: -10, align: 'end' },
  'Wallingford':         { x: 306, y: 120, dx: 0, dy: -14, align: 'middle' },
  'University District': { x: 368, y: 122, dx: 14, dy: 4, align: 'start' },
  'Queen Anne':          { x: 242, y: 204, dx: -14, dy: 0, align: 'end' },
  'South Lake Union':    { x: 298, y: 196, dx: 13, dy: -2, align: 'start' },
  'Madison Park':        { x: 408, y: 212, dx: 14, dy: 4, align: 'start' },
  'Capitol Hill':        { x: 342, y: 224, dx: 14, dy: 4, align: 'start' },
  'Belltown':            { x: 266, y: 242, dx: -13, dy: 4, align: 'end' },
  'Downtown':            { x: 286, y: 266, dx: 14, dy: 4, align: 'start' },
  'Pioneer Square':      { x: 282, y: 296, dx: 14, dy: 6, align: 'start' },
  'West Seattle':        { x: 162, y: 318, dx: -14, dy: 5, align: 'end' },
};

type MapMetric = 'sentiment' | 'rating' | 'price' | 'volume';

export const SeattleMap: React.FC<SeattleMapProps> = ({
  neighborhoods,
  thresholds,
  activeNeighborhood,
  onSelectNeighborhood,
}) => {
  const [hovered, setHovered] = useState<NeighborhoodMetrics | null>(null);
  const [metric, setMetric] = useState<MapMetric>('sentiment');

  const matched = neighborhoods.filter((n) => Boolean(NEIGHBORHOOD_COORDS[n.neighborhood]));
  if (matched.length === 0) return null;

  const maxReviews = Math.max(...matched.map((m) => m.reviewCount), 1);
  const prices = matched.map((m) => m.avgPrice ?? 0).filter((p) => p > 0);
  const minPrice = prices.length ? Math.min(...prices) : 80;
  const maxPrice = prices.length ? Math.max(...prices) : 250;

  const getColor = (hood: NeighborhoodMetrics) => {
    if (metric === 'sentiment') {
      if (hood.avgCompound > thresholds.positive) return '#15803D';
      if (hood.avgCompound < thresholds.negative) return '#BE123C';
      return '#D97706';
    }
    if (metric === 'rating') {
      if (hood.avgRating === null) return '#94A3B8';
      if (hood.avgRating >= 4.5) return '#15803D';
      if (hood.avgRating >= 3.8) return '#D97706';
      return '#BE123C';
    }
    if (metric === 'price') {
      if (!hood.avgPrice) return '#94A3B8';
      const span = Math.max(maxPrice - minPrice, 1);
      const t = (hood.avgPrice - minPrice) / span;
      if (t >= 0.66) return '#1E5B4C';
      if (t >= 0.33) return '#4E8F7C';
      return '#8EBAB0';
    }
    // volume
    const ratio = hood.reviewCount / maxReviews;
    if (ratio >= 0.72) return '#14231F';
    if (ratio >= 0.42) return '#1E5B4C';
    return '#6B9A8E';
  };

  const getRadius = (hood: NeighborhoodMetrics) => {
    if (metric === 'volume') {
      return Math.round(7 + (hood.reviewCount / maxReviews) * 10);
    }
    if (metric === 'price' && hood.avgPrice) {
      const span = Math.max(maxPrice - minPrice, 1);
      return Math.round(7 + ((hood.avgPrice - minPrice) / span) * 8);
    }
    return Math.round(7 + (hood.reviewCount / maxReviews) * 7);
  };

  const formatMetricSummary = (hood: NeighborhoodMetrics) => {
    const sent =
      hood.avgCompound > 0 ? `+${hood.avgCompound.toFixed(3)}` : hood.avgCompound.toFixed(3);
    if (metric === 'rating') {
      return `${hood.avgRating !== null ? `${hood.avgRating.toFixed(2)}★` : 'Unrated'} · ${sent} · ${hood.reviewCount} reviews`;
    }
    if (metric === 'price') {
      return `${hood.avgPrice ? `$${hood.avgPrice}/nt` : 'No price'} · ${sent} · ${hood.reviewCount} reviews`;
    }
    if (metric === 'volume') {
      return `${hood.reviewCount} reviews (${hood.listingCount} listing${hood.listingCount === 1 ? '' : 's'}) · ${sent}`;
    }
    return `${sent} sentiment${hood.avgPrice ? ` · $${hood.avgPrice}/nt` : ''} · ${hood.reviewCount} reviews`;
  };

  const METRIC_OPTIONS: Array<{ id: MapMetric; label: string }> = [
    { id: 'sentiment', label: 'Sentiment' },
    { id: 'rating', label: 'Rating' },
    { id: 'price', label: 'Price' },
    { id: 'volume', label: 'Volume' },
  ];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Seattle neighborhood map
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Click any pin to cross-filter reviews. Switch metric to recolor by {metric}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Map color metric"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#EAECE9]"
          >
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  metric === opt.id
                    ? 'bg-white text-[#14231F] shadow-sm'
                    : 'text-[#475550] hover:text-[#14231F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {activeNeighborhood && (
            <button
              type="button"
              onClick={() => onSelectNeighborhood('')}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              All
            </button>
          )}
        </div>
      </div>

      <div className="relative bg-[#EFF4F3] rounded-lg border border-[#DCE4E1] overflow-hidden flex-1 min-h-[300px] flex items-center justify-center">
        <svg
          viewBox="0 0 560 400"
          className="w-full h-full max-h-[340px]"
          role="img"
          aria-label={`Stylized map of Seattle neighborhoods colored by ${metric}`}
        >
          {/* Main Seattle landmass */}
          <path
            d="M 150,0 L 420,0 L 430,85 L 442,165 L 428,235 L 415,310 L 425,400 L 240,400 L 238,340 L 258,315 L 266,272 L 248,242 L 210,218 L 195,180 L 175,148 L 145,118 L 152,65 Z"
            fill="#FAFBF9"
            stroke="#CBD6D2"
            strokeWidth="1.5"
          />
          {/* West Seattle / Alki peninsula */}
          <path
            d="M 110,400 L 116,320 L 138,292 L 172,290 L 195,315 L 214,352 L 218,400 Z"
            fill="#FAFBF9"
            stroke="#CBD6D2"
            strokeWidth="1.5"
          />
          {/* Lake Union */}
          <path
            d="M 278,162 C 296,154 316,162 318,178 C 320,196 304,205 288,200 C 272,196 266,174 278,162 Z"
            fill="#E3ECEB"
            stroke="#C2D2CE"
            strokeWidth="1"
          />
          {/* Ship Canal / Ballard Locks */}
          <path
            d="M 152,126 C 185,134 218,144 246,152 C 262,157 272,160 280,166"
            fill="none"
            stroke="#E3ECEB"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Lake Washington shoreline */}
          <path
            d="M 420,0 L 560,0 L 560,400 L 425,400 L 415,310 L 428,235 L 442,165 L 430,85 Z"
            fill="#E3ECEB"
          />
          {/* Subtle water labels */}
          <text x="64" y="185" fill="#7D9590" fontSize="10" fontFamily="Plus Jakarta Sans" letterSpacing="1.2">
            PUGET
          </text>
          <text x="64" y="198" fill="#7D9590" fontSize="10" fontFamily="Plus Jakarta Sans" letterSpacing="1.2">
            SOUND
          </text>
          <text x="195" y="268" fill="#7D9590" fontSize="8.5" fontFamily="Plus Jakarta Sans" letterSpacing="0.8">
            ELLIOTT BAY
          </text>
          <text x="462" y="210" fill="#7D9590" fontSize="10" fontFamily="Plus Jakarta Sans" letterSpacing="1.1">
            LAKE
          </text>
          <text x="448" y="223" fill="#7D9590" fontSize="10" fontFamily="Plus Jakarta Sans" letterSpacing="1.1">
            WASHINGTON
          </text>

          {/* Subtle arterial spine (I-5 guide) */}
          <path
            d="M 326,0 L 322,120 L 315,180 L 306,245 L 298,325 L 305,400"
            fill="none"
            stroke="#E5E9E6"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Neighborhood nodes */}
          {matched.map((hood) => {
            const coord = NEIGHBORHOOD_COORDS[hood.neighborhood];
            const isSelected = activeNeighborhood === hood.neighborhood;
            const isDimmed = Boolean(activeNeighborhood) && !isSelected;
            const r = getRadius(hood);
            const fill = getColor(hood);

            return (
              <g
                key={hood.neighborhood}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: isDimmed ? 0.35 : 1 }}
                onClick={() =>
                  onSelectNeighborhood(isSelected ? '' : hood.neighborhood)
                }
                onMouseEnter={() => setHovered(hood)}
                onMouseLeave={() => setHovered(null)}
              >
                {isSelected && (
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={r + 5}
                    fill="none"
                    stroke="#14231F"
                    strokeWidth="1.75"
                  />
                )}
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={r}
                  fill={fill}
                  fillOpacity="0.92"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={coord.x + (coord.dx ?? 0)}
                  y={coord.y + (coord.dy ?? 0)}
                  textAnchor={coord.align ?? 'start'}
                  fill="#14231F"
                  fontSize={isSelected ? '11' : '10'}
                  fontWeight={isSelected ? '700' : '600'}
                  fontFamily="Plus Jakarta Sans"
                >
                  {hood.neighborhood}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quiet live hover readout */}
        {hovered && (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-white/95 border border-[#E2E6E3] rounded-lg shadow-sm px-3 py-2 text-xs">
            <p className="font-semibold text-[#14231F]">{hovered.neighborhood}</p>
            <p className="font-mono text-[#475550] mt-0.5 tabular-nums">
              {formatMetricSummary(hovered)}
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
        {metric === 'sentiment' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
              Positive (&gt; +{thresholds.positive.toFixed(2)})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
              Neutral
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#BE123C]" />
              Negative (&lt; {thresholds.negative.toFixed(2)})
            </span>
          </div>
        )}
        {metric === 'rating' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
              4.5★+
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
              3.8–4.4★
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#BE123C]" />
              Below 3.8★
            </span>
          </div>
        )}
        {metric === 'price' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8EBAB0]" />
              Lower (${minPrice}+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4E8F7C]" />
              Mid-tier
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1E5B4C]" />
              Premium (up to ${maxPrice})
            </span>
          </div>
        )}
        {metric === 'volume' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6B9A8E]" />
              Light
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1E5B4C]" />
              Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#14231F]" />
              High (up to {maxReviews})
            </span>
          </div>
        )}
        <span className="font-mono">{matched.length} neighborhoods</span>
      </div>
    </section>
  );
};

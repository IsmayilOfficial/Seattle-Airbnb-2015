import React, { useRef } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { DollarSign, Download, Sparkles } from 'lucide-react';
import { PricingElasticitySummary } from '../types';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';

interface PricingElasticityPanelProps {
  summary: PricingElasticitySummary;
  onSelectPriceBand?: (minPrice: number, maxPrice: number) => void;
}

export const PricingElasticityPanel: React.FC<PricingElasticityPanelProps> = ({
  summary,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  if (summary.bands.length === 0) return null;

  const slopeText =
    summary.elasticitySlope === null
      ? '—'
      : `${summary.elasticitySlope >= 0 ? '+' : ''}${summary.elasticitySlope.toFixed(3)} / $100`;

  const rText =
    summary.pearsonR === null
      ? '—'
      : `${summary.pearsonR >= 0 ? '+' : ''}${summary.pearsonR.toFixed(2)}`;

  const elasticityInterpretation =
    summary.elasticitySlope === null
      ? 'Add more priced listings to measure rate sensitivity.'
      : summary.elasticitySlope >= 0.08
      ? 'Higher nightly rates correlate with stronger sentiment—premium positioning is paying off.'
      : summary.elasticitySlope <= -0.08
      ? 'Guests get tougher as rates climb—tighten amenities or pricing on upper tiers.'
      : 'Sentiment stays relatively flat across price tiers—value execution is consistent.';

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <DollarSign className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Nightly rate sweet-spot &amp; pricing elasticity
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5 max-w-[68ch]">
              {elasticityInterpretation}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 no-print">
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'pricing-elasticity')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] text-[11px] font-medium text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F] cursor-pointer"
            title="Export PNG snapshot"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'pricing-elasticity')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] text-[11px] font-medium text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F] cursor-pointer"
            title="Export SVG snapshot"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      {/* KPI summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-[#CFE0D9] bg-[#EBF3F0] p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
            <Sparkles className="w-3.5 h-3.5" />
            Recommended sweet spot
          </div>
          <p className="font-display text-xl font-semibold text-[#14231F] mt-1">
            {summary.sweetSpot ? summary.sweetSpot.label : '—'}
          </p>
          {summary.sweetSpot && (
            <p className="text-[11px] text-[#475550] mt-0.5 font-mono">
              {summary.sweetSpot.positivePct}% pos · avg{' '}
              {summary.sweetSpot.avgCompound >= 0 ? '+' : ''}
              {summary.sweetSpot.avgCompound.toFixed(3)} · {summary.sweetSpot.listingCount} listings
            </p>
          )}
        </div>

        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
            Elasticity slope
          </p>
          <p className="font-mono text-xl font-semibold text-[#14231F] mt-1 tabular-nums">
            {slopeText}
          </p>
          <p className="text-[11px] text-[#64726D] mt-0.5">
            Sentiment shift per +$100/night
          </p>
        </div>

        <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBFA] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
            Rate–sentiment correlation
          </p>
          <p className="font-mono text-xl font-semibold text-[#14231F] mt-1 tabular-nums">
            r = {rText}
          </p>
          <p className="text-[11px] text-[#64726D] mt-0.5">
            Across {summary.pricedListingCount} priced listings
          </p>
        </div>
      </div>

      {/* Chart */}
      <div ref={chartRef} className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={summary.bands} margin={{ top: 12, right: 20, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E6E3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#475550' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              domain={[-0.2, 1]}
              tick={{ fontSize: 11, fill: '#64726D' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => Number(v).toFixed(1)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              tick={{ fontSize: 11, fill: '#64726D' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as PricingElasticitySummary['bands'][number];
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-lg p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#14231F]">
                      {d.label} {d.isSweetSpot ? '· Sweet spot' : ''}
                    </p>
                    <p className="font-mono text-[#475550]">
                      Mean sentiment: {d.avgCompound >= 0 ? '+' : ''}
                      {d.avgCompound.toFixed(3)}
                    </p>
                    <p className="font-mono text-[#15803D]">Positive share: {d.positivePct}%</p>
                    <p className="font-mono text-[#64726D]">
                      Value index: {d.valueScore} · {d.listingCount} listings ({d.reviewCount} rev)
                    </p>
                  </div>
                );
              }}
            />
            <Bar yAxisId="left" dataKey="avgCompound" radius={[6, 6, 0, 0]} maxBarSize={48}>
              {summary.bands.map((entry) => (
                <Cell
                  key={entry.id}
                  fill={entry.isSweetSpot ? '#1E5B4C' : '#95B7AC'}
                />
              ))}
            </Bar>
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="positivePct"
              stroke="#B45309"
              strokeWidth={2}
              dot={{ r: 4, fill: '#B45309', strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#64726D]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#1E5B4C]" />
          Sweet-spot band (mean sentiment)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#95B7AC]" />
          Other rate bands
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#B45309]" />
          Positive review share (%)
        </span>
      </div>
    </section>
  );
};

import React, { useMemo, useRef } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { Download } from 'lucide-react';
import { MomentumPoint, SentimentThresholds } from '../types';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';

interface MomentumMatrixProps {
  points: MomentumPoint[];
  thresholds: SentimentThresholds;
  onSelectListing: (listingId: string) => void;
}

const QUADRANT_META: Record<
  MomentumPoint['quadrant'],
  { label: string; color: string; pillClass: string }
> = {
  star: {
    label: 'Stars',
    color: '#15803D',
    pillClass: 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]',
  },
  rising: {
    label: 'Rising',
    color: '#1E5B4C',
    pillClass: 'bg-[#EBF3F0] border-[#CFE0D9] text-[#1E5B4C]',
  },
  watch: {
    label: 'Watch',
    color: '#B45309',
    pillClass: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
  },
  at_risk: {
    label: 'At risk',
    color: '#BE123C',
    pillClass: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
  },
};

export const MomentumMatrix: React.FC<MomentumMatrixProps> = ({
  points,
  thresholds,
  onSelectListing,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  const counts = useMemo(() => {
    const res = { star: 0, rising: 0, watch: 0, at_risk: 0 };
    for (const p of points) res[p.quadrant] += 1;
    return res;
  }, [points]);

  if (points.length === 0) return null;

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            2×2 listing momentum &amp; risk matrix
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Plots current mean sentiment (vertical) against trajectory delta (second half minus first half). Click any bubble to inspect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'momentum_risk_matrix')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'momentum_risk_matrix')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      {/* Quadrant summary pills */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(['star', 'rising', 'watch', 'at_risk'] as MomentumPoint['quadrant'][]).map((q) => (
          <span
            key={q}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-medium ${QUADRANT_META[q].pillClass}`}
          >
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: QUADRANT_META[q].color }}
            />
            {QUADRANT_META[q].label}
            <span className="font-mono font-semibold tabular-nums">{counts[q]}</span>
          </span>
        ))}
      </div>

      <div ref={chartRef} className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 16, right: 20, left: -8, bottom: 18 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" />
            <XAxis
              type="number"
              dataKey="momentum"
              name="Momentum"
              domain={['auto', 'auto']}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickFormatter={(v) => (v > 0 ? `+${Number(v).toFixed(2)}` : Number(v).toFixed(2))}
              label={{
                value: 'Momentum delta (later − earlier)',
                position: 'insideBottom',
                offset: -10,
                fill: '#64726D',
                fontSize: 11,
              }}
            />
            <YAxis
              type="number"
              dataKey="avgCompound"
              name="Mean sentiment"
              domain={[-0.4, 1]}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickFormatter={(v) => (v > 0 ? `+${Number(v).toFixed(1)}` : Number(v).toFixed(1))}
            />
            <ZAxis type="number" dataKey="reviewCount" range={[70, 320]} />
            <ReferenceLine x={0} stroke="#94ACA3" strokeDasharray="4 4" />
            <ReferenceLine y={thresholds.positive} stroke="#94ACA3" strokeDasharray="4 4" />
            <Tooltip
              cursor={{ strokeDasharray: '3 3', stroke: '#94ACA3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as MomentumPoint;
                const q = QUADRANT_META[pt.quadrant];
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{pt.title}</p>
                    <p className="text-[#64726D]">
                      {pt.neighborhood} · {pt.reviewCount} reviews
                    </p>
                    <p className="font-mono text-[#14231F]">
                      Sentiment: {pt.avgCompound > 0 ? `+${pt.avgCompound.toFixed(3)}` : pt.avgCompound.toFixed(3)}
                    </p>
                    <p className="font-mono" style={{ color: q.color }}>
                      Momentum: {pt.momentum > 0 ? `+${pt.momentum.toFixed(3)}` : pt.momentum.toFixed(3)} ({q.label})
                    </p>
                  </div>
                );
              }}
            />
            <Scatter
              data={points}
              cursor="pointer"
              onClick={(entry) => {
                const id = (entry as { listingId?: string })?.listingId;
                if (id) onSelectListing(id);
              }}
            >
              {points.map((pt) => (
                <Cell
                  key={pt.listingId}
                  fill={QUADRANT_META[pt.quadrant].color}
                  fillOpacity={0.82}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

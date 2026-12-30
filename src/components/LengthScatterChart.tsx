import React, { useRef } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { Download } from 'lucide-react';
import { LengthCorrelationResult, LengthScatterPoint } from '../types';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';

interface LengthScatterChartProps {
  data: LengthCorrelationResult;
  onSelectListing: (listingId: string) => void;
}

export const LengthScatterChart: React.FC<LengthScatterChartProps> = ({
  data,
  onSelectListing,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  if (data.points.length < 3) return null;

  const colorFor = (s: LengthScatterPoint['sentiment']) =>
    s === 'positive' ? '#15803D' : s === 'negative' ? '#BE123C' : '#D97706';

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Review length vs. sentiment
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Are longer reviews more detailed praise or frustration? Click any dot to filter that listing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'review_length_vs_sentiment')}
            title="Download chart as PNG"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'review_length_vs_sentiment')}
            title="Download chart as SVG"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4 py-2.5 px-3 rounded-lg bg-[#FAFBF9] border border-[#E2E6E3] text-xs font-mono tabular-nums">
        <div>
          <span className="font-sans text-[10px] text-[#64726D] block">Pearson r</span>
          <strong className="text-[#14231F]">
            {data.pearsonR !== null ? data.pearsonR.toFixed(3) : '—'}
          </strong>
        </div>
        <div>
          <span className="font-sans text-[10px] text-[#64726D] block">Avg positive</span>
          <strong className="text-[#15803D]">
            {data.avgWordsPositive !== null ? `${data.avgWordsPositive} words` : '—'}
          </strong>
        </div>
        <div>
          <span className="font-sans text-[10px] text-[#64726D] block">Avg negative</span>
          <strong className="text-[#BE123C]">
            {data.avgWordsNegative !== null ? `${data.avgWordsNegative} words` : '—'}
          </strong>
        </div>
      </div>

      <div ref={chartRef} className="h-[240px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 14, left: -16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" />
            <XAxis
              type="number"
              dataKey="wordCount"
              name="Words"
              unit="w"
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              type="number"
              dataKey="compound"
              name="Sentiment"
              domain={[-1, 1]}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine y={0} stroke="#CBD3CE" strokeDasharray="3 3" />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as LengthScatterPoint;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs max-w-[260px] space-y-1">
                    <p className="font-mono font-semibold text-[#14231F]">
                      {pt.wordCount} words · {pt.compound > 0 ? `+${pt.compound.toFixed(3)}` : pt.compound.toFixed(3)}
                    </p>
                    <p className="text-[#475550] leading-snug">“{pt.excerpt}”</p>
                  </div>
                );
              }}
            />
            <Scatter
              data={data.points}
              cursor="pointer"
              onClick={(entry) => {
                const lid = (entry as unknown as LengthScatterPoint)?.listingId;
                if (lid) onSelectListing(lid);
              }}
            >
              {data.points.map((pt) => (
                <Cell key={pt.id} fill={colorFor(pt.sentiment)} fillOpacity={0.78} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

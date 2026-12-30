import React, { useMemo, useRef, useState } from 'react';
import { Download, AlertTriangle, TrendingUp, ArrowRightLeft } from 'lucide-react';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';
import { detectTrendAnomalies } from '../services/insightsEngine';
import { computeTrendForecast, detectChangePoint } from '../services/forecastEngine';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { MonthlyTrendPoint, PaletteMode, SentimentThresholds, TrendAnomaly } from '../types';
import { getSentimentPalette } from '../services/palette';

interface TrendChartProps {
  points: MonthlyTrendPoint[];
  thresholds: SentimentThresholds;
  activeMonth: string;
  onSelectMonth: (month: string) => void;
  paletteMode?: PaletteMode;
}

interface TrendChartDatum {
  month: string;
  label: string;
  count: number;
  avgCompound: number | null;
  avgRating: number | null;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  maCompound?: number;
  forecast?: number;
  forecastRange?: [number, number];
  isForecast?: boolean;
  anomaly?: TrendAnomaly;
}

export const TrendChart: React.FC<TrendChartProps> = ({
  points,
  thresholds,
  activeMonth,
  onSelectMonth,
  paletteMode = 'default',
}) => {
  const palette = getSentimentPalette(paletteMode);
  const [showMA, setShowMA] = useState(false);
  const [showAnomalies, setShowAnomalies] = useState(true);
  const [showForecast, setShowForecast] = useState(true);
  const chartRef = useRef<HTMLDivElement>(null);

  const anomalies = useMemo(() => detectTrendAnomalies(points), [points]);
  const changePoint = useMemo(() => detectChangePoint(points), [points]);
  const forecastPoints = useMemo(() => computeTrendForecast(points, 3), [points]);

  const anomalyMap = useMemo(() => {
    const map = new Map<string, TrendAnomaly>();
    for (const a of anomalies) map.set(a.month, a);
    return map;
  }, [anomalies]);

  const chartData = useMemo<TrendChartDatum[]>(() => {
    const historical: TrendChartDatum[] = points.map((pt, idx) => {
      const start = Math.max(0, idx - 2);
      const windowSlice = points.slice(start, idx + 1);
      const avg =
        windowSlice.reduce((sum, item) => sum + item.avgCompound, 0) /
        windowSlice.length;
      const isLast = idx === points.length - 1;
      return {
        ...pt,
        maCompound: Number(avg.toFixed(3)),
        anomaly: anomalyMap.get(pt.month),
        forecast: showForecast && isLast ? pt.avgCompound : undefined,
        forecastRange:
          showForecast && isLast ? [pt.avgCompound, pt.avgCompound] : undefined,
      };
    });

    if (showForecast && forecastPoints.length > 0) {
      for (const fp of forecastPoints) {
        historical.push({
          month: fp.month,
          label: fp.label,
          count: 0,
          avgCompound: null,
          avgRating: null,
          positivePct: 0,
          neutralPct: 0,
          negativePct: 0,
          forecast: fp.forecast,
          forecastRange: [fp.lower, fp.upper],
          isForecast: true,
        });
      }
    }
    return historical;
  }, [points, anomalyMap, showForecast, forecastPoints]);

  if (points.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Monthly trends
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Monthly sentiment and review volume trends appear when reviews include dates across at least two months.
        </p>
      </section>
    );
  }

  const peakMonth = [...points].sort((a, b) => b.count - a.count)[0];
  const bestMonth = [...points].sort((a, b) => b.avgCompound - a.avgCompound)[0];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Monthly sentiment &amp; review volume
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Track seasonal review volume against mean VADER sentiment. Click any month bar or anomaly marker to filter reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#64726D]">
          <span>
            Peak: <strong className="text-[#14231F] font-mono">{peakMonth.label}</strong> ({peakMonth.count})
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Highest: <strong className="text-[#15803D] font-mono">{bestMonth.label}</strong>{' '}
            ({bestMonth.avgCompound > 0 ? `+${bestMonth.avgCompound}` : bestMonth.avgCompound})
          </span>
          {anomalies.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAnomalies((v) => !v)}
              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showAnomalies
                  ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                  : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
              }`}
            >
              Anomalies ({anomalies.length})
            </button>
          )}
          {points.length >= 3 && (
            <>
              <button
                type="button"
                onClick={() => setShowForecast((v) => !v)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showForecast
                    ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                    : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
                }`}
              >
                Forecast +3mo
              </button>
              <button
                type="button"
                onClick={() => setShowMA((v) => !v)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showMA
                    ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                    : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
                }`}
              >
                3-mo MA
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'monthly_sentiment_trends')}
            title="Download chart as PNG"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'monthly_sentiment_trends')}
            title="Download chart as SVG"
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
          {activeMonth && (
            <button
              type="button"
              onClick={() => onSelectMonth('')}
              className="font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              Clear month
            </button>
          )}
        </div>
      </div>

      {((showAnomalies && anomalies.length > 0) || changePoint) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {changePoint && (
            <button
              type="button"
              onClick={() => onSelectMonth(activeMonth === changePoint.month ? '' : changePoint.month)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                changePoint.delta >= 0
                  ? 'bg-[#EBF3F0] text-[#1E5B4C] border-[#CFE0D9]'
                  : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
              }`}
              title="Sharpest regime shift month across tracked history"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>Shift at <strong className="font-mono">{changePoint.label}</strong>:</span>
              <span className="font-mono">
                {changePoint.beforeMean > 0 ? `+${changePoint.beforeMean.toFixed(2)}` : changePoint.beforeMean.toFixed(2)}
                {' → '}
                {changePoint.afterMean > 0 ? `+${changePoint.afterMean.toFixed(2)}` : changePoint.afterMean.toFixed(2)}
                {' '}
                ({changePoint.delta > 0 ? `+${changePoint.delta.toFixed(2)}` : changePoint.delta.toFixed(2)})
              </span>
            </button>
          )}
          {showAnomalies &&
            anomalies.map((a) => {
              const isDrop = a.kind === 'drop';
              const isSelected = activeMonth === a.month;
              return (
                <button
                  key={a.month}
                  type="button"
                  onClick={() => onSelectMonth(isSelected ? '' : a.month)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                    isDrop
                      ? isSelected
                        ? 'bg-[#BE123C] text-white border-[#BE123C]'
                        : 'bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] hover:border-[#BE123C]'
                      : isSelected
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] hover:border-[#15803D]'
                  }`}
                >
                  {isDrop ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <TrendingUp className="w-3 h-3" />
                  )}
                  <span className="font-mono">{a.label}</span>
                  <span>{isDrop ? 'drop' : 'spike'}</span>
                  <span className="font-mono opacity-80">({a.zScore > 0 ? `+${a.zScore}` : a.zScore}σ)</span>
                </button>
              );
            })}
        </div>
      )}

      <div ref={chartRef} className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              allowDecimals={false}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[-0.6, 1]}
              tick={{ fill: '#1E5B4C', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v > 0 ? `+${Number(v).toFixed(1)}` : Number(v).toFixed(1))}
            />
            <ReferenceLine yAxisId="right" y={0} stroke="#CBD3CE" strokeDasharray="3 3" />
            <ReferenceLine
              yAxisId="right"
              y={thresholds.positive}
              stroke={palette.positive}
              strokeDasharray="4 4"
              strokeOpacity={0.45}
            />
            {changePoint && (
              <ReferenceLine
                yAxisId="left"
                x={changePoint.label}
                stroke={palette.forecast}
                strokeDasharray="4 3"
                strokeWidth={1.5}
              />
            )}
            <Tooltip
              cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as TrendChartDatum;
                if (pt.isForecast) {
                  return (
                    <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                      <p className="font-semibold text-[#2B5964]">{pt.label.replace('*', '')} (forecast)</p>
                      <p className="font-mono text-[#1E5B4C]">
                        Projected: {pt.forecast !== undefined ? (pt.forecast > 0 ? `+${pt.forecast.toFixed(3)}` : pt.forecast.toFixed(3)) : '—'}
                      </p>
                      {pt.forecastRange && (
                        <p className="font-mono text-[#64726D]">
                          Range: {pt.forecastRange[0].toFixed(2)} to {pt.forecastRange[1].toFixed(2)}
                        </p>
                      )}
                    </div>
                  );
                }
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{pt.label}</p>
                    <p className="font-mono text-[#475550]">Volume: {pt.count} reviews</p>
                    <p className="font-mono text-[#1E5B4C]">
                      Avg sentiment: {pt.avgCompound !== null ? (pt.avgCompound > 0 ? `+${pt.avgCompound.toFixed(3)}` : pt.avgCompound.toFixed(3)) : '—'}
                    </p>
                    {pt.anomaly && (
                      <p
                        className={`font-mono font-semibold ${
                          pt.anomaly.kind === 'drop' ? 'text-[#BE123C]' : 'text-[#15803D]'
                        }`}
                      >
                        Anomaly {pt.anomaly.kind}: {pt.anomaly.zScore > 0 ? `+${pt.anomaly.zScore}` : pt.anomaly.zScore}σ vs baseline ({pt.anomaly.baselineMean > 0 ? `+${pt.anomaly.baselineMean.toFixed(2)}` : pt.anomaly.baselineMean.toFixed(2)})
                      </p>
                    )}
                    {showMA && pt.maCompound !== undefined && (
                      <p className="font-mono text-[#B45309]">
                        3-mo MA: {pt.maCompound > 0 ? `+${pt.maCompound.toFixed(3)}` : pt.maCompound.toFixed(3)}
                      </p>
                    )}
                    {pt.avgRating !== null && (
                      <p className="font-mono text-[#475550]">Avg rating: {pt.avgRating.toFixed(2)} / 5</p>
                    )}
                    <p className="font-mono text-[#64726D]">
                      {pt.positivePct}% pos · {pt.negativePct}% neg
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              yAxisId="left"
              dataKey="count"
              radius={[4, 4, 0, 0]}
              barSize={24}
              cursor="pointer"
              onClick={(entry) => {
                const m = (entry as { month?: string })?.month;
                if (!m) return;
                onSelectMonth(activeMonth === m ? '' : m);
              }}
            >
              {chartData.map((pt) => {
                const isSelected = activeMonth === pt.month;
                const isDimmed = Boolean(activeMonth) && !isSelected;
                return (
                  <Cell
                    key={pt.month}
                    fill={isSelected ? palette.accent : palette.accentMuted}
                    fillOpacity={isDimmed ? 0.3 : 0.9}
                  />
                );
              })}
            </Bar>
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="avgCompound"
              stroke={palette.accent}
              strokeWidth={2.25}
              dot={(props: { cx?: number; cy?: number; payload?: TrendChartDatum }) => {
                const { cx, cy, payload } = props;
                if (typeof cx !== 'number' || typeof cy !== 'number' || !payload) {
                  return <circle key="empty" cx={0} cy={0} r={0} />;
                }
                if (showAnomalies && payload.anomaly) {
                  const color = payload.anomaly.kind === 'drop' ? palette.negative : palette.positive;
                  return (
                    <g key={payload.month}>
                      <circle cx={cx} cy={cy} r={8} fill={color} fillOpacity={0.18} />
                      <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="#FFFFFF" strokeWidth={2} />
                    </g>
                  );
                }
                return (
                  <circle
                    key={payload.month}
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill="#FFFFFF"
                    stroke={palette.accent}
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{ r: 5.5, fill: palette.accent, stroke: '#FFFFFF', strokeWidth: 2 }}
            />
            {showForecast && forecastPoints.length > 0 && (
              <>
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="forecastRange"
                  stroke="none"
                  fill={palette.forecast}
                  fillOpacity={0.14}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="forecast"
                  stroke={palette.forecast}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: palette.forecast, stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  isAnimationActive={false}
                />
              </>
            )}
            {showMA && (
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="maCompound"
                stroke={palette.neutral}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, fill: palette.neutral, stroke: '#FFFFFF', strokeWidth: 1.5 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 pt-3 border-t border-[#E2E6E3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64726D]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: palette.accentMuted }} />
            Review volume (left axis)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="w-3 h-0.5" style={{ backgroundColor: palette.accent }} />
            Mean sentiment (right axis)
          </span>
          {showForecast && forecastPoints.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-3 border-t-2 border-dashed" style={{ borderColor: palette.forecast }} />
              3-mo forecast &amp; band (*)
            </span>
          )}
          {showAnomalies && anomalies.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: palette.negative }} />
              Unusual drop / <span aria-hidden="true" className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: palette.positive }} /> spike
            </span>
          )}
          {showMA && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="w-3 border-t-2 border-dashed" style={{ borderColor: palette.neutral }} />
              3-month moving avg
            </span>
          )}
        </div>
        <span className="font-mono">{points.length} months tracked</span>
      </div>
    </section>
  );
};

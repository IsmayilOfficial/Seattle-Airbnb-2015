import React, { useRef } from 'react';
import { Download } from 'lucide-react';
import { exportChartAsPng, exportChartAsSvg } from '../services/chartExport';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import { DriverLiftItem } from '../types';

interface DriverLiftChartProps {
  drivers: DriverLiftItem[];
  onSelectDriver: (driver: DriverLiftItem) => void;
}

export const DriverLiftChart: React.FC<DriverLiftChartProps> = ({
  drivers,
  onSelectDriver,
}) => {
  const chartRef = useRef<HTMLDivElement>(null);
  if (drivers.length === 0) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1 justify-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Sentiment driver lift
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Not enough repeated topics or terms in this selection to calculate reliable lift deltas.
        </p>
      </section>
    );
  }

  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.lift)), 0.25);
  const bound = Number((Math.ceil(maxAbs * 10) / 10).toFixed(1));

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Sentiment driver lift
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Compound score shift when a topic or word appears vs. when absent. Click any bar to filter reviews.
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => exportChartAsPng(chartRef.current, 'sentiment_driver_lift')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => exportChartAsSvg(chartRef.current, 'sentiment_driver_lift')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] text-[11px] font-medium text-[#475550] cursor-pointer"
          >
            <Download className="w-3 h-3" />
            SVG
          </button>
        </div>
      </div>

      <div ref={chartRef} className="h-[290px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={drivers}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" horizontal={false} />
            <XAxis
              type="number"
              domain={[-bound, bound]}
              tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#E2E6E3' }}
              tickLine={false}
              tickFormatter={(v) => (v > 0 ? `+${Number(v).toFixed(1)}` : Number(v).toFixed(1))}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={118}
              tick={{ fill: '#14231F', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke="#64726D" strokeWidth={1.25} />
            <Tooltip
              cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as DriverLiftItem;
                return (
                  <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                    <p className="font-semibold text-[#14231F]">{d.label}</p>
                    <p className={`font-mono font-semibold ${d.lift >= 0 ? 'text-[#15803D]' : 'text-[#BE123C]'}`}>
                      Lift: {d.lift > 0 ? `+${d.lift.toFixed(3)}` : d.lift.toFixed(3)}
                    </p>
                    <p className="font-mono text-[#475550]">
                      With ({d.countWith}): {d.avgWith > 0 ? `+${d.avgWith.toFixed(3)}` : d.avgWith.toFixed(3)}
                    </p>
                    <p className="font-mono text-[#64726D]">
                      Without ({d.countWithout}): {d.avgWithout > 0 ? `+${d.avgWithout.toFixed(3)}` : d.avgWithout.toFixed(3)}
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="lift"
              radius={[3, 3, 3, 3]}
              barSize={16}
              cursor="pointer"
              onClick={(entry) => {
                const payload = entry as unknown as DriverLiftItem;
                if (payload?.id) onSelectDriver(payload);
              }}
            >
              {drivers.map((d) => (
                <Cell
                  key={`${d.kind}-${d.id}`}
                  fill={d.lift >= 0 ? '#15803D' : '#BE123C'}
                  fillOpacity={0.88}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

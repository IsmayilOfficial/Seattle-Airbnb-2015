import React from 'react';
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
import { HostMetric, RoomTypeMetric, SentimentThresholds } from '../types';

interface BreakdownChartsProps {
  roomTypes: RoomTypeMetric[];
  hosts: HostMetric[];
  thresholds: SentimentThresholds;
  onSelectListing: (listingId: string) => void;
}

export const BreakdownCharts: React.FC<BreakdownChartsProps> = ({
  roomTypes,
  hosts,
  thresholds,
  onSelectListing,
}) => {
  if (roomTypes.length === 0 && hosts.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Room Type Performance */}
      {roomTypes.length > 0 && (
        <section className="lg:col-span-6 bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Sentiment by room type
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Compare average guest sentiment, nightly rate, and rating across property types.
            </p>
          </div>

          <div className="h-[220px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={roomTypes}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECE9" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 1]}
                  tick={{ fill: '#64726D', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E2E6E3' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="roomType"
                  width={126}
                  tick={{ fill: '#14231F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine x={thresholds.positive} stroke="#15803D" strokeDasharray="4 4" strokeOpacity={0.5} />
                <Tooltip
                  cursor={{ fill: 'rgba(30, 91, 76, 0.05)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as RoomTypeMetric;
                    return (
                      <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                        <p className="font-semibold text-[#14231F]">{row.roomType}</p>
                        <p className="font-mono text-[#1E5B4C]">
                          Sentiment: {row.avgCompound > 0 ? `+${row.avgCompound.toFixed(3)}` : row.avgCompound.toFixed(3)}
                        </p>
                        <p className="font-mono text-[#475550]">
                          {row.positivePct}% pos · {row.reviewCount} reviews
                          {row.avgPrice ? ` · $${row.avgPrice}/nt` : ''}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="avgCompound" radius={[0, 4, 4, 0]} barSize={20}>
                  {roomTypes.map((rt) => (
                    <Cell
                      key={rt.roomType}
                      fill={
                        rt.avgCompound > thresholds.positive
                          ? '#1E5B4C'
                          : rt.avgCompound < thresholds.negative
                          ? '#BE123C'
                          : '#2B5964'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Host Performance Leaderboard */}
      {hosts.length > 0 && (
        <section className="lg:col-span-6 bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col">
          <div className="mb-3">
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Host performance
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Top hosts ranked by mean VADER sentiment. Click a host to filter their listing reviews.
            </p>
          </div>

          <div className="overflow-y-auto max-h-[235px] divide-y divide-[#ECEFED] border-t border-[#E2E6E3]">
            {hosts.map((host, idx) => {
              const scoreStr =
                host.avgCompound > 0
                  ? `+${host.avgCompound.toFixed(3)}`
                  : host.avgCompound.toFixed(3);
              const scoreColor =
                host.avgCompound > thresholds.positive
                  ? 'text-[#15803D]'
                  : host.avgCompound < thresholds.negative
                  ? 'text-[#BE123C]'
                  : 'text-[#14231F]';

              return (
                <button
                  key={host.hostName}
                  type="button"
                  onClick={() => onSelectListing(host.listingIds[0])}
                  className="w-full py-2.5 px-1 flex items-center justify-between gap-3 text-left hover:bg-[#F6F7F5] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#14231F] truncate">
                      <span className="font-mono text-xs text-[#64726D] mr-2 tabular-nums">
                        {idx + 1}
                      </span>
                      {host.hostName}
                    </p>
                    <p className="text-[11px] font-mono text-[#64726D] mt-0.5 tabular-nums">
                      {host.reviewCount} reviews · {host.positivePct}% pos
                      {host.avgRating !== null ? ` · ${host.avgRating.toFixed(2)}★` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-16 h-1.5 bg-[#ECEFED] rounded-full overflow-hidden hidden sm:flex">
                      <div style={{ width: `${host.positivePct}%` }} className="bg-[#15803D]" />
                      <div style={{ width: `${host.negativePct}%` }} className="bg-[#BE123C]" />
                    </div>
                    <span className={`font-mono text-xs font-semibold tabular-nums ${scoreColor}`}>
                      {scoreStr}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

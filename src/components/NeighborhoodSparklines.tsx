import React from 'react';
import { NeighborhoodSparklineItem } from '../types';

interface NeighborhoodSparklinesProps {
  items: NeighborhoodSparklineItem[];
  activeNeighborhood: string;
  onSelectNeighborhood: (neighborhood: string) => void;
}

export const NeighborhoodSparklines: React.FC<NeighborhoodSparklinesProps> = ({
  items,
  activeNeighborhood,
  onSelectNeighborhood,
}) => {
  if (items.length === 0) return null;

  const width = 160;
  const height = 42;
  const padY = 5;

  const buildPath = (points: NeighborhoodSparklineItem['points']) => {
    if (points.length === 0) return '';
    return points
      .map((pt, idx) => {
        const x =
          points.length === 1
            ? width / 2
            : (idx / (points.length - 1)) * (width - 8) + 4;
        // Map compound [-0.6, 1.0] cleanly inside SVG height
        const norm = Math.max(0, Math.min(1, (pt.avgCompound + 0.6) / 1.6));
        const y = height - padY - norm * (height - padY * 2);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const zeroY = height - padY - ((0 + 0.6) / 1.6) * (height - padY * 2);

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Neighborhood sentiment trajectories
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Compare monthly VADER sentiment arcs across neighborhoods. Click any card to cross-filter the dashboard.
          </p>
        </div>
        {activeNeighborhood && (
          <button
            type="button"
            onClick={() => onSelectNeighborhood('')}
            className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
          >
            Clear neighborhood
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => {
          const isSelected = activeNeighborhood === item.neighborhood;
          const stroke =
            item.delta > 0.05
              ? '#15803D'
              : item.delta < -0.05
              ? '#BE123C'
              : '#1E5B4C';
          const lastPt = item.points[item.points.length - 1];
          const lastX = width - 4;
          const lastNorm = Math.max(0, Math.min(1, (lastPt.avgCompound + 0.6) / 1.6));
          const lastY = height - padY - lastNorm * (height - padY * 2);

          return (
            <button
              key={item.neighborhood}
              type="button"
              onClick={() =>
                onSelectNeighborhood(isSelected ? '' : item.neighborhood)
              }
              className={`text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#EBF3F0] border-[#1E5B4C]'
                  : 'bg-[#FAFBF9] border-[#E2E6E3] hover:border-[#1E5B4C]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-[#14231F] truncate">
                  {item.neighborhood}
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 ${
                    item.delta > 0.05
                      ? 'text-[#15803D]'
                      : item.delta < -0.05
                      ? 'text-[#BE123C]'
                      : 'text-[#64726D]'
                  }`}
                >
                  {item.delta > 0 ? `+${item.delta.toFixed(2)}` : item.delta.toFixed(2)}
                </span>
              </div>

              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-10 overflow-visible"
                aria-hidden="true"
              >
                <line
                  x1={4}
                  y1={zeroY}
                  x2={width - 4}
                  y2={zeroY}
                  stroke="#D6DDD8"
                  strokeDasharray="2 3"
                  strokeWidth={1}
                />
                <path
                  d={buildPath(item.points)}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx={lastX} cy={lastY} r={2.8} fill={stroke} />
              </svg>

              <div className="flex items-center justify-between text-[11px] font-mono text-[#64726D] mt-1 tabular-nums">
                <span>
                  avg {item.avgCompound > 0 ? `+${item.avgCompound.toFixed(2)}` : item.avgCompound.toFixed(2)}
                </span>
                <span>
                  {item.points.length} mo · {item.reviewCount} rev
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

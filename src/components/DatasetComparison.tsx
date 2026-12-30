import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import {
  SentimentOverview,
  SentimentThresholds,
  TopicDefinition,
  TopicInsight,
} from '../types';

export interface DatasetOptionSummary {
  id: string;
  label: string;
  overview: SentimentOverview;
  topics: TopicInsight[];
  mismatchCount: number;
}

interface DatasetComparisonProps {
  datasets: DatasetOptionSummary[];
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
}

function fmtSigned(n: number, digits = 3): string {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

export const DatasetComparison: React.FC<DatasetComparisonProps> = ({
  datasets,
  topicDefinitions,
  thresholds,
}) => {
  const [leftId, setLeftId] = useState(datasets[0]?.id ?? '');
  const [rightId, setRightId] = useState(datasets[1]?.id ?? datasets[0]?.id ?? '');

  const left = useMemo(
    () => datasets.find((d) => d.id === leftId) ?? datasets[0],
    [datasets, leftId]
  );
  const right = useMemo(
    () => datasets.find((d) => d.id === rightId) ?? datasets[1] ?? datasets[0],
    [datasets, rightId]
  );

  if (!left || !right || datasets.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Dataset comparison
        </h2>
        <p className="text-sm text-[#64726D] mt-2">
          Import a custom CSV dataset or switch between bundled datasets to compare them side by side.
        </p>
      </section>
    );
  }

  const topicData = topicDefinitions.map((def) => {
    const l = left.topics.find((t) => t.key === def.key);
    const r = right.topics.find((t) => t.key === def.key);
    return {
      topic: def.label,
      leftScore: l && l.mentionCount > 0 ? l.avgCompound : 0,
      rightScore: r && r.mentionCount > 0 ? r.avgCompound : 0,
      leftCount: l?.mentionCount ?? 0,
      rightCount: r?.mentionCount ?? 0,
    };
  });

  const deltaRows = [
    {
      label: 'Total reviews',
      a: left.overview.total.toLocaleString(),
      b: right.overview.total.toLocaleString(),
      delta: fmtSigned(right.overview.total - left.overview.total, 0),
      good: null,
    },
    {
      label: 'Mean VADER sentiment',
      a: fmtSigned(left.overview.avgCompound, 3),
      b: fmtSigned(right.overview.avgCompound, 3),
      delta: fmtSigned(right.overview.avgCompound - left.overview.avgCompound, 3),
      good: right.overview.avgCompound - left.overview.avgCompound >= 0,
    },
    {
      label: 'Mean star rating',
      a: left.overview.avgRating !== null ? `${left.overview.avgRating.toFixed(2)}★` : '—',
      b: right.overview.avgRating !== null ? `${right.overview.avgRating.toFixed(2)}★` : '—',
      delta:
        left.overview.avgRating !== null && right.overview.avgRating !== null
          ? fmtSigned(right.overview.avgRating - left.overview.avgRating, 2)
          : '—',
      good:
        left.overview.avgRating !== null && right.overview.avgRating !== null
          ? right.overview.avgRating - left.overview.avgRating >= 0
          : null,
    },
    {
      label: 'Positive share',
      a: `${left.overview.positivePct}%`,
      b: `${right.overview.positivePct}%`,
      delta: `${fmtSigned(right.overview.positivePct - left.overview.positivePct, 0)} pp`,
      good: right.overview.positivePct - left.overview.positivePct >= 0,
    },
    {
      label: 'Negative share',
      a: `${left.overview.negativePct}%`,
      b: `${right.overview.negativePct}%`,
      delta: `${fmtSigned(right.overview.negativePct - left.overview.negativePct, 0)} pp`,
      good: right.overview.negativePct - left.overview.negativePct <= 0,
    },
    {
      label: 'Rating mismatches',
      a: String(left.mismatchCount),
      b: String(right.mismatchCount),
      delta: fmtSigned(right.mismatchCount - left.mismatchCount, 0),
      good: right.mismatchCount - left.mismatchCount <= 0,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Compare two datasets side by side
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Scored under your active cutoffs (+{thresholds.positive.toFixed(2)} / {thresholds.negative.toFixed(2)}) and custom lexicon rules.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs">
            <span className="font-medium text-[#475550] inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1E5B4C]" />
              Dataset A (baseline)
            </span>
            <select
              value={left.id}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F]"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} ({d.overview.total} reviews)
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="font-medium text-[#475550] inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#6D929C]" />
              Dataset B (comparison)
            </span>
            <select
              value={right.id}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F]"
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} ({d.overview.total} reviews)
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="border border-[#E2E6E3] rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-[#FAFBFA] border-b border-[#E2E6E3] text-[#64726D]">
              <tr>
                <th className="text-left font-medium px-4 py-2.5">Metric</th>
                <th className="text-right font-medium px-3 py-2.5">A · {left.label}</th>
                <th className="text-right font-medium px-3 py-2.5">B · {right.label}</th>
                <th className="text-right font-medium px-4 py-2.5">Delta (B − A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFED] font-mono tabular-nums">
              {deltaRows.map((row) => (
                <tr key={row.label}>
                  <td className="font-sans px-4 py-2.5 text-[#14231F] font-medium">{row.label}</td>
                  <td className="text-right px-3 py-2.5 text-[#475550]">{row.a}</td>
                  <td className="text-right px-3 py-2.5 text-[#14231F] font-semibold">{row.b}</td>
                  <td
                    className={`text-right px-4 py-2.5 font-semibold ${
                      row.good === null
                        ? 'text-[#64726D]'
                        : row.good
                        ? 'text-[#15803D]'
                        : 'text-[#BE123C]'
                    }`}
                  >
                    {row.delta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <h3 className="font-display text-lg font-semibold text-[#14231F] mb-1">
          Topic polarity contrast
        </h3>
        <p className="text-xs text-[#64726D] mb-4">
          Compare mean compound sentiment per topic between Dataset A and Dataset B.
        </p>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topicData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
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
                  const row = payload[0].payload as (typeof topicData)[number];
                  return (
                    <div className="bg-white border border-[#E2E6E3] rounded-lg shadow-md px-3 py-2 text-xs space-y-0.5">
                      <p className="font-semibold text-[#14231F]">{label}</p>
                      <p className="font-mono text-[#1E5B4C]">
                        A: {row.leftCount > 0 ? fmtSigned(row.leftScore) : 'No mentions'} ({row.leftCount})
                      </p>
                      <p className="font-mono text-[#6D929C]">
                        B: {row.rightCount > 0 ? fmtSigned(row.rightScore) : 'No mentions'} ({row.rightCount})
                      </p>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              <Bar dataKey="leftScore" name={left.label} fill="#1E5B4C" radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="rightScore" name={right.label} fill="#6D929C" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};

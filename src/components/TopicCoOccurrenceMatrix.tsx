import React from 'react';
import { TopicCoOccurrenceMatrix, TopicKey } from '../types';

interface TopicCoOccurrenceMatrixProps {
  matrix: TopicCoOccurrenceMatrix;
  activeTopic: TopicKey | '';
  activeTopicB: TopicKey | '';
  onSelectPair: (topicA: TopicKey, topicB: TopicKey) => void;
}

export const TopicCoOccurrenceMatrixView: React.FC<TopicCoOccurrenceMatrixProps> = ({
  matrix,
  activeTopic,
  activeTopicB,
  onSelectPair,
}) => {
  if (matrix.topics.length < 2) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1 justify-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Topic co-occurrence matrix
        </h2>
        <p className="text-xs text-[#64726D] mt-1.5">
          Add at least two topics to see how frequently themes appear together in the same review.
        </p>
      </section>
    );
  }

  const maxOff = Math.max(matrix.maxOffDiagonal, 1);

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="mb-4">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Topic co-occurrence matrix
        </h2>
        <p className="text-xs text-[#64726D] mt-0.5">
          How often two topics appear inside the same guest review. Click any cell to filter reviews mentioning both.
        </p>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-[11px] font-medium text-[#64726D] min-w-[100px]">
                Topic
              </th>
              {matrix.topics.map((col) => (
                <th
                  key={col.key}
                  className="p-2 text-center text-[11px] font-medium text-[#475550] whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.topics.map((row, rIdx) => (
              <tr key={row.key} className="border-t border-[#ECEFED]">
                <th className="p-2 text-left font-semibold text-[#14231F] whitespace-nowrap">
                  {row.label}
                  <span className="ml-1.5 font-mono font-normal text-[10px] text-[#64726D]">
                    ({row.total})
                  </span>
                </th>
                {matrix.cells[rIdx].map((cell) => {
                  const isDiagonal = cell.rowKey === cell.colKey;
                  const isSelected =
                    (activeTopic === cell.rowKey && activeTopicB === cell.colKey) ||
                    (activeTopic === cell.colKey && activeTopicB === cell.rowKey) ||
                    (isDiagonal && activeTopic === cell.rowKey && !activeTopicB);

                  const intensity = isDiagonal ? 0.14 : Math.min(1, cell.count / maxOff);
                  const bg = isDiagonal
                    ? '#F2F5F3'
                    : cell.count === 0
                    ? '#FFFFFF'
                    : `rgba(30, 91, 76, ${Math.max(0.08, intensity * 0.72).toFixed(2)})`;
                  const textTone =
                    !isDiagonal && intensity > 0.55 ? 'text-white' : 'text-[#14231F]';

                  return (
                    <td key={`${cell.rowKey}-${cell.colKey}`} className="p-1 text-center">
                      <button
                        type="button"
                        disabled={cell.count === 0}
                        onClick={() => onSelectPair(cell.rowKey, isDiagonal ? '' : cell.colKey)}
                        style={{ backgroundColor: bg }}
                        title={
                          cell.count > 0
                            ? `${row.label}${isDiagonal ? '' : ` + ${matrix.topics.find((t) => t.key === cell.colKey)?.label}`}: ${cell.count} reviews (${cell.pctOfRow}% of ${row.label})${cell.avgCompound !== null ? ` · avg ${cell.avgCompound > 0 ? '+' : ''}${cell.avgCompound.toFixed(2)}` : ''}`
                            : 'No overlapping reviews'
                        }
                        className={`w-full min-w-[54px] py-2 px-1 rounded-md font-mono tabular-nums transition-all cursor-pointer disabled:cursor-default ${textTone} ${
                          isSelected ? 'ring-2 ring-[#14231F]' : 'hover:ring-1 hover:ring-[#1E5B4C]'
                        }`}
                      >
                        <span className="font-semibold">{cell.count}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

import React from 'react';
import { ListingMetrics, SentimentThresholds, TopicDefinition } from '../types';

interface TopicHeatmapProps {
  listings: ListingMetrics[];
  topicDefinitions: TopicDefinition[];
  thresholds: SentimentThresholds;
  onSelectCell: (listingId: string, topicKey: string) => void;
}

export const TopicHeatmap: React.FC<TopicHeatmapProps> = ({
  listings,
  topicDefinitions,
  thresholds,
  onSelectCell,
}) => {
  if (listings.length === 0 || topicDefinitions.length === 0) return null;

  const getCellStyle = (avg: number | null) => {
    if (avg === null) {
      return 'bg-[#FAFBFA] text-[#9FAEA7]';
    }
    if (avg >= Math.max(0.6, thresholds.positive + 0.15)) {
      return 'bg-[#DCFCE7] text-[#14532D] font-semibold';
    }
    if (avg > thresholds.positive) {
      return 'bg-[#ECFDF3] text-[#15803D] font-medium';
    }
    if (avg < thresholds.negative) {
      return 'bg-[#FFE4E6] text-[#9F1239] font-semibold';
    }
    if (avg < 0.05) {
      return 'bg-[#FFF1F2] text-[#BE123C]';
    }
    return 'bg-[#FFFBEB] text-[#92400E]';
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 border-b border-[#E2E6E3]">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Listing × topic heatmap
        </h2>
        <p className="text-xs text-[#64726D] mt-0.5">
          Compare mean compound sentiment across every listing and active topic. Click any cell to open matching reviews.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E2E6E3] bg-[#FAFBFA] text-[#64726D]">
              <th className="py-2.5 pl-6 pr-3 font-medium sticky left-0 bg-[#FAFBFA] z-10 min-w-[210px]">
                Listing
              </th>
              {topicDefinitions.map((topic) => (
                <th key={topic.key} className="py-2.5 px-3 text-center font-medium whitespace-nowrap">
                  {topic.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEFED]">
            {listings.map((listing) => (
              <tr key={listing.listingId} className="hover:bg-[#FAFBFA]">
                <td className="py-2.5 pl-6 pr-3 sticky left-0 bg-white z-10">
                  <p className="font-medium text-[#14231F] truncate max-w-[220px]">
                    {listing.title}
                  </p>
                  <p className="text-[11px] text-[#64726D]">
                    {listing.neighborhood ?? listing.listingId}
                  </p>
                </td>
                {topicDefinitions.map((topic) => {
                  const score = listing.topicScores[topic.key];
                  const avg = score && score.count > 0 ? score.avgCompound : null;
                  const cellCls = getCellStyle(avg);

                  return (
                    <td key={topic.key} className="p-1.5 text-center">
                      <button
                        type="button"
                        disabled={avg === null}
                        onClick={() => onSelectCell(listing.listingId, topic.key)}
                        title={
                          avg !== null
                            ? `${listing.title} · ${topic.label}: ${avg > 0 ? `+${avg.toFixed(3)}` : avg.toFixed(3)} (${score.count} mentions)`
                            : `No ${topic.label} mentions`
                        }
                        className={`w-full min-w-[74px] py-2 px-2 rounded-md font-mono tabular-nums transition-opacity ${cellCls} ${
                          avg !== null
                            ? 'hover:ring-1 hover:ring-[#1E5B4C] cursor-pointer'
                            : 'cursor-default'
                        }`}
                      >
                        {avg !== null ? (avg > 0 ? `+${avg.toFixed(2)}` : avg.toFixed(2)) : '—'}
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

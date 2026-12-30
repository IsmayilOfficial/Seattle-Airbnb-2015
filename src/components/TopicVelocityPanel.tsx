import React from 'react';
import { TrendingDown, TrendingUp, Activity } from 'lucide-react';
import { TopicKey, TopicVelocityItem } from '../types';

interface TopicVelocityPanelProps {
  items: TopicVelocityItem[];
  onSelectTopic: (topicKey: TopicKey) => void;
}

export const TopicVelocityPanel: React.FC<TopicVelocityPanelProps> = ({
  items,
  onSelectTopic,
}) => {
  if (items.length === 0) return null;

  const rising = [...items]
    .filter((i) => i.deltaCompound > 0)
    .sort((a, b) => b.deltaCompound - a.deltaCompound)
    .slice(0, 4);

  const falling = [...items]
    .filter((i) => i.deltaCompound < 0)
    .sort((a, b) => a.deltaCompound - b.deltaCompound)
    .slice(0, 4);

  const renderRow = (item: TopicVelocityItem, tone: 'up' | 'down') => {
    const deltaText =
      item.deltaCompound >= 0
        ? `+${item.deltaCompound.toFixed(3)}`
        : item.deltaCompound.toFixed(3);
    return (
      <button
        key={item.key}
        type="button"
        onClick={() => onSelectTopic(item.key)}
        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] hover:border-[#1E5B4C] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#14231F] truncate">{item.label}</p>
          <p className="font-mono text-[11px] text-[#64726D] mt-0.5 tabular-nums">
            {item.earlierCompound >= 0 ? '+' : ''}
            {item.earlierCompound.toFixed(2)} → {item.recentCompound >= 0 ? '+' : ''}
            {item.recentCompound.toFixed(2)} ({item.earlierCount + item.recentCount} rev)
          </p>
        </div>
        <span
          className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border shrink-0 tabular-nums ${
            tone === 'up'
              ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
              : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
          }`}
        >
          {deltaText}
        </span>
      </button>
    );
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex items-start gap-2.5">
        <Activity className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Topic velocity leaderboard
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Compares recent half vs. earlier half sentiment per theme to surface fastest improving and cooling topics. Click any row to inspect reviews.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#15803D] inline-flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Fastest rising
          </h3>
          {rising.length === 0 ? (
            <p className="text-xs text-[#64726D] py-2">No upward topic shifts detected yet.</p>
          ) : (
            <div className="space-y-2">{rising.map((i) => renderRow(i, 'up'))}</div>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[#BE123C] inline-flex items-center gap-1.5">
            <TrendingDown className="w-3.5 h-3.5" />
            Fastest cooling
          </h3>
          {falling.length === 0 ? (
            <p className="text-xs text-[#64726D] py-2">No declining topic shifts detected yet.</p>
          ) : (
            <div className="space-y-2">{falling.map((i) => renderRow(i, 'down'))}</div>
          )}
        </div>
      </div>
    </section>
  );
};

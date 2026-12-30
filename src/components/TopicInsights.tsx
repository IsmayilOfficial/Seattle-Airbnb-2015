import React from 'react';
import { TopicInsight, TopicKey, SentimentThresholds } from '../types';

interface TopicInsightsProps {
  topics: TopicInsight[];
  thresholds: SentimentThresholds;
  activeTopic: TopicKey | '';
  onSelectTopic: (topic: TopicKey | '') => void;
}

export const TopicInsights: React.FC<TopicInsightsProps> = ({
  topics,
  thresholds,
  activeTopic,
  onSelectTopic,
}) => {
  const anyMentions = topics.some((t) => t.mentionCount > 0);

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Topic insights
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Sentiment breakdown across location, cleanliness, host, and noise. Select a topic to filter reviews.
          </p>
        </div>
        {activeTopic && (
          <button
            type="button"
            onClick={() => onSelectTopic('')}
            className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear topic filter
          </button>
        )}
      </div>

      {!anyMentions ? (
        <div className="py-10 text-center text-sm text-[#64726D] border-t border-[#E2E6E3]">
          No hospitality topic mentions were detected in this dataset. Switch to Seattle Airbnb or upload guest reviews to explore location, cleanliness, host, and noise insights.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E2E6E3] border-t border-[#E2E6E3]">
          {topics.map((topic) => {
            const isSelected = activeTopic === topic.key;
            const scoreLabel =
              topic.mentionCount === 0
                ? '—'
                : topic.avgCompound > 0
                ? `+${topic.avgCompound.toFixed(3)}`
                : topic.avgCompound.toFixed(3);

            const scoreColor =
              topic.mentionCount === 0
                ? 'text-[#64726D]'
                : topic.avgCompound > thresholds.positive
                ? 'text-[#15803D]'
                : topic.avgCompound < thresholds.negative
                ? 'text-[#BE123C]'
                : 'text-[#14231F]';

            return (
              <button
                key={topic.key}
                type="button"
                disabled={topic.mentionCount === 0}
                onClick={() =>
                  onSelectTopic(isSelected ? '' : topic.key)
                }
                className={`text-left p-5 transition-colors flex flex-col justify-between ${
                  topic.mentionCount === 0
                    ? 'opacity-50 cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#EBF3F0] cursor-pointer'
                    : 'hover:bg-[#F6F7F5] cursor-pointer'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#14231F]">
                      {topic.label}
                    </h3>
                    <span className={`font-mono text-sm font-semibold tabular-nums ${scoreColor}`}>
                      {scoreLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#64726D] mt-1 leading-relaxed">
                    {topic.description}
                  </p>

                  {/* Stacked sentiment bar */}
                  <div className="mt-4 h-2 w-full bg-[#ECEFED] rounded-full overflow-hidden flex">
                    {topic.mentionCount > 0 && (
                      <>
                        <div
                          style={{ width: `${topic.positivePct}%` }}
                          className="h-full bg-[#15803D]"
                          title={`Positive: ${topic.positivePct}%`}
                        />
                        <div
                          style={{ width: `${topic.neutralPct}%` }}
                          className="h-full bg-[#D97706]"
                          title={`Neutral: ${topic.neutralPct}%`}
                        />
                        <div
                          style={{ width: `${topic.negativePct}%` }}
                          className="h-full bg-[#BE123C]"
                          title={`Negative: ${topic.negativePct}%`}
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-1.5">
                  <p className="text-[11px] font-mono text-[#475550] tabular-nums">
                    {topic.mentionCount} mentions ({topic.mentionPct}%) · {topic.positivePct}% pos
                    {topic.negativePct > 0 ? ` · ${topic.negativePct}% neg` : ''}
                  </p>
                  {topic.matchedTerms.length > 0 && (
                    <p className="text-[11px] text-[#64726D] truncate">
                      {topic.matchedTerms
                        .slice(0, 4)
                        .map((t) => t.term)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

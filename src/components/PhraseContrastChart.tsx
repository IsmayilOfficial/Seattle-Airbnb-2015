import React from 'react';
import { PhraseContrastItem } from '../types';

interface PhraseContrastChartProps {
  positive: PhraseContrastItem[];
  negative: PhraseContrastItem[];
  activeKeyword: string;
  onSelectPhrase: (phrase: string) => void;
}

export const PhraseContrastChart: React.FC<PhraseContrastChartProps> = ({
  positive,
  negative,
  activeKeyword,
  onSelectPhrase,
}) => {
  const maxCount = Math.max(
    ...positive.map((p) => p.count),
    ...negative.map((n) => n.count),
    1
  );

  if (positive.length === 0 && negative.length === 0) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1 justify-center">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Positive vs. negative phrase contrast
        </h2>
        <p className="text-xs text-[#64726D] mt-1.5">
          Need more positive and negative reviews to compare distinctive phrases side by side.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 flex flex-col flex-1">
      <div className="mb-4">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Positive vs. negative phrase contrast
        </h2>
        <p className="text-xs text-[#64726D] mt-0.5">
          Distinctive words and two-word phrases appearing most often in praise vs. criticism. Click any term to filter reviews.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1">
        {/* Negative side */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#BE123C]">
            In negative reviews
          </p>
          {negative.length === 0 ? (
            <p className="text-xs text-[#64726D] py-3">No repeated negative phrases in this slice.</p>
          ) : (
            <div className="space-y-2">
              {negative.map((item) => {
                const widthPct = Math.max(10, Math.round((item.count / maxCount) * 100));
                const isSelected = activeKeyword.toLowerCase() === item.phrase.toLowerCase();
                return (
                  <button
                    key={`neg-${item.phrase}`}
                    type="button"
                    onClick={() => onSelectPhrase(isSelected ? '' : item.phrase)}
                    className={`w-full text-left group cursor-pointer rounded-md px-2 py-1.5 transition-colors ${
                      isSelected ? 'bg-[#FFF1F2] ring-1 ring-[#BE123C]' : 'hover:bg-[#FAFBFA]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between text-xs mb-1">
                      <span className="font-medium text-[#14231F] truncate pr-2">
                        {item.phrase}
                      </span>
                      <span className="font-mono text-[11px] text-[#64726D] shrink-0 tabular-nums">
                        {item.count}× · {item.avgCompound.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#F3E8EA] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-[#BE123C] rounded-full"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Positive side */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#15803D]">
            In positive reviews
          </p>
          {positive.length === 0 ? (
            <p className="text-xs text-[#64726D] py-3">No repeated positive phrases in this slice.</p>
          ) : (
            <div className="space-y-2">
              {positive.map((item) => {
                const widthPct = Math.max(10, Math.round((item.count / maxCount) * 100));
                const isSelected = activeKeyword.toLowerCase() === item.phrase.toLowerCase();
                return (
                  <button
                    key={`pos-${item.phrase}`}
                    type="button"
                    onClick={() => onSelectPhrase(isSelected ? '' : item.phrase)}
                    className={`w-full text-left group cursor-pointer rounded-md px-2 py-1.5 transition-colors ${
                      isSelected ? 'bg-[#ECFDF3] ring-1 ring-[#15803D]' : 'hover:bg-[#FAFBFA]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between text-xs mb-1">
                      <span className="font-medium text-[#14231F] truncate pr-2">
                        {item.phrase}
                      </span>
                      <span className="font-mono text-[11px] text-[#64726D] shrink-0 tabular-nums">
                        {item.count}× · +{item.avgCompound.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#E6F1EB] rounded-full overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className="h-full bg-[#15803D] rounded-full"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

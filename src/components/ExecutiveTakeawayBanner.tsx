import React, { useState } from 'react';
import { Compass, Copy, Check } from 'lucide-react';
import { ExecutiveTakeaway } from '../types';

interface ExecutiveTakeawayBannerProps {
  takeaway: ExecutiveTakeaway;
  onJumpToReviews?: () => void;
  onCopyDigest?: () => void;
}

export const ExecutiveTakeawayBanner: React.FC<ExecutiveTakeawayBannerProps> = ({
  takeaway,
  onJumpToReviews,
  onCopyDigest,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!onCopyDigest) return;
    onCopyDigest();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="bg-[#EEF3F1] border border-[#CFE0D9] rounded-xl px-5 py-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Compass className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
              Executive takeaway
            </p>
            <p className="text-sm font-medium text-[#14231F] mt-0.5 leading-snug">
              {takeaway.headline}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-center shrink-0">
          {onCopyDigest && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-white border border-[#CFE0D9] hover:border-[#1E5B4C] text-[#14231F] whitespace-nowrap cursor-pointer"
              title="Copy plain-text summary for Slack or email"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  <span className="text-[#15803D]">Copied digest</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#1E5B4C]" />
                  Copy digest
                </>
              )}
            </button>
          )}
          {onJumpToReviews && (
            <button
              type="button"
              onClick={onJumpToReviews}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect reviews →
            </button>
          )}
        </div>
      </div>

      {takeaway.bullets.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#D3E2DC]">
          {takeaway.bullets.map((b) => {
            const dotColor =
              b.tone === 'positive'
                ? 'bg-[#15803D]'
                : b.tone === 'warning'
                ? 'bg-[#D97706]'
                : 'bg-[#64726D]';
            return (
              <div key={b.label} className="text-xs space-y-0.5">
                <p className="font-semibold text-[#14231F] inline-flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                  {b.label}
                </p>
                <p className="text-[#475550] leading-relaxed">{b.detail}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

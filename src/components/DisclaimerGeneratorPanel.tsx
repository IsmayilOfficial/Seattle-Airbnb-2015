import React, { useMemo, useState } from 'react';
import { FileText, Copy, Check, Sparkles } from 'lucide-react';
import { ComplaintCluster, ListingMetrics, ReviewRecord } from '../types';
import { generateListingDisclaimers } from '../services/guestJourneyAndAmenityEngine';

interface DisclaimerGeneratorPanelProps {
  reviews: ReviewRecord[];
  listings: ListingMetrics[];
  clusters: ComplaintCluster[];
  onCopied?: (msg: string) => void;
}

export const DisclaimerGeneratorPanel: React.FC<DisclaimerGeneratorPanelProps> = ({
  reviews,
  listings,
  clusters,
  onCopied,
}) => {
  const [selectedListingId, setSelectedListingId] = useState('');
  const [tone, setTone] = useState<'warm' | 'concise'>('warm');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const disclaimers = useMemo(
    () => generateListingDisclaimers(reviews, clusters, selectedListingId),
    [reviews, clusters, selectedListingId]
  );

  const getText = (id: string, warmText: string, conciseText: string) => {
    const key = `${selectedListingId || 'all'}:${tone}:${id}`;
    if (edits[key] !== undefined) return edits[key];
    return tone === 'warm' ? warmText : conciseText;
  };

  const handleCopyOne = (id: string, text: string, title: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
    onCopied?.(`Copied "${title}" disclaimer`);
  };

  const handleCopyAll = () => {
    const combined = disclaimers
      .map((d) => `• ${d.title}: ${getText(d.id, d.warmText, d.conciseText)}`)
      .join('\n\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(combined).catch(() => {});
    }
    setCopiedId('__all__');
    window.setTimeout(() => setCopiedId(null), 1800);
    onCopied?.(`Copied ${disclaimers.length} listing disclaimers`);
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <FileText className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Listing expectation &amp; disclaimer generator
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Converts recurring guest friction into upfront, hospitality-friendly Airbnb listing notes so guests know what to expect before booking.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Select property for disclaimer generator"
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer max-w-[220px]"
          >
            <option value="">Portfolio-wide ({listings.length} listings)</option>
            {listings.map((l) => (
              <option key={l.listingId} value={l.listingId}>
                {l.title}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EAECE9] border border-[#E2E6E3]">
            <button
              type="button"
              onClick={() => setTone('warm')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                tone === 'warm' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              Warm &amp; reassuring
            </button>
            <button
              type="button"
              onClick={() => setTone('concise')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                tone === 'concise' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              Concise bullet
            </button>
          </div>

          {disclaimers.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
            >
              {copiedId === '__all__' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === '__all__' ? 'Copied all' : `Copy all (${disclaimers.length})`}
            </button>
          )}
        </div>
      </div>

      {disclaimers.length === 0 ? (
        <div className="p-4 rounded-lg bg-[#ECFDF3] border border-[#BBF7D0] text-xs text-[#15803D] flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>No recurring friction patterns require a disclaimer for this selection.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {disclaimers.map((d) => {
            const text = getText(d.id, d.warmText, d.conciseText);
            const editKey = `${selectedListingId || 'all'}:${tone}:${d.id}`;
            return (
              <div
                key={d.id}
                className="rounded-xl border border-[#E2E6E3] bg-[#FAFBF9] p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#1E5B4C]">
                        {d.topicLabel} · {d.mentionCount} critical mention{d.mentionCount === 1 ? '' : 's'}
                      </span>
                      <h3 className="text-xs font-semibold text-[#14231F] mt-0.5">{d.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyOne(d.id, text, d.title)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white text-[11px] font-medium text-[#14231F] cursor-pointer shrink-0"
                    >
                      {copiedId === d.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803D]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <textarea
                    rows={3}
                    value={text}
                    onChange={(e) => setEdits((prev) => ({ ...prev, [editKey]: e.target.value }))}
                    className="w-full p-2.5 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] leading-relaxed"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

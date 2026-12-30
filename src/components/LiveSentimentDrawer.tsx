import React, { useMemo, useState } from 'react';
import { X, Check, Download } from 'lucide-react';
import { SentimentThresholds, TopicDefinition } from '../types';
import { analyzeSentiment } from '../services/vaderSentiment';
import { getCachedWordPolarity } from '../services/textAnalytics';
import { computeAspectSentiments, splitSentencesAndScore } from '../services/insightsEngine';

interface LiveSentimentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  thresholds: SentimentThresholds;
  topicDefinitions?: TopicDefinition[];
  availableListings: Array<{ id: string; label: string }>;
  onAddReview: (payload: {
    comment: string;
    listingId: string;
    rating?: number;
    reviewerName?: string;
  }) => void;
}

const PRESETS = [
  {
    label: 'Glowing stay',
    text: 'Absolutely spotless apartment with incredible views of Puget Sound! Sarah was warm, responsive, and left fresh coffee beans.',
    rating: 5,
  },
  {
    label: 'Mixed feedback',
    text: 'Great walkable location near cafes and transit. Delivery trucks on the street were noisy in the morning.',
    rating: 3,
  },
  {
    label: 'Critical review',
    text: 'Very disappointed. Bathroom smelled damp, floor was dusty, and loud street traffic ruined our sleep.',
    rating: 2,
  },
];

const BULK_SAMPLE = `Sparkling clean loft and super easy check-in near Pike Place.
Great neighborhood, though street parking was frustrating and loud at night.
The bed was comfortable and WiFi worked seamlessly for remote calls.
Disappointed by slow drain in the shower and lukewarm water.`;

export const LiveSentimentDrawer: React.FC<LiveSentimentDrawerProps> = ({
  isOpen,
  onClose,
  thresholds,
  topicDefinitions = [],
  availableListings,
  onAddReview,
}) => {
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [text, setText] = useState(PRESETS[1].text);
  const [bulkText, setBulkText] = useState(BULK_SAMPLE);
  const [listingId, setListingId] = useState(availableListings[0]?.id ?? 'SEA-PIKE-101');
  const [rating, setRating] = useState<string>('5');
  const [reviewerName, setReviewerName] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const analysis = useMemo(() => analyzeSentiment(text, thresholds), [text, thresholds]);

  const sentenceBreakdown = useMemo(
    () => splitSentencesAndScore(text, topicDefinitions, thresholds),
    [text, topicDefinitions, thresholds]
  );

  const aspectBreakdown = useMemo(
    () => computeAspectSentiments(text, topicDefinitions, thresholds),
    [text, topicDefinitions, thresholds]
  );

  const wordBreakdown = useMemo(() => {
    const matches = text.toLowerCase().match(/[a-z']+/g) ?? [];
    const seen = new Set<string>();
    const scored: Array<{ word: string; score: number }> = [];
    for (const raw of matches) {
      const clean = raw.replace(/^'+|'+$/g, '');
      if (clean.length < 2 || seen.has(clean)) continue;
      seen.add(clean);
      const score = getCachedWordPolarity(clean);
      if (Math.abs(score) >= 0.05) {
        scored.push({ word: clean, score });
      }
    }
    return scored.sort((a, b) => Math.abs(b.score) - Math.abs(a.score)).slice(0, 10);
  }, [text]);

  const bulkItems = useMemo(() => {
    const lines = bulkText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    return lines.map((line, index) => {
      const res = analyzeSentiment(line, thresholds);
      const aspects = computeAspectSentiments(line, topicDefinitions, thresholds);
      return { index: index + 1, text: line, ...res, aspects };
    });
  }, [bulkText, thresholds, topicDefinitions]);

  const bulkSummary = useMemo(() => {
    if (bulkItems.length === 0) return { avg: 0, pos: 0, neu: 0, neg: 0 };
    const pos = bulkItems.filter((i) => i.sentiment === 'positive').length;
    const neg = bulkItems.filter((i) => i.sentiment === 'negative').length;
    const neu = bulkItems.length - pos - neg;
    const avg = bulkItems.reduce((s, i) => s + i.compound, 0) / bulkItems.length;
    return { avg: Number(avg.toFixed(3)), pos, neu, neg };
  }, [bulkItems]);

  if (!isOpen) return null;

  const meterPct = Math.round(((analysis.compound + 1) / 2) * 100);
  const posThreshPct = Math.round(((thresholds.positive + 1) / 2) * 100);
  const negThreshPct = Math.round(((thresholds.negative + 1) / 2) * 100);

  const scoreColor =
    analysis.sentiment === 'positive'
      ? 'text-[#15803D]'
      : analysis.sentiment === 'negative'
      ? 'text-[#BE123C]'
      : 'text-[#B45309]';

  const handleSave = () => {
    if (mode === 'single') {
      if (!text.trim()) return;
      const numericRating = rating ? Number(rating) : undefined;
      onAddReview({
        comment: text.trim(),
        listingId: listingId || availableListings[0]?.id || 'CUSTOM-01',
        rating: numericRating && !Number.isNaN(numericRating) ? numericRating : undefined,
        reviewerName: reviewerName.trim() || undefined,
      });
      setSavedNotice('Saved 1 review locally');
    } else {
      if (bulkItems.length === 0) return;
      const targetListing = listingId || availableListings[0]?.id || 'CUSTOM-01';
      for (const item of bulkItems) {
        onAddReview({
          comment: item.text,
          listingId: targetListing,
          reviewerName: reviewerName.trim() || undefined,
        });
      }
      setSavedNotice(`Added ${bulkItems.length} reviews`);
    }
    setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleExportBulkCsv = () => {
    if (bulkItems.length === 0) return;
    const headers = ['index', 'comment', 'compound', 'sentiment', 'positive', 'neutral', 'negative', 'aspects'];
    const rows = bulkItems.map((i) => [
      i.index,
      `"${i.text.replace(/"/g, '""')}"`,
      i.compound,
      i.sentiment,
      i.pos,
      i.neu,
      i.neg,
      `"${i.aspects.map((a) => `${a.label}:${a.compound}`).join('; ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bulk_sentiment_scores_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14231F]/30 backdrop-blur-[2px]">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Live sentiment scorer"
        className="w-full max-w-lg bg-white border-l border-[#E2E6E3] h-full overflow-y-auto p-6 flex flex-col shadow-xl"
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Score reviews live
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Inspect single sentences &amp; aspects, or paste a batch of draft reviews at once.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode toggle */}
        <div className="mt-4 inline-flex p-1 rounded-lg bg-[#EAECE9] self-start">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              mode === 'single'
                ? 'bg-white text-[#14231F] shadow-sm'
                : 'text-[#475550] hover:text-[#14231F]'
            }`}
          >
            Single review
          </button>
          <button
            type="button"
            onClick={() => setMode('bulk')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              mode === 'bulk'
                ? 'bg-white text-[#14231F] shadow-sm'
                : 'text-[#475550] hover:text-[#14231F]'
            }`}
          >
            Bulk batch ({bulkItems.length})
          </button>
        </div>

        {mode === 'single' ? (
          <div className="py-5 space-y-5 flex-1">
            <div>
              <label htmlFor="sandbox-text" className="block text-xs font-medium text-[#14231F] mb-1.5">
                Review text
              </label>
              <textarea
                id="sandbox-text"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write or paste a guest review…"
                className="w-full p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F] placeholder-[#64726D] leading-relaxed focus:border-[#1E5B4C]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setText(p.text);
                      setRating(String(p.rating));
                    }}
                    className="px-2.5 py-1 rounded-md text-xs text-[#475550] bg-[#F6F7F5] border border-[#E2E6E3] hover:border-[#1E5B4C] hover:text-[#1E5B4C] cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="py-4 border-y border-[#E2E6E3] space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-medium text-[#64726D]">Compound polarity</span>
                <span className={`text-xs font-semibold capitalize ${scoreColor}`}>
                  {analysis.sentimentLabel}
                </span>
              </div>

              <div className={`text-4xl font-semibold font-mono tabular-nums ${scoreColor}`}>
                {analysis.compound > 0
                  ? `+${analysis.compound.toFixed(4)}`
                  : analysis.compound.toFixed(4)}
              </div>

              <div>
                <div className="relative h-2 w-full bg-[#ECEFED] rounded-full overflow-hidden">
                  <div
                    style={{ width: `${meterPct}%` }}
                    className="h-full bg-[#1E5B4C] rounded-full transition-all duration-150"
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: `${negThreshPct}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#BE123C]"
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: `${posThreshPct}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#15803D]"
                  />
                </div>
                <div className="flex justify-between text-[11px] font-mono text-[#64726D] mt-1">
                  <span>-1.0</span>
                  <span>
                    {thresholds.negative.toFixed(2)} / +{thresholds.positive.toFixed(2)}
                  </span>
                  <span>+1.0</span>
                </div>
              </div>

              {/* Aspect pills */}
              {aspectBreakdown.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#14231F]">Aspect sentiment</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {aspectBreakdown.map((a) => {
                      const cls =
                        a.sentiment === 'positive'
                          ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                          : a.sentiment === 'negative'
                          ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                          : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550]';
                      return (
                        <span
                          key={a.topicKey}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium ${cls}`}
                        >
                          {a.label}
                          <span className="font-mono text-[11px]">
                            {a.compound > 0 ? `+${a.compound.toFixed(2)}` : a.compound.toFixed(2)}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sentence breakdown */}
              {sentenceBreakdown.length > 1 && (
                <div className="pt-2 space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#14231F]">Sentence breakdown</h3>
                  {sentenceBreakdown.map((s, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded border text-xs ${
                        s.sentiment === 'positive'
                          ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                          : s.sentiment === 'negative'
                          ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#881337]'
                          : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550]'
                      }`}
                    >
                      <span>{s.text}</span>
                      <span className="font-mono text-[10px] font-semibold shrink-0">
                        {s.compound > 0 ? `+${s.compound.toFixed(2)}` : s.compound.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Word contributions */}
              <div className="pt-3 border-t border-[#ECEFED] space-y-2">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-semibold text-[#14231F]">Word contributions</h3>
                  <span className="text-[11px] font-mono text-[#64726D]">
                    {wordBreakdown.length} scored term{wordBreakdown.length === 1 ? '' : 's'}
                  </span>
                </div>
                {wordBreakdown.length === 0 ? (
                  <p className="text-[11px] text-[#64726D]">
                    No standalone polarity-bearing words detected yet.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {wordBreakdown.map((item) => {
                      const isPos = item.score >= 0;
                      const widthPct = Math.min(100, Math.round(Math.abs(item.score) * 100));
                      return (
                        <div key={item.word} className="grid grid-cols-12 items-center gap-2 text-xs">
                          <span className="col-span-4 font-medium text-[#14231F] truncate">
                            {item.word}
                          </span>
                          <div className="col-span-5 flex items-center h-2">
                            <div className="w-1/2 flex justify-end pr-px">
                              {!isPos && (
                                <div
                                  style={{ width: `${widthPct}%` }}
                                  className="h-1.5 rounded-l bg-[#BE123C]"
                                />
                              )}
                            </div>
                            <div className="w-px h-2.5 bg-[#CBD3CE] shrink-0" />
                            <div className="w-1/2 flex justify-start pl-px">
                              {isPos && (
                                <div
                                  style={{ width: `${widthPct}%` }}
                                  className="h-1.5 rounded-r bg-[#15803D]"
                                />
                              )}
                            </div>
                          </div>
                          <span
                            className={`col-span-3 text-right font-mono tabular-nums ${
                              isPos ? 'text-[#15803D]' : 'text-[#BE123C]'
                            }`}
                          >
                            {isPos ? `+${item.score.toFixed(2)}` : item.score.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#14231F]">
                Save to active dataset (stored locally)
              </h3>
              <div>
                <label htmlFor="sandbox-listing" className="block text-xs text-[#64726D] mb-1">
                  Listing
                </label>
                <select
                  id="sandbox-listing"
                  value={listingId}
                  onChange={(e) => setListingId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                >
                  {availableListings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sandbox-name" className="block text-xs text-[#64726D] mb-1">
                    Guest name (optional)
                  </label>
                  <input
                    id="sandbox-name"
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Alex M."
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                  />
                </div>
                <div>
                  <label htmlFor="sandbox-rating" className="block text-xs text-[#64726D] mb-1">
                    Rating (1–5)
                  </label>
                  <select
                    id="sandbox-rating"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                  >
                    <option value="">Unrated</option>
                    <option value="5">5 stars</option>
                    <option value="4">4 stars</option>
                    <option value="3">3 stars</option>
                    <option value="2">2 stars</option>
                    <option value="1">1 star</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-5 space-y-4 flex-1">
            <div>
              <label htmlFor="bulk-input" className="block text-xs font-medium text-[#14231F] mb-1.5">
                Paste one review per line
              </label>
              <textarea
                id="bulk-input"
                rows={6}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="Paste multiple guest comments, one per line…"
                className="w-full p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] leading-relaxed focus:border-[#1E5B4C]"
              />
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-2">
                <p className="text-[10px] text-[#64726D]">Mean</p>
                <p className="font-mono text-sm font-semibold text-[#14231F]">
                  {bulkSummary.avg > 0 ? `+${bulkSummary.avg.toFixed(2)}` : bulkSummary.avg.toFixed(2)}
                </p>
              </div>
              <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-2">
                <p className="text-[10px] text-[#15803D]">Positive</p>
                <p className="font-mono text-sm font-semibold text-[#15803D]">{bulkSummary.pos}</p>
              </div>
              <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-2">
                <p className="text-[10px] text-[#B45309]">Neutral</p>
                <p className="font-mono text-sm font-semibold text-[#B45309]">{bulkSummary.neu}</p>
              </div>
              <div className="rounded-lg border border-[#FECDD3] bg-[#FFF1F2] p-2">
                <p className="text-[10px] text-[#BE123C]">Negative</p>
                <p className="font-mono text-sm font-semibold text-[#BE123C]">{bulkSummary.neg}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <select
                aria-label="Target listing for bulk import"
                value={listingId}
                onChange={(e) => setListingId(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
              >
                {availableListings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleExportBulkCsv}
                disabled={bulkItems.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
            </div>

            <div className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg max-h-72 overflow-y-auto">
              {bulkItems.map((item) => {
                const badgeCls =
                  item.sentiment === 'positive'
                    ? 'text-[#15803D] bg-[#F0FDF4]'
                    : item.sentiment === 'negative'
                    ? 'text-[#BE123C] bg-[#FFF1F2]'
                    : 'text-[#B45309] bg-[#FFFBEB]';
                return (
                  <div key={item.index} className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-[#14231F] leading-snug flex-1">{item.text}</p>
                      <span className={`font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${badgeCls}`}>
                        {item.compound > 0 ? `+${item.compound.toFixed(2)}` : item.compound.toFixed(2)}
                      </span>
                    </div>
                    {item.aspects.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.aspects.map((a) => (
                          <span
                            key={a.topicKey}
                            className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#FAFBF9] border border-[#E2E6E3] text-[#475550]"
                          >
                            {a.label} {a.compound > 0 ? `+${a.compound.toFixed(2)}` : a.compound.toFixed(2)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-[#E2E6E3] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={mode === 'single' ? !text.trim() : bulkItems.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {savedNotice}
              </>
            ) : mode === 'single' ? (
              'Add review'
            ) : (
              `Add all ${bulkItems.length} reviews`
            )}
          </button>
        </div>
      </aside>
    </div>
  );
};

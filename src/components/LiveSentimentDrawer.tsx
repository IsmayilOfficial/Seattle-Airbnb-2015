import React, { useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import { SentimentThresholds } from '../types';
import { analyzeSentiment } from '../services/vaderSentiment';
import { getCachedWordPolarity } from '../services/textAnalytics';

interface LiveSentimentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  thresholds: SentimentThresholds;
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
    text: 'Great walkable location near cafes and transit, though delivery trucks on the street were noisy in the morning.',
    rating: 3,
  },
  {
    label: 'Critical review',
    text: 'Very disappointed. Bathroom smelled damp, floor was dusty, and loud street traffic ruined our sleep.',
    rating: 2,
  },
];

export const LiveSentimentDrawer: React.FC<LiveSentimentDrawerProps> = ({
  isOpen,
  onClose,
  thresholds,
  availableListings,
  onAddReview,
}) => {
  const [text, setText] = useState(PRESETS[0].text);
  const [listingId, setListingId] = useState(availableListings[0]?.id ?? 'SEA-PIKE-101');
  const [rating, setRating] = useState<string>('5');
  const [reviewerName, setReviewerName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const analysis = useMemo(() => analyzeSentiment(text, thresholds), [text, thresholds]);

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
    return scored.sort((a, b) => Math.abs(b.score) - Math.abs(a.score)).slice(0, 12);
  }, [text]);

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
    if (!text.trim()) return;
    const numericRating = rating ? Number(rating) : undefined;
    onAddReview({
      comment: text.trim(),
      listingId: listingId || availableListings[0]?.id || 'CUSTOM-01',
      rating: numericRating && !Number.isNaN(numericRating) ? numericRating : undefined,
      reviewerName: reviewerName.trim() || undefined,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14231F]/30 backdrop-blur-[2px]">
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Live sentiment scorer"
        className="w-full max-w-md bg-white border-l border-[#E2E6E3] h-full overflow-y-auto p-6 flex flex-col shadow-xl"
      >
        <div className="flex items-start justify-between pb-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Score a review
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Test VADER polarity live using your active thresholds, or add it directly to the current dataset.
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

        <div className="py-5 space-y-5 flex-1">
          {/* Input */}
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

          {/* Live Score Output */}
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

            <div className="grid grid-cols-3 gap-3 text-xs font-mono pt-1">
              <div>
                <p className="text-[#64726D] font-sans">Positive</p>
                <p className="text-sm font-semibold text-[#15803D] tabular-nums">
                  {analysis.pos.toFixed(3)}
                </p>
              </div>
              <div>
                <p className="text-[#64726D] font-sans">Neutral</p>
                <p className="text-sm font-semibold text-[#B45309] tabular-nums">
                  {analysis.neu.toFixed(3)}
                </p>
              </div>
              <div>
                <p className="text-[#64726D] font-sans">Negative</p>
                <p className="text-sm font-semibold text-[#BE123C] tabular-nums">
                  {analysis.neg.toFixed(3)}
                </p>
              </div>
            </div>

            {/* Per-word VADER lexical contributions */}
            <div className="pt-3 border-t border-[#ECEFED] space-y-2">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[#14231F]">
                  Word score contributions
                </h3>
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

          {/* Save to active dataset */}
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
            disabled={!text.trim()}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Saved locally
              </>
            ) : (
              'Add review'
            )}
          </button>
        </div>
      </aside>
    </div>
  );
};

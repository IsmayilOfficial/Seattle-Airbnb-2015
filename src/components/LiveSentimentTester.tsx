import React, { useState, useMemo } from 'react';
import { PlayCircle, Sparkles, Smile, Meh, Frown, Plus, RefreshCw, CheckCircle2, Info } from 'lucide-react';
import { analyzeSentiment } from '../services/vaderSentiment';

interface LiveSentimentTesterProps {
  onAddReview?: (comment: string, listingId: string) => void;
}

const PRESET_EXAMPLES = [
  {
    label: 'Highly Positive',
    text: 'Absolutely loved our stay! Spectacular view of the Space Needle, beautifully clean and super cozy bed!',
    category: 'positive',
  },
  {
    label: 'Mildly Positive',
    text: 'Good location near the market, friendly host and check-in was smooth.',
    category: 'positive',
  },
  {
    label: 'Neutral / Informational',
    text: 'The key was in the lockbox and the bus stop is located two blocks away.',
    category: 'neutral',
  },
  {
    label: 'Mixed / Balanced',
    text: 'Great view and nice host, but the Wi-Fi was quite slow and street parking was tricky.',
    category: 'neutral',
  },
  {
    label: 'Strongly Negative',
    text: 'Horrible experience! Dirty bathroom, noisy construction starting at 6 AM, and the host never replied.',
    category: 'negative',
  },
];

export const LiveSentimentTester: React.FC<LiveSentimentTesterProps> = ({ onAddReview }) => {
  const [inputText, setInputText] = useState(
    'We had a wonderful vacation in Seattle! The apartment was spotless, quiet, and within walking distance to Pike Place Market.'
  );
  const [listingId, setListingId] = useState('CUSTOM-01');
  const [justAdded, setJustAdded] = useState(false);

  const analysis = useMemo(() => {
    return analyzeSentiment(inputText);
  }, [inputText]);

  // Handle adding custom review to active dataset
  const handleAdd = () => {
    if (!inputText.trim() || !onAddReview) return;
    onAddReview(inputText.trim(), listingId.trim() || 'CUSTOM-01');
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2500);
  };

  // Compound meter percentage (-1..+1 to 0..100)
  const compoundMeterPct = Math.round(((analysis.compound + 1) / 2) * 100);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-slate-800 gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <PlayCircle className="w-5 h-5 text-emerald-400" />
            Live VADER Sentiment Polarity Sandbox
          </h2>
          <p className="text-xs text-slate-400">
            Type or paste any text to test real-time sentiment intensity scores (Pos, Neu, Neg, and Compound)
          </p>
        </div>

        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-slate-300 font-mono">
          NLTK VADER Engine (Real-time)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Input Textarea & Presets */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1.5 text-xs">
              <label htmlFor="review-input" className="font-semibold text-slate-300">
                Review or Comment Text:
              </label>
              <span className="text-slate-500 font-mono text-[11px]">
                {inputText.length} characters | {inputText.trim() ? inputText.trim().split(/\s+/).length : 0} words
              </span>
            </div>
            <textarea
              id="review-input"
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your review or text here..."
              className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60 leading-relaxed font-normal"
            />
          </div>

          {/* Quick presets */}
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Try Sample Review Presets:
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESET_EXAMPLES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInputText(preset.text)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add to dataset action */}
          {onAddReview && (
            <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-slate-400 shrink-0">Listing ID:</span>
                <input
                  type="text"
                  value={listingId}
                  onChange={(e) => setListingId(e.target.value)}
                  className="w-full sm:w-32 px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-rose-500/50"
                  placeholder="CUSTOM-01"
                />
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={!inputText.trim() || justAdded}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-40 transition shadow-sm"
              >
                {justAdded ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    Review Added!
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Add Review to Active Dataset
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Right: Live VADER Score Gauges */}
        <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                VADER Score Results
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                  analysis.sentiment === 'positive'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                    : analysis.sentiment === 'negative'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                }`}
              >
                {analysis.sentimentLabel}
              </span>
            </div>

            {/* Big Compound Score Display */}
            <div className="text-center py-3 mb-4 bg-slate-900/60 rounded-xl border border-slate-850">
              <span className="text-xs text-slate-400 uppercase tracking-wider block mb-1">
                Normalized Compound Polarity
              </span>
              <span
                className={`text-4xl font-extrabold font-mono tracking-tight ${
                  analysis.compound > 0.4
                    ? 'text-emerald-400'
                    : analysis.compound < -0.4
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}
              >
                {analysis.compound > 0 ? `+${analysis.compound.toFixed(4)}` : analysis.compound.toFixed(4)}
              </span>

              {/* Meter line */}
              <div className="max-w-[200px] mx-auto mt-3">
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden relative">
                  <div
                    style={{ width: `${compoundMeterPct}%` }}
                    className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 rounded-full transition-all duration-300"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                  <span>-1.0</span>
                  <span>0.0</span>
                  <span>+1.0</span>
                </div>
              </div>
            </div>

            {/* Dimensional Components Bar */}
            <div className="space-y-2.5 text-xs font-mono">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Positive Component (pos):</span>
                  <span className="text-emerald-400 font-bold">{analysis.pos.toFixed(3)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    style={{ width: `${analysis.pos * 100}%` }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Neutral Component (neu):</span>
                  <span className="text-amber-400 font-bold">{analysis.neu.toFixed(3)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    style={{ width: `${analysis.neu * 100}%` }}
                    className="h-full bg-amber-400 rounded-full"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Negative Component (neg):</span>
                  <span className="text-rose-400 font-bold">{analysis.neg.toFixed(3)}</span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div
                    style={{ width: `${analysis.neg * 100}%` }}
                    className="h-full bg-rose-500 rounded-full"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
            <span>
              VADER considers word valence, capitalization (e.g. "LOVED"), punctuation amplifiers (e.g. "!!"), and negation (e.g. "not happy").
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

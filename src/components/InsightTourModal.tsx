import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Presentation,
  TrendingUp,
  AlertTriangle,
  ListChecks,
  X,
} from 'lucide-react';
import { TabKey, ChangePointResult, MomentumPoint } from '../types';

interface InsightTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  datasetLabel: string;
  reviewCount: number;
  meanCompound: number;
  positiveShare: number;
  mismatchCount: number;
  openFollowUpCount: number;
  momentumPoints: MomentumPoint[];
  changePoint: ChangePointResult | null;
  onSelectTab: (tab: TabKey) => void;
  onOpenBriefing: () => void;
}

export const InsightTourModal: React.FC<InsightTourModalProps> = ({
  isOpen,
  onClose,
  datasetLabel,
  reviewCount,
  meanCompound,
  positiveShare,
  mismatchCount,
  openFollowUpCount,
  momentumPoints,
  changePoint,
  onSelectTab,
  onOpenBriefing,
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const atRiskCount = momentumPoints.filter((p) => p.quadrant === 'at_risk').length;
  const starCount = momentumPoints.filter((p) => p.quadrant === 'star').length;

  const steps = [
    {
      icon: Compass,
      kicker: '1 of 4 · Pulse',
      title: 'Where guest sentiment stands right now',
      body: `You are viewing ${reviewCount} reviews in ${datasetLabel}. Overall sentiment averages ${meanCompound >= 0 ? '+' : ''}${meanCompound.toFixed(3)} with ${positiveShare.toFixed(0)}% positive reviews.`,
      highlight: changePoint
        ? `Sharpest detected shift: ${changePoint.month} (${changePoint.delta >= 0 ? '+' : ''}${changePoint.delta.toFixed(3)} change vs. prior window).`
        : 'Use the Overview trend chart with the +3mo Forecast toggle to project upcoming guest tone.',
      actionLabel: 'Stay on Overview',
      onAction: () => {
        onSelectTab('overview');
        onClose();
      },
    },
    {
      icon: TrendingUp,
      kicker: '2 of 4 · Momentum & Risk',
      title: 'Spot listings gaining or losing momentum',
      body: `The 2×2 Momentum & Risk matrix currently flags ${atRiskCount} at-risk listing${atRiskCount === 1 ? '' : 's'} and ${starCount} top-performing star${starCount === 1 ? '' : 's'}. Click any bubble to inspect its reviews and log upgrades.`,
      highlight: 'Log repairs, Wi-Fi upgrades, or cleaning changes in the Intervention Tracker to measure before-and-after lift.',
      actionLabel: 'Open Analytics',
      onAction: () => {
        onSelectTab('overview');
        onClose();
      },
    },
    {
      icon: ListChecks,
      kicker: '3 of 4 · Triage & Aging',
      title: 'Clear urgent follow-ups before they go stale',
      body: `You have ${openFollowUpCount} open Follow-up item${openFollowUpCount === 1 ? '' : 's'} and ${mismatchCount} rating-vs-sentiment mismatch${mismatchCount === 1 ? '' : 'es'} waiting for review.`,
      highlight: 'Triage rows now track how many days a Follow-up has stayed open and highlight overdue items automatically.',
      actionLabel: 'Jump to Triage',
      onAction: () => {
        onSelectTab('triage');
        onClose();
      },
    },
    {
      icon: Presentation,
      kicker: '4 of 4 · Search & Share',
      title: 'Run boolean queries and share crisp briefings',
      body: 'Save repeatable boolean searches like "wifi" AND NOT noise as one-click chips, pick custom columns in the CSV Export Wizard, or toggle Slate-Pine dark mode anytime.',
      highlight: 'Press D to flip reading mode, Cmd/Ctrl+Z to undo edits, or launch the Briefing Deck for slide-ready PDFs.',
      actionLabel: 'Open Briefing Deck',
      onAction: () => {
        onClose();
        onOpenBriefing();
      },
    },
  ];

  const current = steps[step];
  const Icon = current.icon;
  const isLast = step === steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231F]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#E2E6E3] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E6E3] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF3F0] text-[#1E5B4C]">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#64726D]">
              30-second tour · {current.kicker}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guided tour"
            className="rounded-lg p-1.5 text-[#64726D] hover:bg-[#EAECE9] hover:text-[#14231F] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <h2 className="font-serif text-2xl font-medium tracking-tight text-[#14231F] leading-snug">
            {current.title}
          </h2>
          <p className="text-sm leading-relaxed text-[#475550]">{current.body}</p>
          <div className="flex items-start gap-2.5 rounded-xl border border-[#CFE0D9] bg-[#EBF3F0] px-3.5 py-3 text-xs leading-relaxed text-[#14231F]">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E5B4C]" />
            <span>{current.highlight}</span>
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to tour step ${idx + 1}`}
                onClick={() => setStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? 'w-7 bg-[#1E5B4C]' : 'w-2 bg-[#D3DBD7] hover:bg-[#9FB2AA]'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E2E6E3] bg-[#FAFBF9] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E6E3] bg-white px-3 py-1.5 text-xs font-medium text-[#475550] hover:bg-[#EAECE9] disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={current.onAction}
              className="rounded-lg border border-[#CFE0D9] bg-[#EBF3F0] px-3 py-1.5 text-xs font-semibold text-[#1E5B4C] hover:bg-[#DCE9E4] transition-colors"
            >
              {current.actionLabel}
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1E5B4C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#17483C] transition-colors"
              >
                Finish tour
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1E5B4C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#17483C] transition-colors"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

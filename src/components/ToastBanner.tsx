import React, { useEffect } from 'react';
import { CheckCircle2, Info, RotateCcw, X } from 'lucide-react';

export interface ToastPayload {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'undo';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastBannerProps {
  toast: ToastPayload | null;
  onDismiss: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const Icon =
    toast.tone === 'undo'
      ? RotateCcw
      : toast.tone === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 right-4 z-50 max-w-sm rounded-xl border border-[#2D5247] bg-[#14231F] px-3.5 py-2.5 text-[#F6F7F5] shadow-lg transition-all print:hidden"
    >
      <div className="flex items-center gap-2.5">
        <Icon className="h-4 w-4 shrink-0 text-[#6EE7B7]" />
        <p className="text-xs font-medium leading-snug">{toast.message}</p>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction?.();
              onDismiss();
            }}
            className="ml-1 shrink-0 rounded-md border border-[#3B6B5C] bg-[#1E5B4C] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#246A59] transition-colors"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-0.5 rounded-md p-0.5 text-[#A5B8B1] hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

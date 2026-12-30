import React from 'react';
import { X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: Array<{
  heading: string;
  items: Array<{ keys: string[]; description: string }>;
}> = [
  {
    heading: 'Navigation',
    items: [
      { keys: ['⌘', 'K'], description: 'Open command search palette (Ctrl+K on Windows/Linux)' },
      { keys: ['1'], description: 'Switch to Overview dashboard' },
      { keys: ['2'], description: 'Switch to Listings, neighborhoods & heatmap' },
      { keys: ['3'], description: 'Switch to Compare view' },
      { keys: ['4'], description: 'Switch to Keywords & phrases' },
      { keys: ['5'], description: 'Switch to Review Explorer' },
      { keys: ['6'], description: 'Switch to Triage Action Queue' },
    ],
  },
  {
    heading: 'Review triage (Reviews tab)',
    items: [
      { keys: ['J'], description: 'Move focus highlight to next review on page' },
      { keys: ['K'], description: 'Move focus highlight to previous review on page' },
      { keys: ['X'], description: 'Toggle star on the focused review' },
    ],
  },
  {
    heading: 'Workspace tools',
    items: [
      { keys: ['S'], description: 'Open live review scorer drawer' },
      { keys: ['R'], description: 'Open printable summary report' },
      { keys: ['B'], description: 'Open full-screen presentation briefing deck' },
      { keys: ['I'], description: 'Open CSV dataset importer' },
      { keys: ['D'], description: 'Toggle slate-pine dark reading mode' },
      { keys: ['⌘', 'Z'], description: 'Undo last edit, triage action, or rule change' },
      { keys: ['⌘', '⇧', 'Z'], description: 'Redo undone change' },
      { keys: ['?'], description: 'Toggle this keyboard shortcuts guide' },
      { keys: ['Esc'], description: 'Close the active modal, drawer, or deck' },
    ],
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts guide"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Keyboard shortcuts
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Single-key shortcuts pause automatically while typing in inputs or search fields.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts guide"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[#64726D]">
                {group.heading}
              </h3>
              <ul className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
                {group.items.map((item) => (
                  <li
                    key={item.description}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-4 bg-white text-xs"
                  >
                    <span className="text-[#475550]">{item.description}</span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="font-mono text-[11px] font-medium text-[#14231F] px-2 py-0.5 rounded bg-[#F6F7F5] border border-[#DCE2DE] min-w-[24px] text-center"
                        >
                          {k}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="px-6 py-3 border-t border-[#E2E6E3] bg-[#FAFBF9] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { CheckSquare, ClipboardList, Plus, Sparkles, Square, Trash2, Printer } from 'lucide-react';
import { ComplaintCluster, SopChecklistItem } from '../types';

interface TurnoverSopPanelProps {
  items: SopChecklistItem[];
  clusters: ComplaintCluster[];
  onToggleItem: (id: string) => void;
  onAddItem: (item: Omit<SopChecklistItem, 'id' | 'completed'>) => void;
  onDeleteItem: (id: string) => void;
  onSyncFromClusters: () => void;
  onOpenDispatchSheet?: () => void;
}

export const TurnoverSopPanel: React.FC<TurnoverSopPanelProps> = ({
  items,
  clusters,
  onToggleItem,
  onAddItem,
  onDeleteItem,
  onSyncFromClusters,
  onOpenDispatchSheet,
}) => {
  const [title, setTitle] = useState('');
  const [topicLabel, setTopicLabel] = useState('Cleanliness');
  const [frequency, setFrequency] = useState<SopChecklistItem['frequency']>('Every turnover');

  const completedCount = items.filter((i) => i.completed).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddItem({
      title: title.trim(),
      topicLabel: topicLabel.trim() || 'General',
      frequency,
    });
    setTitle('');
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ClipboardList className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Turnover SOP checklist builder
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Turn recurring guest complaints into repeatable cleaner &amp; co-host turnover checks ({completedCount}/{items.length} done).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenDispatchSheet && (
            <button
              type="button"
              onClick={onOpenDispatchSheet}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E6E3] hover:border-[#1E5B4C] bg-white text-xs font-medium text-[#14231F] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E5B4C]" />
              Print cleaner sheet
            </button>
          )}
          {clusters.length > 0 && (
            <button
              type="button"
              onClick={onSyncFromClusters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CFE0D9] bg-[#EBF3F0] hover:bg-[#DCE9E4] text-xs font-semibold text-[#1E5B4C] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate from clusters ({clusters.length})
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add turnover check (e.g. Wipe balcony rail & test WiFi)…"
          className="sm:col-span-6 px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F]"
        />
        <input
          type="text"
          value={topicLabel}
          onChange={(e) => setTopicLabel(e.target.value)}
          placeholder="Topic"
          className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F]"
        />
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value as SopChecklistItem['frequency'])}
          className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-[#14231F] cursor-pointer"
        >
          <option value="Every turnover">Every turnover</option>
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
        </select>
        <button
          type="submit"
          disabled={!title.trim()}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white font-medium disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add check
        </button>
      </form>

      {items.length === 0 ? (
        <p className="text-xs text-[#64726D] py-3">
          No SOP items yet. Add one above or generate checks from active complaint clusters.
        </p>
      ) : (
        <ul className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
          {items.map((item) => (
            <li
              key={item.id}
              className="px-4 py-2.5 bg-white hover:bg-[#FAFBF9] flex items-center justify-between gap-3 text-xs"
            >
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
              >
                {item.completed ? (
                  <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-[#64726D] shrink-0 mt-0.5" />
                )}
                <span
                  className={`leading-snug ${
                    item.completed ? 'line-through text-[#64726D]' : 'text-[#14231F] font-medium'
                  }`}
                >
                  {item.title}
                </span>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3] text-[10px] font-medium text-[#475550]">
                  {item.topicLabel}
                </span>
                <span className="font-mono text-[10px] text-[#64726D]">{item.frequency}</span>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  aria-label={`Delete SOP item ${item.title}`}
                  className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

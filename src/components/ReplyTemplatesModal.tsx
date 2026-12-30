import React, { useState } from 'react';
import { X, Plus, Trash2, Pencil, Check } from 'lucide-react';
import { CustomReplyTemplate, SentimentCategory } from '../types';

interface ReplyTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: CustomReplyTemplate[];
  onChangeTemplates: (next: CustomReplyTemplate[]) => void;
}

export const ReplyTemplatesModal: React.FC<ReplyTemplatesModalProps> = ({
  isOpen,
  onClose,
  templates,
  onChangeTemplates,
}) => {
  const [name, setName] = useState('');
  const [sentiment, setSentiment] = useState<SentimentCategory | 'any'>('any');
  const [body, setBody] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setSentiment('any');
    setBody('');
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !body.trim()) return;

    if (editingId) {
      onChangeTemplates(
        templates.map((t) =>
          t.id === editingId
            ? { ...t, name: name.trim(), sentiment, body: body.trim() }
            : t
        )
      );
    } else {
      const next: CustomReplyTemplate = {
        id: `tpl-${Date.now()}`,
        name: name.trim(),
        sentiment,
        body: body.trim(),
      };
      onChangeTemplates([next, ...templates]);
    }
    resetForm();
  };

  const handleEdit = (tpl: CustomReplyTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setSentiment(tpl.sentiment);
    setBody(tpl.body);
  };

  const handleDelete = (id: string) => {
    onChangeTemplates(templates.filter((t) => t.id !== id));
    if (editingId === id) resetForm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Custom host reply template library"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
      >
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2E6E3]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Host reply template library
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Save reusable local reply templates using{' '}
              <code className="font-mono text-[#1E5B4C]">{'{{guest}}'}</code>,{' '}
              <code className="font-mono text-[#1E5B4C]">{'{{listing}}'}</code>, and{' '}
              <code className="font-mono text-[#1E5B4C]">{'{{topic}}'}</code> placeholders.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          <form onSubmit={handleSubmit} className="space-y-3 bg-[#FAFBF9] border border-[#E2E6E3] rounded-xl p-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Template name (e.g. Check-in follow-up)"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
              />
              <select
                aria-label="Target sentiment"
                value={sentiment}
                onChange={(e) => setSentiment(e.target.value as SentimentCategory | 'any')}
                className="px-3 py-2 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
              >
                <option value="any">Any sentiment</option>
                <option value="positive">Positive</option>
                <option value="neutral">Neutral</option>
                <option value="negative">Negative</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Hi {{guest}}, thank you for reviewing {{listing}}. We noted your thoughts on {{topic}}…"
              className="w-full p-2.5 rounded-lg bg-white border border-[#E2E6E3] text-xs text-[#14231F] leading-relaxed"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {['{{guest}}', '{{listing}}', '{{topic}}'].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setBody((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token}`)}
                    className="px-2 py-0.5 rounded bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] font-mono text-[#1E5B4C] cursor-pointer"
                  >
                    + {token}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs text-[#64726D] hover:text-[#14231F] cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!name.trim() || !body.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
                >
                  {editingId ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {editingId ? 'Save changes' : 'Add template'}
                </button>
              </div>
            </div>
          </form>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#64726D]">
              Saved templates ({templates.length})
            </h3>
            {templates.length === 0 ? (
              <p className="text-xs text-[#64726D] py-4">
                No custom templates yet. Create one above to reuse in Reviews and the Triage queue.
              </p>
            ) : (
              <ul className="divide-y divide-[#ECEFED] border border-[#E2E6E3] rounded-lg overflow-hidden">
                {templates.map((tpl) => (
                  <li key={tpl.id} className="p-4 bg-white space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#14231F]">{tpl.name}</span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3] text-[#475550] capitalize">
                          {tpl.sentiment}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEdit(tpl)}
                          aria-label={`Edit ${tpl.name}`}
                          className="p-1 text-[#64726D] hover:text-[#1E5B4C] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tpl.id)}
                          aria-label={`Delete ${tpl.name}`}
                          className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#475550] leading-relaxed">{tpl.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E2E6E3] bg-[#FAFBF9] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

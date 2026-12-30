import React, { useState } from 'react';
import { X, Plus, Trash2, RotateCcw } from 'lucide-react';
import { TopicDefinition } from '../types';
import { DEFAULT_TOPIC_DEFINITIONS } from '../services/textAnalytics';

interface TopicManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  topics: TopicDefinition[];
  onSaveTopics: (next: TopicDefinition[]) => void;
}

export const TopicManagerModal: React.FC<TopicManagerModalProps> = ({
  isOpen,
  onClose,
  topics,
  onSaveTopics,
}) => {
  const [draft, setDraft] = useState<TopicDefinition[]>(topics);
  const [selectedKey, setSelectedKey] = useState<string>(topics[0]?.key ?? '');
  const [newTerm, setNewTerm] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicDesc, setNewTopicDesc] = useState('');
  const [newTopicTerms, setNewTopicTerms] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);

  // Sync draft when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setDraft(topics);
      setSelectedKey((prev) =>
        topics.some((t) => t.key === prev) ? prev : topics[0]?.key ?? ''
      );
      setAddingCustom(false);
    }
  }, [isOpen, topics]);

  if (!isOpen) return null;

  const activeTopic = draft.find((t) => t.key === selectedKey) ?? draft[0];

  const handleAddTerm = () => {
    if (!activeTopic) return;
    const cleaned = newTerm
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2);
    if (cleaned.length === 0) return;

    setDraft((prev) =>
      prev.map((t) => {
        if (t.key !== activeTopic.key) return t;
        const merged = Array.from(new Set([...t.terms, ...cleaned]));
        return { ...t, terms: merged };
      })
    );
    setNewTerm('');
  };

  const handleRemoveTerm = (termToRemove: string) => {
    if (!activeTopic) return;
    setDraft((prev) =>
      prev.map((t) =>
        t.key === activeTopic.key
          ? { ...t, terms: t.terms.filter((term) => term !== termToRemove) }
          : t
      )
    );
  };

  const handleCreateCustomTopic = () => {
    const label = newTopicName.trim();
    if (!label) return;
    const baseKey = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const key = draft.some((t) => t.key === baseKey) ? `${baseKey}_${Date.now()}` : baseKey || `topic_${Date.now()}`;
    const terms = newTopicTerms
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2);

    const created: TopicDefinition = {
      key,
      label,
      description: newTopicDesc.trim() || `Custom mentions matching ${label.toLowerCase()} terms`,
      terms: terms.length > 0 ? Array.from(new Set(terms)) : [label.toLowerCase()],
      isCustom: true,
    };

    setDraft((prev) => [...prev, created]);
    setSelectedKey(key);
    setNewTopicName('');
    setNewTopicDesc('');
    setNewTopicTerms('');
    setAddingCustom(false);
  };

  const handleDeleteTopic = (key: string) => {
    if (draft.length <= 1) return;
    const next = draft.filter((t) => t.key !== key);
    setDraft(next);
    if (selectedKey === key) setSelectedKey(next[0]?.key ?? '');
  };

  const handleSave = () => {
    onSaveTopics(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit topic definitions"
        className="bg-white border border-[#E2E6E3] rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col shadow-xl overflow-hidden"
      >
        <div className="p-6 pb-4 border-b border-[#E2E6E3] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Customize topic definitions
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Edit keyword lists or add custom topics like Wi-Fi, Parking, or Value. Changes update every chart and review tag live.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 min-h-[320px]">
          {/* Left topic list */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E2E6E3] bg-[#FAFBFA] p-4 space-y-1.5">
            {draft.map((topic) => {
              const isSelected = !addingCustom && activeTopic?.key === topic.key;
              return (
                <button
                  key={topic.key}
                  type="button"
                  onClick={() => {
                    setAddingCustom(false);
                    setSelectedKey(topic.key);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-white border border-[#CFE0D9] text-[#14231F] shadow-sm'
                      : 'text-[#475550] hover:bg-white/70 border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{topic.label}</p>
                    <p className="text-[11px] font-mono text-[#64726D]">
                      {topic.terms.length} terms{topic.isCustom ? ' · custom' : ''}
                    </p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setAddingCustom(true)}
              className={`w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-dashed transition-colors cursor-pointer ${
                addingCustom
                  ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                  : 'border-[#CBD3CE] text-[#475550] hover:border-[#1E5B4C] hover:text-[#1E5B4C]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              New custom topic
            </button>
          </div>

          {/* Right editor panel */}
          <div className="md:col-span-8 p-6 space-y-5">
            {addingCustom ? (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-[#14231F]">Create custom topic</h3>
                <div>
                  <label className="block text-xs font-medium text-[#14231F] mb-1">
                    Topic name
                  </label>
                  <input
                    type="text"
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="Parking, Wi-Fi, Value…"
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14231F] mb-1">
                    Short description
                  </label>
                  <input
                    type="text"
                    value={newTopicDesc}
                    onChange={(e) => setNewTopicDesc(e.target.value)}
                    placeholder="Street parking, garage access, and convenience"
                    className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14231F] mb-1">
                    Keywords (comma-separated)
                  </label>
                  <textarea
                    rows={3}
                    value={newTopicTerms}
                    onChange={(e) => setNewTopicTerms(e.target.value)}
                    placeholder="parking, garage, driveway, spot, street parking"
                    className="w-full p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs font-mono text-[#14231F]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!newTopicName.trim()}
                    onClick={handleCreateCustomTopic}
                    className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] text-white hover:bg-[#16463A] disabled:opacity-40 cursor-pointer"
                  >
                    Add topic
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingCustom(false)}
                    className="px-3 py-2 text-xs text-[#64726D] hover:text-[#14231F] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : activeTopic ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={activeTopic.label}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev.map((t) =>
                            t.key === activeTopic.key ? { ...t, label: e.target.value } : t
                          )
                        )
                      }
                      className="text-base font-semibold text-[#14231F] bg-transparent border-b border-transparent hover:border-[#E2E6E3] focus:border-[#1E5B4C] pb-0.5 w-full"
                    />
                    <input
                      type="text"
                      value={activeTopic.description}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev.map((t) =>
                            t.key === activeTopic.key
                              ? { ...t, description: e.target.value }
                              : t
                          )
                        )
                      }
                      className="text-xs text-[#64726D] bg-transparent border-b border-transparent hover:border-[#E2E6E3] focus:border-[#1E5B4C] pb-0.5 w-full"
                    />
                  </div>
                  {draft.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteTopic(activeTopic.key)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#BE123C] hover:bg-[#FFF1F2] cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {/* Add term input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTerm}
                    onChange={(e) => setNewTerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTerm();
                      }
                    }}
                    placeholder="Add keyword(s), comma-separated…"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F]"
                  />
                  <button
                    type="button"
                    onClick={handleAddTerm}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#14231F] text-white hover:bg-[#1E5B4C] cursor-pointer whitespace-nowrap"
                  >
                    Add term
                  </button>
                </div>

                {/* Term list */}
                <div className="flex flex-wrap gap-1.5 max-h-[220px] overflow-y-auto pt-1">
                  {activeTopic.terms.map((term) => (
                    <span
                      key={term}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-md bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] font-mono"
                    >
                      {term}
                      <button
                        type="button"
                        onClick={() => handleRemoveTerm(term)}
                        aria-label={`Remove ${term}`}
                        className="p-0.5 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E2E6E3] flex items-center justify-between gap-3 bg-[#FAFBFA]">
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_TOPIC_DEFINITIONS)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64726D] hover:text-[#14231F] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset defaults
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
            >
              Apply topics
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

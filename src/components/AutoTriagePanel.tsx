import React, { useMemo, useState } from 'react';
import { Bot, Play, Plus, Trash2 } from 'lucide-react';
import { AutoTriageRule, ReviewAnnotation, ReviewRecord, TopicDefinition, TriageWorkflowStatus } from '../types';
import { matchReviewsForAutoTriage } from '../services/revenueOpsEngine';

interface AutoTriagePanelProps {
  rules: AutoTriageRule[];
  reviews: ReviewRecord[];
  annotations: Record<string, ReviewAnnotation>;
  topicDefinitions: TopicDefinition[];
  customTags: string[];
  onChangeRules: (next: AutoTriageRule[]) => void;
  onRunAutoTriage: () => void;
}

export const AutoTriagePanel: React.FC<AutoTriagePanelProps> = ({
  rules,
  reviews,
  annotations,
  topicDefinitions,
  customTags,
  onChangeRules,
  onRunAutoTriage,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [maxCompound, setMaxCompound] = useState('-0.15');
  const [maxRating, setMaxRating] = useState('');
  const [topicKey, setTopicKey] = useState('');
  const [actionTag, setActionTag] = useState('Follow-up');
  const [actionStar, setActionStar] = useState(false);
  const [actionStatus, setActionStatus] = useState<TriageWorkflowStatus>('open');

  const pendingMatches = useMemo(
    () => matchReviewsForAutoTriage(reviews, rules, annotations),
    [reviews, rules, annotations]
  );

  const toggleRule = (id: string) => {
    onChangeRules(rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const deleteRule = (id: string) => {
    onChangeRules(rules.filter((r) => r.id !== id));
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const compNum = maxCompound !== '' ? Number(maxCompound) : undefined;
    const ratNum = maxRating !== '' ? Number(maxRating) : undefined;
    const next: AutoTriageRule = {
      id: `atr-${Date.now()}`,
      name: name.trim(),
      enabled: true,
      maxCompound: compNum !== undefined && !Number.isNaN(compNum) ? compNum : undefined,
      maxRating: ratNum !== undefined && !Number.isNaN(ratNum) ? ratNum : undefined,
      topicKey: topicKey || undefined,
      actionTag: actionTag || 'Follow-up',
      actionStar,
      actionStatus,
    };
    onChangeRules([...rules, next]);
    setName('');
    setFormOpen(false);
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Bot className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Auto-triage rules
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Automatically tag, star, or queue matching reviews into Triage with one click (supports Undo).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-xs font-medium text-[#14231F] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#1E5B4C]" />
            Add rule
          </button>
          <button
            type="button"
            disabled={pendingMatches.length === 0}
            onClick={onRunAutoTriage}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Apply to {pendingMatches.length} match{pendingMatches.length === 1 ? '' : 'es'}
          </button>
        </div>
      </div>

      {formOpen && (
        <form
          onSubmit={handleAddRule}
          className="rounded-lg border border-[#CFE0D9] bg-[#F4F8F6] p-4 space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rule name (e.g. Escalate check-in issues)"
              required
              className="sm:col-span-2 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            />
            <input
              type="number"
              step="0.05"
              min="-1"
              max="1"
              value={maxCompound}
              onChange={(e) => setMaxCompound(e.target.value)}
              placeholder="Max compound (optional)"
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            />
            <input
              type="number"
              step="1"
              min="1"
              max="5"
              value={maxRating}
              onChange={(e) => setMaxRating(e.target.value)}
              placeholder="Max ★ rating (optional)"
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
            <select
              value={topicKey}
              onChange={(e) => setTopicKey(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            >
              <option value="">Any topic</option>
              {topicDefinitions.map((t) => (
                <option key={t.key} value={t.key}>
                  Topic: {t.label}
                </option>
              ))}
            </select>
            <select
              value={actionTag}
              onChange={(e) => setActionTag(e.target.value)}
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            >
              {customTags.map((tag) => (
                <option key={tag} value={tag}>
                  Apply tag: {tag}
                </option>
              ))}
            </select>
            <select
              value={actionStatus}
              onChange={(e) => setActionStatus(e.target.value as TriageWorkflowStatus)}
              className="px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-[#14231F]"
            >
              <option value="open">Queue column: Open</option>
              <option value="working">Queue column: Working</option>
            </select>
            <label className="inline-flex items-center gap-2 text-[#14231F] cursor-pointer">
              <input
                type="checkbox"
                checked={actionStar}
                onChange={(e) => setActionStar(e.target.checked)}
                className="accent-[#1E5B4C]"
              />
              Also star review
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3 py-1 rounded text-[#475550] hover:text-[#14231F] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded bg-[#1E5B4C] text-white font-medium cursor-pointer"
            >
              Save rule
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {rules.map((rule) => {
          const conditions: string[] = [];
          if (rule.maxCompound !== undefined) conditions.push(`score ≤ ${rule.maxCompound}`);
          if (rule.maxRating !== undefined) conditions.push(`rating ≤ ${rule.maxRating}★`);
          if (rule.topicKey) conditions.push(`topic:${rule.topicKey}`);

          return (
            <div
              key={rule.id}
              className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                rule.enabled ? 'border-[#E2E6E3] bg-[#FAFBF9]' : 'border-[#ECEFED] bg-white opacity-60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <label className="inline-flex items-start gap-2 font-semibold text-[#14231F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={() => toggleRule(rule.id)}
                    className="mt-0.5 accent-[#1E5B4C]"
                  />
                  <span>{rule.name}</span>
                </label>
                <button
                  type="button"
                  onClick={() => deleteRule(rule.id)}
                  aria-label={`Delete rule ${rule.name}`}
                  className="text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="font-mono text-[11px] text-[#64726D]">
                If {conditions.join(' & ') || 'any review'} → {rule.actionTag}
                {rule.actionStar ? ' + Star' : ''} ({rule.actionStatus})
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

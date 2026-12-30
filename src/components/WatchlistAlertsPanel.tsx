import React, { useState } from 'react';
import { Bell, Plus, Trash2, CheckCircle2, AlertTriangle, Settings2 } from 'lucide-react';
import { AlertRule, AlertRuleMetric, TriggeredAlert } from '../types';

interface WatchlistAlertsPanelProps {
  rules: AlertRule[];
  triggeredAlerts: TriggeredAlert[];
  onChangeRules: (next: AlertRule[]) => void;
  onInspectAlert: (alert: TriggeredAlert) => void;
}

const METRIC_OPTIONS: Array<{ value: AlertRuleMetric; label: string; defaultComp: AlertRule['comparator']; defaultThreshold: number }> = [
  { value: 'listing_sentiment', label: 'Listing avg sentiment', defaultComp: 'lt', defaultThreshold: 0.25 },
  { value: 'neighborhood_sentiment', label: 'Neighborhood avg sentiment', defaultComp: 'lt', defaultThreshold: 0.2 },
  { value: 'listing_negative_pct', label: 'Listing negative %', defaultComp: 'gt', defaultThreshold: 25 },
  { value: 'listing_rating', label: 'Listing avg rating (★)', defaultComp: 'lt', defaultThreshold: 4.0 },
  { value: 'mismatch_count', label: 'Total mismatch count', defaultComp: 'gte', defaultThreshold: 3 },
];

export const WatchlistAlertsPanel: React.FC<WatchlistAlertsPanelProps> = ({
  rules,
  triggeredAlerts,
  onChangeRules,
  onInspectAlert,
}) => {
  const [showRules, setShowRules] = useState(false);
  const [name, setName] = useState('');
  const [metric, setMetric] = useState<AlertRuleMetric>('listing_sentiment');
  const [comparator, setComparator] = useState<AlertRule['comparator']>('lt');
  const [threshold, setThreshold] = useState<number>(0.25);

  const handleMetricChange = (nextMetric: AlertRuleMetric) => {
    setMetric(nextMetric);
    const meta = METRIC_OPTIONS.find((m) => m.value === nextMetric);
    if (meta) {
      setComparator(meta.defaultComp);
      setThreshold(meta.defaultThreshold);
    }
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const meta = METRIC_OPTIONS.find((m) => m.value === metric);
    const rule: AlertRule = {
      id: `rule-${Date.now()}`,
      name: name.trim() || meta?.label || 'Custom alert',
      metric,
      comparator,
      threshold: Number(threshold),
      enabled: true,
    };
    onChangeRules([rule, ...rules]);
    setName('');
  };

  const toggleRule = (id: string) => {
    onChangeRules(rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const deleteRule = (id: string) => {
    onChangeRules(rules.filter((r) => r.id !== id));
  };

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Bell className="w-4 h-4 text-[#1E5B4C] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F] leading-snug">
              Watchlist alerts
              {triggeredAlerts.length > 0 && (
                <span className="ml-2 font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] align-middle tabular-nums">
                  {triggeredAlerts.length} active
                </span>
              )}
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Custom local thresholds that flag low-sentiment listings, negative spikes, or rating mismatches.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAFBF9] border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer shrink-0 self-start sm:self-center"
        >
          <Settings2 className="w-3.5 h-3.5 text-[#1E5B4C]" />
          {showRules ? 'Hide rules' : `Manage rules (${rules.length})`}
        </button>
      </div>

      {showRules && (
        <div className="px-6 py-4 bg-[#FAFBF9] border-b border-[#E2E6E3] space-y-4">
          <form onSubmit={handleAddRule} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div className="sm:col-span-3">
              <label htmlFor="alert-name" className="block text-[11px] font-medium text-[#475550] mb-1">
                Rule name
              </label>
              <input
                id="alert-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Urgent dip"
                className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="alert-metric" className="block text-[11px] font-medium text-[#475550] mb-1">
                Metric
              </label>
              <select
                id="alert-metric"
                value={metric}
                onChange={(e) => handleMetricChange(e.target.value as AlertRuleMetric)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
              >
                {METRIC_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="alert-comp" className="block text-[11px] font-medium text-[#475550] mb-1">
                If
              </label>
              <select
                id="alert-comp"
                value={comparator}
                onChange={(e) => setComparator(e.target.value as AlertRule['comparator'])}
                className="w-full px-2 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-xs font-mono text-[#14231F]"
              >
                <option value="lt">&lt;</option>
                <option value="gt">&gt;</option>
                <option value="gte">≥</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="alert-threshold" className="block text-[11px] font-medium text-[#475550] mb-1">
                Threshold
              </label>
              <input
                id="alert-threshold"
                type="number"
                step={metric.includes('pct') || metric === 'mismatch_count' ? 1 : 0.05}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-xs font-mono text-[#14231F]"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add rule
              </button>
            </div>
          </form>

          {rules.length > 0 && (
            <ul className="divide-y divide-[#ECEFED] bg-white border border-[#E2E6E3] rounded-lg overflow-hidden">
              {rules.map((r) => (
                <li key={r.id} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={r.enabled}
                      onChange={() => toggleRule(r.id)}
                      className="accent-[#1E5B4C] cursor-pointer"
                    />
                    <span className={`font-medium truncate ${r.enabled ? 'text-[#14231F]' : 'text-[#9FAEA7] line-through'}`}>
                      {r.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#64726D] shrink-0">
                      ({r.metric.replace('_', ' ')} {r.comparator === 'lt' ? '<' : r.comparator === 'gt' ? '>' : '≥'} {r.threshold})
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteRule(r.id)}
                    aria-label={`Delete rule ${r.name}`}
                    className="p-1 text-[#64726D] hover:text-[#BE123C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {triggeredAlerts.length === 0 ? (
        <div className="px-6 py-5 flex items-center gap-2.5 text-xs text-[#15803D]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>All enabled watchlist rules are passing on the current filtered view.</span>
        </div>
      ) : (
        <div className="divide-y divide-[#ECEFED]">
          {triggeredAlerts.slice(0, 8).map((alert, idx) => (
            <button
              key={`${alert.ruleId}-${alert.subjectId}-${idx}`}
              type="button"
              onClick={() => onInspectAlert(alert)}
              className="w-full px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left hover:bg-[#FAFBFA] transition-colors cursor-pointer"
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 text-[#BE123C] shrink-0 mt-0.5 sm:mt-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#14231F] truncate">
                    {alert.subjectLabel}
                    <span className="ml-2 font-normal text-[#64726D]">· {alert.ruleName}</span>
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-medium text-[#BE123C] shrink-0 tabular-nums">
                {alert.message}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

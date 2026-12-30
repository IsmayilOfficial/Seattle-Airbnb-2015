import React, { useMemo, useState } from 'react';
import { Layers, ArrowRight, CheckCircle2, Clock, CircleDot, StickyNote, ClipboardList, Check } from 'lucide-react';
import { ClusterStatus, ClusterStatusEntry, ComplaintCluster } from '../types';
import { buildClusterWorkOrderText } from '../services/simulatorAndUrgencyEngine';

interface ComplaintClustersProps {
  clusters: ComplaintCluster[];
  clusterStatuses: Record<string, ClusterStatusEntry>;
  listingTitleMap?: Record<string, string>;
  onUpdateClusterStatus: (clusterId: string, status: ClusterStatus, note?: string) => void;
  onSelectCluster: (cluster: ComplaintCluster) => void;
  onCopiedWorkOrder?: (cluster: ComplaintCluster) => void;
}

const STATUS_META: Record<
  ClusterStatus,
  { label: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  open: {
    label: 'Open',
    badgeClass: 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]',
    Icon: CircleDot,
  },
  in_progress: {
    label: 'In progress',
    badgeClass: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
    Icon: Clock,
  },
  fixed: {
    label: 'Fixed',
    badgeClass: 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]',
    Icon: CheckCircle2,
  },
};

export const ComplaintClusters: React.FC<ComplaintClustersProps> = ({
  clusters,
  clusterStatuses,
  listingTitleMap = {},
  onUpdateClusterStatus,
  onSelectCluster,
  onCopiedWorkOrder,
}) => {
  const [filter, setFilter] = useState<'all' | ClusterStatus>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyWorkOrder = (cluster: ComplaintCluster) => {
    const text = buildClusterWorkOrderText(cluster, listingTitleMap);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(cluster.id);
    window.setTimeout(() => setCopiedId(null), 1800);
    onCopiedWorkOrder?.(cluster);
  };

  const counts = useMemo(() => {
    const res = { open: 0, in_progress: 0, fixed: 0 };
    for (const c of clusters) {
      const st = clusterStatuses[c.id]?.status ?? 'open';
      res[st] += 1;
    }
    return res;
  }, [clusters, clusterStatuses]);

  const visibleClusters = useMemo(() => {
    if (filter === 'all') return clusters;
    return clusters.filter((c) => (clusterStatuses[c.id]?.status ?? 'open') === filter);
  }, [clusters, clusterStatuses, filter]);

  if (clusters.length === 0) {
    return (
      <section className="bg-white border border-[#E2E6E3] rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#14231F]">
          Recurring complaint clusters
        </h2>
        <p className="text-xs text-[#64726D] mt-1">
          No negative or critical reviews are present in the current filter view to group into clusters.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Layers className="w-4 h-4 text-[#BE123C] shrink-0 mt-1" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14231F]">
              Recurring complaint clusters
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Track recurring friction themes from Open to Fixed with local resolution notes.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-[#EAECE9] shrink-0">
          {([
            { key: 'all', label: `All (${clusters.length})` },
            { key: 'open', label: `Open (${counts.open})` },
            { key: 'in_progress', label: `In progress (${counts.in_progress})` },
            { key: 'fixed', label: `Fixed (${counts.fixed})` },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                filter === tab.key
                  ? 'bg-white text-[#14231F] shadow-sm'
                  : 'text-[#475550] hover:text-[#14231F]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleClusters.length === 0 ? (
        <p className="text-xs text-[#64726D] py-4">
          No clusters currently marked as <strong className="capitalize">{filter.replace('_', ' ')}</strong>.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visibleClusters.slice(0, 8).map((cluster) => {
            const entry = clusterStatuses[cluster.id];
            const status: ClusterStatus = entry?.status ?? 'open';
            const meta = STATUS_META[status];
            const isEditingNote = editingNoteId === cluster.id;

            return (
              <div
                key={cluster.id}
                className={`rounded-lg border p-4 transition-colors space-y-2.5 flex flex-col ${
                  status === 'fixed'
                    ? 'border-[#CFE0D9] bg-[#F7FBF8]'
                    : status === 'in_progress'
                    ? 'border-[#FDE68A] bg-[#FFFEFA]'
                    : 'border-[#E2E6E3] bg-[#FAFBF9]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-[#14231F] leading-snug">
                    {cluster.label}
                  </p>
                  <span className="font-mono text-[11px] font-semibold text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                    {cluster.count} ({cluster.shareOfCriticalPct}%)
                  </span>
                </div>

                {/* Status controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['open', 'in_progress', 'fixed'] as ClusterStatus[]).map((st) => {
                    const sm = STATUS_META[st];
                    const StIcon = sm.Icon;
                    const active = status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateClusterStatus(cluster.id, st, entry?.note)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer transition-colors ${
                          active
                            ? sm.badgeClass
                            : 'bg-white border-[#E2E6E3] text-[#64726D] hover:text-[#14231F]'
                        }`}
                      >
                        <StIcon className="w-3 h-3" />
                        {sm.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(isEditingNote ? null : cluster.id);
                      setNoteDraft(entry?.note ?? '');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-[#64726D] hover:text-[#1E5B4C] cursor-pointer ml-auto"
                    title="Add or edit action note"
                  >
                    <StickyNote className="w-3 h-3" />
                    {entry?.note ? 'Edit note' : 'Add note'}
                  </button>
                </div>

                {isEditingNote ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          onUpdateClusterStatus(cluster.id, status, noteDraft.trim());
                          setEditingNoteId(null);
                        }
                        if (e.key === 'Escape') setEditingNoteId(null);
                      }}
                      placeholder="e.g. Installed white noise machines on Floor 2…"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-white border border-[#1E5B4C] text-xs text-[#14231F]"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateClusterStatus(cluster.id, status, noteDraft.trim());
                        setEditingNoteId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium bg-[#1E5B4C] text-white cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  entry?.note && (
                    <p className="text-[11px] text-[#1E5B4C] bg-[#EBF3F0] border border-[#CFE0D9] rounded px-2.5 py-1.5">
                      {entry.note}
                    </p>
                  )
                )}

                <p className="text-xs text-[#475550] leading-relaxed line-clamp-2 flex-1">
                  “{cluster.sampleComment}”
                </p>

                <div className="pt-2 border-t border-[#ECEFED] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[#64726D] tabular-nums">
                    Mean {cluster.avgCompound > 0 ? `+${cluster.avgCompound.toFixed(2)}` : cluster.avgCompound.toFixed(2)}
                    {entry?.updatedAt ? ` · ${meta.label}` : ''}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleCopyWorkOrder(cluster)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-[#475550] hover:text-[#1E5B4C] font-medium cursor-pointer"
                      title="Copy cleaner or maintenance work order"
                    >
                      {copiedId === cluster.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803D]" />
                          <span className="text-[#15803D]">Copied order</span>
                        </>
                      ) : (
                        <>
                          <ClipboardList className="w-3 h-3" />
                          <span>Copy work order</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCluster(cluster)}
                      className="inline-flex items-center gap-1 font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                    >
                      Filter reviews <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

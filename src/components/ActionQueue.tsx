import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleDot,
  Download,
  Star,
  StickyNote,
  MessageSquareText,
  Copy,
  Check,
  AlertTriangle,
  Settings2,
  Clock,
  LayoutList,
  Columns3,
  Timer,
  Send,
  UserCheck,
  History,
  Plus,
  Printer,
  Sparkles,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  CustomReplyTemplate,
  HandoffLogEntry,
  MismatchReview,
  ReviewAnnotation,
  ReviewRecord,
  TopicDefinition,
  TriageWorkflowStatus,
} from '../types';
import {
  generateHostReplyDraft,
  renderCustomReplyTemplate,
  ReplyTone,
} from '../services/replyTemplates';
import { analyzeReplyDraft } from '../services/replyQuality';
import { computeFollowUpAgingDays } from '../services/forecastEngine';
import { computeResponseSlaMetrics } from '../services/portfolioEngine';

type QueueFilter = 'open' | 'followup' | 'starred' | 'mismatches' | 'resolved';

interface QueueItem {
  review: ReviewRecord;
  isFollowUp: boolean;
  isResolved: boolean;
  isStarred: boolean;
  isMismatch: boolean;
  mismatchType?: MismatchReview['mismatchType'];
  tags: string[];
  note: string;
  agingDays: number | null;
  workflowStatus: TriageWorkflowStatus;
  repliedAt?: string;
  assignee?: string;
  handoffLog: HandoffLogEntry[];
}

interface ActionQueueProps {
  reviews: ReviewRecord[];
  mismatches: MismatchReview[];
  annotations: Record<string, ReviewAnnotation>;
  listingTitleMap: Record<string, string>;
  topicDefinitions: TopicDefinition[];
  customTemplates: CustomReplyTemplate[];
  coHostRoster?: string[];
  slaTargetDays?: number;
  onChangeSlaTargetDays?: (days: number) => void;
  onUpdateAnnotation: (reviewId: string | number, patch: Partial<ReviewAnnotation>) => void;
  onOpenTemplates: () => void;
  onOpenDispatchSheet?: () => void;
  onJumpToReviews: (listingId?: string) => void;
}

const DEFAULT_ROSTER = ['Alex (Host)', 'Maya (Co-host)', 'Sam (Cleaner)', 'Jordan (Maintenance)'];

export const ActionQueue: React.FC<ActionQueueProps> = ({
  reviews,
  mismatches,
  annotations,
  listingTitleMap,
  topicDefinitions,
  customTemplates,
  coHostRoster = DEFAULT_ROSTER,
  slaTargetDays = 3,
  onChangeSlaTargetDays,
  onUpdateAnnotation,
  onOpenTemplates,
  onOpenDispatchSheet,
  onJumpToReviews,
}) => {
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('open');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [draggedId, setDraggedId] = useState<string | number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TriageWorkflowStatus | null>(null);
  const [openNoteId, setOpenNoteId] = useState<string | number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [openReplyId, setOpenReplyId] = useState<string | number | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [openLogId, setOpenLogId] = useState<string | number | null>(null);
  const [handoffDraft, setHandoffDraft] = useState('');

  const slaSummary = useMemo(
    () => computeResponseSlaMetrics(reviews, annotations, slaTargetDays),
    [reviews, annotations, slaTargetDays]
  );

  const topicLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of topicDefinitions) map[t.key] = t.label;
    return map;
  }, [topicDefinitions]);

  const mismatchMap = useMemo(() => {
    const map = new Map<string | number, MismatchReview>();
    for (const m of mismatches) map.set(m.review.id, m);
    return map;
  }, [mismatches]);

  const allItems = useMemo<QueueItem[]>(() => {
    const items: QueueItem[] = [];
    for (const review of reviews) {
      const ann = annotations[String(review.id)] ?? {};
      const tags = ann.tags ?? [];
      const isFollowUp = tags.includes('Follow-up');
      const isResolved = tags.includes('Resolved');
      const isStarred = Boolean(ann.starred);
      const mismatch = mismatchMap.get(review.id);
      const isMismatch = Boolean(mismatch);

      if (isFollowUp || isResolved || isStarred || isMismatch || ann.workflowStatus === 'working') {
        const workflowStatus: TriageWorkflowStatus =
          isResolved || ann.workflowStatus === 'resolved'
            ? 'resolved'
            : ann.workflowStatus === 'working'
            ? 'working'
            : 'open';
        items.push({
          review,
          isFollowUp,
          isResolved,
          isStarred,
          isMismatch,
          mismatchType: mismatch?.mismatchType,
          tags,
          note: ann.note ?? '',
          agingDays: computeFollowUpAgingDays(review, ann),
          workflowStatus,
          repliedAt: ann.repliedAt,
          assignee: ann.assignee,
          handoffLog: ann.handoffLog ?? [],
        });
      }
    }

    return items.sort((a, b) => {
      const aWeight =
        (a.isFollowUp && !a.isResolved ? 4 : 0) +
        (a.isStarred ? 2 : 0) +
        (a.isMismatch ? 1 : 0);
      const bWeight =
        (b.isFollowUp && !b.isResolved ? 4 : 0) +
        (b.isStarred ? 2 : 0) +
        (b.isMismatch ? 1 : 0);
      if (bWeight !== aWeight) return bWeight - aWeight;
      if (a.agingDays !== null && b.agingDays !== null && b.agingDays !== a.agingDays) {
        return b.agingDays - a.agingDays;
      }
      return a.review.compound - b.review.compound;
    });
  }, [reviews, annotations, mismatchMap]);

  const counts = useMemo(
    () => ({
      open: allItems.filter((i) => !i.isResolved && (i.isFollowUp || i.isStarred || i.isMismatch)).length,
      followup: allItems.filter((i) => i.isFollowUp && !i.isResolved).length,
      starred: allItems.filter((i) => i.isStarred).length,
      mismatches: allItems.filter((i) => i.isMismatch).length,
      resolved: allItems.filter((i) => i.isResolved).length,
    }),
    [allItems]
  );

  const workloadStats = useMemo(() => {
    const names = Array.from(
      new Set([
        ...coHostRoster,
        ...allItems.map((i) => i.assignee).filter((x): x is string => Boolean(x)),
      ])
    );
    const activeItems = allItems.filter((i) => !i.isResolved);
    const rows = names.map((name) => {
      const assigned = activeItems.filter((i) => i.assignee === name);
      const working = assigned.filter((i) => i.workflowStatus === 'working').length;
      const overdue = assigned.filter(
        (i) => !i.repliedAt && i.agingDays !== null && i.agingDays > slaTargetDays
      ).length;
      return { name, total: assigned.length, working, overdue };
    });
    const unassignedCount = activeItems.filter((i) => !i.assignee).length;
    const maxTotal = Math.max(1, unassignedCount, ...rows.map((r) => r.total));
    return { rows, unassignedCount, maxTotal, totalActive: activeItems.length };
  }, [allItems, coHostRoster, slaTargetDays]);

  const matchesAssignee = (item: QueueItem) => {
    if (assigneeFilter === 'all') return true;
    if (assigneeFilter === '__unassigned__') return !item.assignee;
    return item.assignee === assigneeFilter;
  };

  const visibleItems = useMemo(() => {
    let base: QueueItem[];
    switch (queueFilter) {
      case 'followup':
        base = allItems.filter((i) => i.isFollowUp && !i.isResolved);
        break;
      case 'starred':
        base = allItems.filter((i) => i.isStarred);
        break;
      case 'mismatches':
        base = allItems.filter((i) => i.isMismatch);
        break;
      case 'resolved':
        base = allItems.filter((i) => i.isResolved);
        break;
      default:
        base = allItems.filter((i) => !i.isResolved);
        break;
    }
    base = base.filter((item) => {
      if (assigneeFilter === 'all') return true;
      if (assigneeFilter === '__unassigned__') return !item.assignee;
      return item.assignee === assigneeFilter;
    });
    if (overdueOnly) {
      return base.filter(
        (i) => !i.isResolved && !i.repliedAt && i.agingDays !== null && i.agingDays > slaTargetDays
      );
    }
    return base;
  }, [allItems, queueFilter, assigneeFilter, overdueOnly, slaTargetDays]);

  const getDraftForItem = (item: QueueItem): string => {
    const key = String(item.review.id);
    if (replyDrafts[key] !== undefined) return replyDrafts[key];
    const listingTitle = listingTitleMap[item.review.listingId] ?? item.review.listingId;
    const tone: ReplyTone =
      item.review.sentiment === 'negative' || item.mismatchType === 'rating_low_text_high'
        ? 'recovery'
        : 'warm';
    return generateHostReplyDraft({ review: item.review, listingTitle, tone });
  };

  const applyTemplate = (item: QueueItem, templateKey: string) => {
    const key = String(item.review.id);
    const listingTitle = listingTitleMap[item.review.listingId] ?? item.review.listingId;
    setSelectedTemplateKey((prev) => ({ ...prev, [key]: templateKey }));

    if (templateKey.startsWith('builtin:')) {
      const tone = templateKey.replace('builtin:', '') as ReplyTone;
      setReplyDrafts((prev) => ({
        ...prev,
        [key]: generateHostReplyDraft({ review: item.review, listingTitle, tone }),
      }));
    } else if (templateKey.startsWith('custom:')) {
      const tplId = templateKey.replace('custom:', '');
      const tpl = customTemplates.find((t) => t.id === tplId);
      if (tpl) {
        setReplyDrafts((prev) => ({
          ...prev,
          [key]: renderCustomReplyTemplate(tpl.body, item.review, listingTitle),
        }));
      }
    }
  };

  const nowStamp = () => new Date().toISOString().slice(0, 16).replace('T', ' ');

  const appendHandoffEntry = (
    item: QueueItem,
    action: string,
    actor?: string,
    extraPatch?: Partial<ReviewAnnotation>
  ) => {
    const entry: HandoffLogEntry = {
      at: nowStamp(),
      actor: actor || item.assignee || 'Host',
      action,
    };
    onUpdateAnnotation(item.review.id, {
      ...extraPatch,
      handoffLog: [entry, ...item.handoffLog].slice(0, 20),
    });
  };

  const handleSetWorkflowStatus = (item: QueueItem, status: TriageWorkflowStatus) => {
    let nextTags = [...item.tags];
    if (status === 'resolved') {
      nextTags = nextTags.filter((t) => t !== 'Follow-up');
      if (!nextTags.includes('Resolved')) nextTags.push('Resolved');
    } else if (status === 'working') {
      nextTags = nextTags.filter((t) => t !== 'Resolved');
      if (!nextTags.includes('Follow-up')) nextTags.push('Follow-up');
    } else {
      nextTags = nextTags.filter((t) => t !== 'Resolved');
    }
    appendHandoffEntry(
      item,
      status === 'resolved'
        ? 'Marked resolved'
        : status === 'working'
        ? 'Moved to Working'
        : 'Moved to Open',
      undefined,
      { tags: nextTags, workflowStatus: status }
    );
  };

  const handleChangeAssignee = (item: QueueItem, nextAssignee: string) => {
    const clean = nextAssignee.trim() || undefined;
    appendHandoffEntry(
      item,
      clean ? `Assigned to ${clean}` : 'Cleared assignee',
      clean ?? 'Host',
      { assignee: clean }
    );
  };

  const handleMarkResolved = (item: QueueItem) => handleSetWorkflowStatus(item, 'resolved');

  const handleReopen = (item: QueueItem) => handleSetWorkflowStatus(item, 'open');

  const handleToggleReplied = (item: QueueItem) => {
    const nextDate = item.repliedAt ? undefined : new Date().toISOString().slice(0, 10);
    appendHandoffEntry(
      item,
      nextDate ? `Logged guest reply (${nextDate})` : 'Cleared reply log',
      undefined,
      { repliedAt: nextDate }
    );
  };

  const handleExportQueueCSV = () => {
    const headers = [
      'id',
      'listing_id',
      'listing_title',
      'date',
      'rating',
      'sentiment',
      'compound',
      'queue_reasons',
      'assignee',
      'tags',
      'starred',
      'topics',
      'comment',
      'analyst_note',
      'handoff_count',
      'reply_draft',
    ];

    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

    const rows = visibleItems.map((item) => {
      const r = item.review;
      const reasons: string[] = [];
      if (item.isFollowUp && !item.isResolved) reasons.push('Follow-up');
      if (item.isStarred) reasons.push('Starred');
      if (item.isMismatch) {
        reasons.push(
          item.mismatchType === 'rating_high_text_low'
            ? 'Mismatch (high rating, low text)'
            : 'Mismatch (low rating, high text)'
        );
      }
      if (item.isResolved) reasons.push('Resolved');
      const draft = getDraftForItem(item);

      return [
        r.id,
        escape(r.listingId),
        escape(listingTitleMap[r.listingId] ?? r.listingId),
        r.date ?? '',
        r.rating ?? '',
        r.sentiment,
        r.compound.toFixed(4),
        escape(reasons.join('; ')),
        escape(item.assignee ?? ''),
        escape(item.tags.join('; ')),
        item.isStarred ? 'yes' : 'no',
        escape(r.topics.map((k) => topicLabelMap[k] ?? k).join('; ')),
        escape(r.comment),
        escape(item.note),
        item.handoffLog.length,
        escape(draft),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seattle_stays_action_queue_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filterButtons: Array<{ key: QueueFilter; label: string; count: number }> = [
    { key: 'open', label: 'All open', count: counts.open },
    { key: 'followup', label: 'Follow-up', count: counts.followup },
    { key: 'starred', label: 'Starred', count: counts.starred },
    { key: 'mismatches', label: 'Mismatches', count: counts.mismatches },
    { key: 'resolved', label: 'Resolved', count: counts.resolved },
  ];

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl overflow-hidden">
      <div className="p-6 pb-4 border-b border-[#E2E6E3] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#14231F]">
            Triage action queue
          </h1>
          <p className="text-xs text-[#64726D] mt-0.5 max-w-[68ch]">
            Consolidates reviews tagged <strong className="text-[#14231F]">Follow-up</strong>, starred items, and rating-vs-text mismatches. Export the queue with analyst notes and drafted host replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenDispatchSheet && (
            <button
              type="button"
              onClick={onOpenDispatchSheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#1E5B4C]" />
              Cleaner dispatch sheet
            </button>
          )}
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#1E5B4C]" />
            Reply templates ({customTemplates.length})
          </button>

          <button
            type="button"
            onClick={handleExportQueueCSV}
            disabled={visibleItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export queue CSV
          </button>
        </div>
      </div>

      {/* Due-today follow-up digest banner */}
      <div
        className={`px-6 py-3 border-b border-[#E2E6E3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
          slaSummary.overdueCount > 0
            ? 'bg-[#FFF1F2] text-[#9F1239]'
            : counts.followup > 0
            ? 'bg-[#FFFBEB] text-[#92400E]'
            : 'bg-[#ECFDF3] text-[#15803D]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong className="font-semibold">Due-today digest:</strong>{' '}
            {slaSummary.overdueCount > 0
              ? `${slaSummary.overdueCount} pending item${slaSummary.overdueCount === 1 ? '' : 's'} exceeded your ${slaTargetDays}-day reply SLA`
              : `No overdue replies past your ${slaTargetDays}-day target`}
            {' · '}
            {counts.followup} open Follow-up{counts.followup === 1 ? '' : 's'} · {slaSummary.byStatus.working} in progress.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {slaSummary.overdueCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setQueueFilter('open');
                setOverdueOnly((v) => !v);
              }}
              className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${
                overdueOnly
                  ? 'bg-[#BE123C] border-[#BE123C] text-white'
                  : 'bg-white border-[#FECDD3] text-[#BE123C] hover:bg-[#FFF5F6]'
              }`}
            >
              {overdueOnly ? 'Show all open' : `Filter overdue (${slaSummary.overdueCount})`}
            </button>
          )}
          {counts.followup > 0 && (
            <button
              type="button"
              onClick={() => {
                setViewMode('list');
                setOverdueOnly(false);
                setQueueFilter('followup');
              }}
              className="px-2.5 py-1 rounded-md border border-[#E2E6E3] bg-white hover:border-[#1E5B4C] text-[11px] font-medium text-[#14231F] cursor-pointer"
            >
              Focus Follow-ups ({counts.followup})
            </button>
          )}
        </div>
      </div>

      {/* Response SLA KPI strip */}
      <div className="px-6 py-3.5 border-b border-[#E2E6E3] bg-[#F6F7F5] grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-[#E2E6E3] rounded-lg px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64726D] inline-flex items-center gap-1">
            <Timer className="w-3 h-3 text-[#1E5B4C]" />
            Avg reply time
          </p>
          <p className="font-mono text-lg font-semibold text-[#14231F] mt-0.5 tabular-nums">
            {slaSummary.avgResponseDays !== null ? `${slaSummary.avgResponseDays}d` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6E3] rounded-lg px-3 py-2.5">
          <div className="flex items-center justify-between gap-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64726D]">
              {slaTargetDays}-day reply SLA
            </p>
            {onChangeSlaTargetDays && (
              <select
                aria-label="Reply SLA target days"
                value={slaTargetDays}
                onChange={(e) => onChangeSlaTargetDays(Number(e.target.value))}
                className="text-[10px] font-mono bg-[#F6F7F5] border border-[#E2E6E3] rounded px-1 py-0.5 text-[#14231F] cursor-pointer"
              >
                {[1, 2, 3, 5, 7, 14].map((d) => (
                  <option key={d} value={d}>
                    Target: {d}d
                  </option>
                ))}
              </select>
            )}
          </div>
          <p
            className={`font-mono text-lg font-semibold mt-0.5 tabular-nums ${
              slaSummary.onTimePct === null
                ? 'text-[#14231F]'
                : slaSummary.onTimePct >= 80
                ? 'text-[#15803D]'
                : 'text-[#B45309]'
            }`}
          >
            {slaSummary.onTimePct !== null ? `${slaSummary.onTimePct}%` : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6E3] rounded-lg px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64726D]">
            Replied / pending
          </p>
          <p className="font-mono text-lg font-semibold text-[#14231F] mt-0.5 tabular-nums">
            {slaSummary.repliedCount} / {slaSummary.pendingCount}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6E3] rounded-lg px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#64726D]">
            Overdue (&gt;{slaTargetDays}d)
          </p>
          <p
            className={`font-mono text-lg font-semibold mt-0.5 tabular-nums ${
              slaSummary.overdueCount > 0 ? 'text-[#BE123C]' : 'text-[#15803D]'
            }`}
          >
            {slaSummary.overdueCount}
          </p>
        </div>
      </div>

      {/* Co-host & Cleaner Workload Balance + Owner Filter Chips */}
      <div className="px-6 py-3.5 border-b border-[#E2E6E3] bg-white space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#14231F]">
            <Users className="w-3.5 h-3.5 text-[#1E5B4C]" />
            <span>Co-host &amp; cleaner workload balance</span>
            <span className="font-normal text-[#64726D]">
              ({workloadStats.totalActive} active items)
            </span>
          </div>
          {assigneeFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setAssigneeFilter('all')}
              className="text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
            >
              Show all owners
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() =>
              setAssigneeFilter((prev) => (prev === '__unassigned__' ? 'all' : '__unassigned__'))
            }
            className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
              assigneeFilter === '__unassigned__'
                ? 'bg-[#FFFBEB] border-[#F59E0B]'
                : 'bg-[#FAFBF9] border-[#E2E6E3] hover:border-[#1E5B4C]'
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#14231F]">Unassigned</span>
              <span className="font-mono font-semibold text-[#B45309]">
                {workloadStats.unassignedCount}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E8ECE9] mt-1.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D97706]"
                style={{
                  width: `${Math.round(
                    (workloadStats.unassignedCount / workloadStats.maxTotal) * 100
                  )}%`,
                }}
              />
            </div>
          </button>

          {workloadStats.rows.map((row) => {
            const active = assigneeFilter === row.name;
            return (
              <button
                key={row.name}
                type="button"
                onClick={() => setAssigneeFilter(active ? 'all' : row.name)}
                className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EBF3F0] border-[#1E5B4C]'
                    : 'bg-[#FAFBF9] border-[#E2E6E3] hover:border-[#1E5B4C]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-[#14231F] truncate">{row.name}</span>
                  <span className="font-mono font-semibold text-[#1E5B4C] shrink-0">
                    {row.total}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E8ECE9] mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.overdue > 0 ? 'bg-[#BE123C]' : 'bg-[#1E5B4C]'
                    }`}
                    style={{
                      width: `${Math.round((row.total / workloadStats.maxTotal) * 100)}%`,
                    }}
                  />
                </div>
                <p className="text-[10px] text-[#64726D] mt-1 font-mono">
                  {row.working} working · {row.overdue} overdue
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter pills & List/Kanban view toggle */}
      <div className="px-6 py-3.5 bg-[#FAFBFA] border-b border-[#E2E6E3] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {viewMode === 'list' &&
            filterButtons.map((btn) => {
              const active = queueFilter === btn.key && !overdueOnly;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => {
                    setOverdueOnly(false);
                    setQueueFilter(btn.key);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#1E5B4C] border-[#1E5B4C] text-white'
                      : 'bg-white border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C] hover:text-[#14231F]'
                  }`}
                >
                  {btn.label}
                  <span
                    className={`font-mono text-[11px] ${
                      active ? 'text-white/85' : 'text-[#64726D]'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          {viewMode === 'kanban' && (
            <span className="text-xs text-[#64726D]">
              Drag cards between <strong className="text-[#14231F]">Open</strong>,{' '}
              <strong className="text-[#14231F]">Working</strong>, and{' '}
              <strong className="text-[#14231F]">Resolved</strong> columns.
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#EAECE9] border border-[#E2E6E3]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                viewMode === 'list' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                viewMode === 'kanban' ? 'bg-white text-[#14231F] shadow-sm' : 'text-[#475550]'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Kanban
            </button>
          </div>
          <button
            type="button"
            onClick={() => onJumpToReviews()}
            className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer hidden sm:inline"
          >
            Browse all reviews →
          </button>
        </div>
      </div>

      {/* Kanban board view */}
      {viewMode === 'kanban' ? (
        <div className="p-4 sm:p-6 bg-[#F6F7F5] grid grid-cols-1 md:grid-cols-3 gap-4">
          {([
            { key: 'open', title: 'Open', accent: 'border-t-[#B45309]' },
            { key: 'working', title: 'Working', accent: 'border-t-[#1E5B4C]' },
            { key: 'resolved', title: 'Resolved', accent: 'border-t-[#15803D]' },
          ] as Array<{ key: TriageWorkflowStatus; title: string; accent: string }>).map((col) => {
            const colItems = allItems.filter(
              (i) => i.workflowStatus === col.key && matchesAssignee(i)
            );
            const isOver = dragOverCol === col.key;
            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverCol !== col.key) setDragOverCol(col.key);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  const found = allItems.find((i) => String(i.review.id) === String(draggedId));
                  if (found) handleSetWorkflowStatus(found, col.key);
                  setDraggedId(null);
                }}
                className={`rounded-xl border border-[#E2E6E3] border-t-4 ${col.accent} bg-white/80 p-3 min-h-[260px] flex flex-col gap-2.5 transition-colors ${
                  isOver ? 'ring-2 ring-[#1E5B4C] bg-[#EBF3F0]/50' : ''
                }`}
              >
                <div className="flex items-center justify-between px-1 pb-1 border-b border-[#ECEFED]">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#14231F]">
                    {col.title}
                  </h3>
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#EAECE9] text-[#475550]">
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p className="text-[11px] text-[#64726D] text-center py-8">
                    Drop cards here
                  </p>
                ) : (
                  colItems.map((item) => {
                    const listingTitle = listingTitleMap[item.review.listingId] ?? item.review.listingId;
                    return (
                      <div
                        key={item.review.id}
                        draggable
                        onDragStart={() => setDraggedId(item.review.id)}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverCol(null);
                        }}
                        className="rounded-lg border border-[#E2E6E3] bg-white p-3 space-y-2 shadow-xs cursor-grab active:cursor-grabbing hover:border-[#1E5B4C] transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#14231F] leading-snug">
                            {listingTitle}
                          </span>
                          <span
                            className={`font-mono text-[10px] font-semibold shrink-0 ${
                              item.review.compound >= 0.2
                                ? 'text-[#15803D]'
                                : item.review.compound <= -0.2
                                ? 'text-[#BE123C]'
                                : 'text-[#B45309]'
                            }`}
                          >
                            {item.review.compound >= 0 ? '+' : ''}
                            {item.review.compound.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-[#475550] line-clamp-3 leading-relaxed">
                          {item.review.comment}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="w-3 h-3 text-[#64726D] shrink-0" />
                          <select
                            aria-label="Assign co-host or cleaner"
                            value={item.assignee ?? ''}
                            onChange={(e) => handleChangeAssignee(item, e.target.value)}
                            className="flex-1 text-[10px] px-1.5 py-0.5 rounded bg-[#FAFBF9] border border-[#E2E6E3] text-[#14231F] cursor-pointer"
                          >
                            <option value="">Unassigned</option>
                            {Array.from(
                              new Set(
                                item.assignee ? [...coHostRoster, item.assignee] : coHostRoster
                              )
                            ).map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#ECEFED]">
                          <div className="flex items-center gap-1">
                            {item.agingDays !== null && !item.isResolved && (
                              <span
                                className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                                  item.agingDays >= 7
                                    ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                                    : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                }`}
                              >
                                {item.agingDays}d
                              </span>
                            )}
                            {item.repliedAt && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D]">
                                Replied
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleReplied(item)}
                              className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C] cursor-pointer"
                            >
                              {item.repliedAt ? 'Undo reply' : 'Mark replied'}
                            </button>
                            {col.key !== 'working' && (
                              <button
                                type="button"
                                onClick={() => handleSetWorkflowStatus(item, 'working')}
                                className="text-[10px] font-medium px-1.5 py-0.5 rounded border border-[#CFE0D9] bg-[#EBF3F0] text-[#1E5B4C] cursor-pointer"
                              >
                                Working
                              </button>
                            )}
                            {col.key !== 'resolved' && (
                              <button
                                type="button"
                                onClick={() => handleSetWorkflowStatus(item, 'resolved')}
                                className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#1E5B4C] text-white cursor-pointer"
                              >
                                Done
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
      /* Queue list */
      <div className="divide-y divide-[#ECEFED]">
        {visibleItems.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto mb-2.5 opacity-80" />
            <p className="text-sm font-medium text-[#14231F]">
              {queueFilter === 'resolved'
                ? 'No resolved items yet'
                : 'Queue is clear for this filter'}
            </p>
            <p className="text-xs text-[#64726D] mt-1 max-w-md mx-auto">
              Star reviews or tag them Follow-up in Review Explorer (press <kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">5</kbd>, then use <kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">J</kbd>/<kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">K</kbd>/<kbd className="font-mono px-1 py-0.5 bg-[#F6F7F5] border border-[#E2E6E3] rounded">X</kbd>) to populate this action list.
            </p>
          </div>
        ) : (
          visibleItems.map((item) => {
            const { review } = item;
            const rKey = String(review.id);
            const listingTitle = listingTitleMap[review.listingId] ?? review.listingId;
            const isNoteOpen = openNoteId === review.id;
            const isReplyOpen = openReplyId === review.id;
            const currentDraft = getDraftForItem(item);
            const scoreText =
              review.compound > 0
                ? `+${review.compound.toFixed(3)}`
                : review.compound.toFixed(3);
            const sentimentColor =
              review.sentiment === 'positive'
                ? 'text-[#15803D]'
                : review.sentiment === 'negative'
                ? 'text-[#BE123C]'
                : 'text-[#B45309]';

            return (
              <article key={review.id} className="px-6 py-4 hover:bg-[#FAFBFA] transition-colors">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    {/* Metadata + reason badges */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onJumpToReviews(review.listingId)}
                        className="font-semibold text-[#14231F] hover:text-[#1E5B4C] cursor-pointer"
                      >
                        {listingTitle}
                      </button>
                      {review.reviewerName && (
                        <span className="text-[#64726D]">· {review.reviewerName}</span>
                      )}
                      {review.date && (
                        <span className="font-mono text-[#64726D]">· {review.date}</span>
                      )}
                      {typeof review.rating === 'number' && (
                        <span className="font-mono text-[#14231F]">
                          · {review.rating.toFixed(1)}★
                        </span>
                      )}
                      <span className={`font-mono font-semibold tabular-nums ${sentimentColor}`}>
                        · {review.sentiment} {scoreText}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {item.isFollowUp && !item.isResolved && (
                        <>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] font-medium">
                            <CircleDot className="w-3 h-3" />
                            Follow-up
                          </span>
                          {item.agingDays !== null && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono font-semibold ${
                                item.agingDays > slaTargetDays * 2
                                  ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]'
                                  : item.agingDays > slaTargetDays
                                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                                  : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#64726D]'
                              }`}
                              title={`Elapsed time since follow-up was flagged (SLA target: ${slaTargetDays}d)`}
                            >
                              <Clock className="w-3 h-3" />
                              {item.agingDays === 0
                                ? 'Today'
                                : item.agingDays > slaTargetDays
                                ? `${item.agingDays}d overdue`
                                : `${item.agingDays}d open`}
                            </span>
                          )}
                        </>
                      )}
                      {item.isResolved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Resolved
                        </span>
                      )}
                      {item.isStarred && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7]/60 border border-[#FCD34D] text-[#92400E] font-medium">
                          <Star className="w-3 h-3 fill-[#F59E0B] text-[#D97706]" />
                          Starred
                        </span>
                      )}
                      {item.isMismatch && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          {item.mismatchType === 'rating_high_text_low'
                            ? 'High stars, critical text'
                            : 'Low stars, praise text'}
                        </span>
                      )}
                      {review.topics.map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3] text-[#475550]"
                        >
                          {topicLabelMap[k] ?? k}
                        </span>
                      ))}
                    </div>

                    <p className="text-sm text-[#14231F] leading-relaxed max-w-[78ch]">
                      {review.comment}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#475550]">
                        <UserCheck className="w-3.5 h-3.5 text-[#1E5B4C]" />
                        <span className="font-medium">Owner:</span>
                        <select
                          value={item.assignee ?? ''}
                          onChange={(e) => handleChangeAssignee(item, e.target.value)}
                          className="px-2 py-1 rounded-md bg-white border border-[#E2E6E3] text-[11px] text-[#14231F] cursor-pointer"
                        >
                          <option value="">Unassigned</option>
                          {Array.from(
                            new Set(
                              item.assignee ? [...coHostRoster, item.assignee] : coHostRoster
                            )
                          ).map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenLogId(openLogId === review.id ? null : review.id);
                          setHandoffDraft('');
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                          openLogId === review.id
                            ? 'bg-[#EBF3F0] border-[#1E5B4C] text-[#1E5B4C]'
                            : 'bg-[#FAFBF9] border-[#E2E6E3] text-[#475550] hover:border-[#1E5B4C]'
                        }`}
                      >
                        <History className="w-3 h-3" />
                        Handoff log ({item.handoffLog.length})
                      </button>
                    </div>

                    {openLogId === review.id && (
                      <div className="space-y-2 p-3 rounded-lg bg-[#FAFBF9] border border-[#E2E6E3] max-w-[78ch]">
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const clean = handoffDraft.trim();
                            if (!clean) return;
                            appendHandoffEntry(item, clean, item.assignee || 'Host');
                            setHandoffDraft('');
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={handoffDraft}
                            onChange={(e) => setHandoffDraft(e.target.value)}
                            placeholder={`Log handoff step as ${item.assignee || 'Host'} (e.g. Dispatched cleaner)…`}
                            className="flex-1 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Log
                          </button>
                        </form>
                        {item.handoffLog.length === 0 ? (
                          <p className="text-[11px] text-[#64726D]">
                            No handoff activity recorded yet. Changes to assignee, status, or manual logs appear here with timestamps.
                          </p>
                        ) : (
                          <ul className="space-y-1 max-h-36 overflow-y-auto text-[11px]">
                            {item.handoffLog.map((entry, idx) => (
                              <li
                                key={`${entry.at}-${idx}`}
                                className="flex flex-wrap items-baseline justify-between gap-2 px-2 py-1 rounded bg-white border border-[#ECEFED]"
                              >
                                <span className="text-[#14231F]">
                                  <strong className="font-semibold text-[#1E5B4C]">
                                    {entry.actor}:
                                  </strong>{' '}
                                  {entry.action}
                                </span>
                                <span className="font-mono text-[10px] text-[#64726D]">
                                  {entry.at}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {item.note && !isNoteOpen && (
                      <p className="text-xs text-[#475550] bg-[#FAFBF9] border border-[#E2E6E3] rounded-md px-3 py-1.5 max-w-[78ch]">
                        <span className="font-semibold text-[#14231F]">Note:</span> {item.note}
                      </p>
                    )}

                    {/* Note Editor */}
                    {isNoteOpen && (
                      <div className="space-y-2 p-3 rounded-lg bg-[#FAFBF9] border border-[#CFE0D9] max-w-[78ch]">
                        <textarea
                          rows={2}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Analyst triage note (included in queue CSV export)…"
                          className="w-full p-2 rounded-md bg-white border border-[#E2E6E3] text-xs text-[#14231F]"
                        />
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateAnnotation(review.id, { note: noteDraft.trim() });
                              setOpenNoteId(null);
                            }}
                            className="px-3 py-1 rounded bg-[#1E5B4C] text-white font-medium cursor-pointer"
                          >
                            Save note
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenNoteId(null)}
                            className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Reply Draft Editor */}
                    {isReplyOpen && (
                      <div className="space-y-2.5 p-3.5 rounded-lg bg-[#F4F7F6] border border-[#CFE0D9] max-w-[78ch]">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <label className="font-semibold text-[#14231F] inline-flex items-center gap-2">
                            Reply draft
                            <select
                              value={selectedTemplateKey[rKey] ?? 'builtin:warm'}
                              onChange={(e) => applyTemplate(item, e.target.value)}
                              className="px-2 py-1 rounded bg-white border border-[#DCE4E1] text-xs font-normal text-[#14231F] cursor-pointer"
                            >
                              <optgroup label="Built-in tones">
                                <option value="builtin:warm">Warm</option>
                                <option value="builtin:concise">Concise</option>
                                <option value="builtin:recovery">Recovery</option>
                              </optgroup>
                              {customTemplates.length > 0 && (
                                <optgroup label="Custom templates">
                                  {customTemplates.map((tpl) => (
                                    <option key={tpl.id} value={`custom:${tpl.id}`}>
                                      {tpl.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>
                          </label>

                          <button
                            type="button"
                            onClick={onOpenTemplates}
                            className="text-[11px] font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                          >
                            Manage templates
                          </button>
                        </div>

                        <textarea
                          rows={4}
                          value={currentDraft}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rKey]: e.target.value }))
                          }
                          className="w-full p-2.5 rounded-md bg-white border border-[#DCE4E1] text-xs text-[#14231F] leading-relaxed"
                        />

                        {(() => {
                          const qc = analyzeReplyDraft(currentDraft, review);
                          const badgeCls =
                            qc.verdict === 'Strong'
                              ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D]'
                              : qc.verdict === 'Good'
                              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                              : 'bg-[#FFF1F2] border-[#FECDD3] text-[#BE123C]';
                          return (
                            <div className="rounded-lg bg-white border border-[#DCE4E1] p-2.5 space-y-1.5 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-[#14231F]">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#1E5B4C]" />
                                  Pre-send tone &amp; empathy check
                                </span>
                                <div className="flex items-center gap-2 font-mono">
                                  <span className="text-[#64726D]">{qc.wordCount}w</span>
                                  <span className="text-[#64726D]">
                                    VADER {qc.replyCompound >= 0 ? `+${qc.replyCompound.toFixed(2)}` : qc.replyCompound.toFixed(2)}
                                  </span>
                                  <span className={`px-1.5 py-0.5 rounded border font-semibold ${badgeCls}`}>
                                    {qc.score}/100 · {qc.verdict}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                                <span className={qc.hasEmpathy ? 'text-[#15803D]' : 'text-[#B45309]'}>
                                  {qc.hasEmpathy ? '✓ Empathy' : '○ Missing empathy'}
                                </span>
                                <span className={qc.hasActionPlan ? 'text-[#15803D]' : 'text-[#64726D]'}>
                                  {qc.hasActionPlan ? '✓ Action detail' : '○ Action detail'}
                                </span>
                                <span className={qc.hasSignOff ? 'text-[#15803D]' : 'text-[#64726D]'}>
                                  {qc.hasSignOff ? '✓ Sign-off' : '○ Sign-off'}
                                </span>
                                {!qc.hasEmpathy && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplyDrafts((prev) => ({
                                        ...prev,
                                        [rKey]: `Thank you for sharing this feedback—we sincerely appreciate you letting us know. ${currentDraft}`,
                                      }))
                                    }
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#EBF3F0] text-[#1E5B4C] font-semibold cursor-pointer"
                                  >
                                    <Sparkles className="w-2.5 h-2.5" />
                                    Add empathy opener
                                  </button>
                                )}
                              </div>

                              {qc.defensivePhrases.length > 0 && (
                                <p className="text-[#BE123C] font-medium">
                                  Warning: {qc.defensivePhrases.join(' · ')}
                                </p>
                              )}
                              {qc.tips.length > 0 && qc.verdict !== 'Strong' && (
                                <p className="text-[#64726D]">Tip: {qc.tips[0]}</p>
                              )}
                            </div>
                          );
                        })()}

                        <div className="flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setOpenReplyId(null)}
                            className="text-[#64726D] hover:text-[#14231F] cursor-pointer"
                          >
                            Close
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (navigator.clipboard?.writeText) {
                                navigator.clipboard.writeText(currentDraft).catch(() => {});
                              }
                              setCopiedId(review.id);
                              window.setTimeout(() => setCopiedId(null), 1800);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E5B4C] hover:bg-[#16463A] text-white font-medium cursor-pointer"
                          >
                            {copiedId === review.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Copied reply
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy reply
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Quick action column */}
                  <div className="flex flex-wrap md:flex-col items-stretch md:items-end gap-1.5 shrink-0">
                    {item.isResolved ? (
                      <button
                        type="button"
                        onClick={() => handleReopen(item)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#14231F] cursor-pointer whitespace-nowrap"
                      >
                        Reopen Follow-up
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarkResolved(item)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EBF3F0] hover:bg-[#DCE9E4] border border-[#CFE0D9] text-[#1E5B4C] cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark resolved
                      </button>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (isNoteOpen) setOpenNoteId(null);
                          else {
                            setOpenNoteId(review.id);
                            setNoteDraft(item.note);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] cursor-pointer"
                      >
                        <StickyNote className="w-3 h-3" />
                        {item.note ? 'Edit note' : 'Note'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setOpenReplyId(isReplyOpen ? null : review.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs bg-white border border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550] cursor-pointer"
                      >
                        <MessageSquareText className="w-3 h-3" />
                        Reply
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleReplied(item)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                          item.repliedAt
                            ? 'bg-[#ECFDF3] border-[#BBF7D0] text-[#15803D] font-medium'
                            : 'bg-white border-[#E2E6E3] hover:border-[#1E5B4C] text-[#475550]'
                        }`}
                        title={item.repliedAt ? `Replied on ${item.repliedAt}` : 'Log reply date for SLA'}
                      >
                        <Send className="w-3 h-3" />
                        {item.repliedAt ? 'Replied' : 'Mark replied'}
                      </button>

                      {item.isStarred && (
                        <button
                          type="button"
                          onClick={() => onUpdateAnnotation(review.id, { starred: false })}
                          title="Remove star"
                          aria-label="Unstar review"
                          className="p-1.5 rounded-lg bg-white border border-[#E2E6E3] hover:border-[#BE123C] text-[#D97706] hover:text-[#BE123C] cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 fill-[#F59E0B]" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
      )}
    </section>
  );
};

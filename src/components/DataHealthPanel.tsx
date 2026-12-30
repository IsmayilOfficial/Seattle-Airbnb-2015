import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ArrowUpRight } from 'lucide-react';
import { DataHealthIssue } from '../types';

interface DataHealthPanelProps {
  issues: DataHealthIssue[];
  totalReviews: number;
  suppressedDuplicateCount?: number;
  onInspectIssue?: (issue: DataHealthIssue) => void;
  onDeduplicate?: () => void;
  onRestoreSuppressed?: () => void;
}

export const DataHealthPanel: React.FC<DataHealthPanelProps> = ({
  issues,
  totalReviews,
  suppressedDuplicateCount = 0,
  onInspectIssue,
  onDeduplicate,
  onRestoreSuppressed,
}) => {
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const okCount = issues.filter((i) => i.severity === 'ok').length;

  const statusHeadline =
    warningCount > 0
      ? `${warningCount} warning${warningCount === 1 ? '' : 's'} detected`
      : infoCount > 0
      ? `${infoCount} note${infoCount === 1 ? '' : 's'} · ${okCount} clean checks`
      : 'All data health checks clean';

  const statusTone =
    warningCount > 0
      ? 'text-[#BE123C]'
      : infoCount > 0
      ? 'text-[#B45309]'
      : 'text-[#15803D]';

  return (
    <section className="bg-white border border-[#E2E6E3] rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Dataset health audit
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Automated integrity checks across {totalReviews} active reviews for duplicates, missing fields, short notes, and extreme outliers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {suppressedDuplicateCount > 0 && onRestoreSuppressed && (
            <button
              type="button"
              onClick={onRestoreSuppressed}
              className="text-xs font-medium text-[#1E5B4C] hover:underline whitespace-nowrap cursor-pointer"
            >
              Restore {suppressedDuplicateCount} removed duplicate{suppressedDuplicateCount === 1 ? '' : 's'}
            </button>
          )}
          <span className={`text-xs font-semibold font-mono whitespace-nowrap ${statusTone}`}>
            {statusHeadline}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {issues.map((issue) => {
          const isOk = issue.severity === 'ok';
          const isWarn = issue.severity === 'warning';
          const pct =
            totalReviews > 0 ? Math.round((issue.count / totalReviews) * 1000) / 10 : 0;

          const Icon = isOk ? CheckCircle2 : isWarn ? AlertTriangle : Info;
          const iconColor = isOk
            ? 'text-[#15803D]'
            : isWarn
            ? 'text-[#BE123C]'
            : 'text-[#D97706]';

          const borderTone = isOk
            ? 'border-[#E2E6E3] bg-[#FAFBF9]'
            : isWarn
            ? 'border-[#F3CBD2] bg-[#FFF8F9]'
            : 'border-[#E2E6E3] bg-white';

          const canInspect =
            Boolean(onInspectIssue) &&
            issue.count > 0 &&
            (issue.id === 'extreme_outliers' ||
              issue.id === 'duplicates' ||
              issue.id === 'short_reviews');

          const canDedupe = issue.id === 'duplicates' && issue.count > 0 && Boolean(onDeduplicate);

          return (
            <div
              key={issue.id}
              className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 ${borderTone}`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                  <span className="font-mono text-lg font-semibold text-[#14231F] tabular-nums leading-none">
                    {issue.count}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#14231F] leading-snug">
                  {issue.label}
                </p>
                <p className="text-[11px] text-[#64726D] leading-relaxed">
                  {issue.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-[#ECEFED] text-[11px]">
                <span className="font-mono text-[#64726D] tabular-nums">
                  {pct}% of set
                </span>
                <div className="flex items-center gap-2">
                  {canDedupe && (
                    <button
                      type="button"
                      onClick={() => onDeduplicate?.()}
                      className="font-semibold text-[#BE123C] hover:underline cursor-pointer"
                    >
                      Deduplicate
                    </button>
                  )}
                  {canInspect && (
                    <button
                      type="button"
                      onClick={() => onInspectIssue?.(issue)}
                      className="inline-flex items-center gap-0.5 font-medium text-[#1E5B4C] hover:underline cursor-pointer"
                    >
                      Inspect
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

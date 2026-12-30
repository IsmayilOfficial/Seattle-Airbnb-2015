import React, { useMemo, useState } from 'react';
import { Check, Download, FileSpreadsheet, X } from 'lucide-react';
import { ReviewAnnotation, ReviewRecord, TopicDefinition } from '../types';

export type CsvColumnKey =
  | 'id'
  | 'date'
  | 'listing_id'
  | 'listing_name'
  | 'neighbourhood'
  | 'reviewer_name'
  | 'rating'
  | 'compound'
  | 'category'
  | 'topics'
  | 'starred'
  | 'tags'
  | 'follow_up_since'
  | 'note'
  | 'comments';

interface ColumnDef {
  key: CsvColumnKey;
  label: string;
  defaultOn: boolean;
}

const ALL_COLUMNS: ColumnDef[] = [
  { key: 'id', label: 'Review ID', defaultOn: true },
  { key: 'date', label: 'Date', defaultOn: true },
  { key: 'listing_id', label: 'Listing ID', defaultOn: false },
  { key: 'listing_name', label: 'Listing name', defaultOn: true },
  { key: 'neighbourhood', label: 'Neighborhood', defaultOn: true },
  { key: 'reviewer_name', label: 'Reviewer', defaultOn: true },
  { key: 'rating', label: 'Rating', defaultOn: true },
  { key: 'compound', label: 'Sentiment score', defaultOn: true },
  { key: 'category', label: 'Sentiment label', defaultOn: true },
  { key: 'topics', label: 'Topics', defaultOn: true },
  { key: 'starred', label: 'Starred', defaultOn: false },
  { key: 'tags', label: 'Triage tags', defaultOn: true },
  { key: 'follow_up_since', label: 'Follow-up since', defaultOn: false },
  { key: 'note', label: 'Analyst note', defaultOn: true },
  { key: 'comments', label: 'Review text', defaultOn: true },
];

type SortOption = 'date_desc' | 'date_asc' | 'compound_asc' | 'compound_desc' | 'rating_asc';

interface CsvExportWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  reviews: ReviewRecord[];
  listingTitleMap: Record<string, string>;
  topicDefinitions: TopicDefinition[];
  annotations: Record<string, ReviewAnnotation>;
  onExported?: (rowCount: number, columnCount: number) => void;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const CsvExportWizardModal: React.FC<CsvExportWizardModalProps> = ({
  isOpen,
  onClose,
  reviews,
  listingTitleMap,
  topicDefinitions,
  annotations,
  onExported,
}) => {
  const [selectedCols, setSelectedCols] = useState<Set<CsvColumnKey>>(
    () => new Set(ALL_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key)),
  );
  const [sortBy, setSortBy] = useState<SortOption>('date_desc');
  const [onlyAnnotated, setOnlyAnnotated] = useState(false);

  const topicLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of topicDefinitions) map.set(t.key, t.label);
    return map;
  }, [topicDefinitions]);

  const orderedCols = useMemo(
    () => ALL_COLUMNS.filter((c) => selectedCols.has(c.key)),
    [selectedCols],
  );

  const preparedRows = useMemo(() => {
    const base = onlyAnnotated
      ? reviews.filter((r) => {
          const a = annotations[String(r.id)];
          return Boolean(
            a && (a.starred || (a.tags && a.tags.length > 0) || a.note?.trim())
          );
        })
      : reviews;

    return [...base].sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return (a.date ?? '').localeCompare(b.date ?? '');
        case 'compound_asc':
          return a.compound - b.compound;
        case 'compound_desc':
          return b.compound - a.compound;
        case 'rating_asc':
          return (a.rating ?? 99) - (b.rating ?? 99);
        case 'date_desc':
        default:
          return (b.date ?? '').localeCompare(a.date ?? '');
      }
    });
  }, [reviews, annotations, sortBy, onlyAnnotated]);

  const getCellValue = (review: ReviewRecord, key: CsvColumnKey): string => {
    const ann = annotations[String(review.id)];
    switch (key) {
      case 'id':
        return String(review.id);
      case 'date':
        return review.date ?? '';
      case 'listing_id':
        return review.listingId;
      case 'listing_name':
        return listingTitleMap[review.listingId] ?? review.listingId;
      case 'neighbourhood':
        return review.neighborhood ?? '';
      case 'reviewer_name':
        return review.reviewerName ?? '';
      case 'rating':
        return review.rating != null ? String(review.rating) : '';
      case 'compound':
        return review.compound.toFixed(3);
      case 'category':
        return review.sentiment;
      case 'topics':
        return review.topics.map((tid) => topicLabelMap.get(tid) ?? tid).join('; ');
      case 'starred':
        return ann?.starred ? 'Yes' : 'No';
      case 'tags':
        return (ann?.tags ?? []).join('; ');
      case 'follow_up_since':
        return ann?.followUpSince ?? '';
      case 'note':
        return ann?.note ?? '';
      case 'comments':
        return review.comment ?? '';
      default:
        return '';
    }
  };

  if (!isOpen) return null;

  const toggleCol = (key: CsvColumnKey) => {
    setSelectedCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size === 1) return prev;
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const selectAll = () => setSelectedCols(new Set(ALL_COLUMNS.map((c) => c.key)));
  const selectDefault = () =>
    setSelectedCols(new Set(ALL_COLUMNS.filter((c) => c.defaultOn).map((c) => c.key)));

  const handleDownload = () => {
    const headerLine = orderedCols.map((c) => escapeCsvCell(c.key)).join(',');
    const dataLines = preparedRows.map((row) =>
      orderedCols.map((c) => escapeCsvCell(getCellValue(row, c.key))).join(','),
    );
    const csv = [headerLine, ...dataLines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `seattle-stays-export-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onExported?.(preparedRows.length, orderedCols.length);
    onClose();
  };

  const previewRows = preparedRows.slice(0, 3);
  const previewCols = orderedCols.slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231F]/40 p-4 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-[#E2E6E3] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E6E3] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBF3F0] text-[#1E5B4C]">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-medium text-[#14231F] leading-tight">
                Custom CSV Export Wizard
              </h2>
              <p className="text-xs text-[#64726D]">
                Choose columns, sort order, and scope from the current filtered view
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export wizard"
            className="rounded-lg p-1.5 text-[#64726D] hover:bg-[#EAECE9] hover:text-[#14231F] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 max-h-[75vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64726D]">
              Columns ({orderedCols.length} of {ALL_COLUMNS.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectDefault}
                className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
              >
                Reset default
              </button>
              <span className="text-[#CBD2CE]">·</span>
              <button
                type="button"
                onClick={selectAll}
                className="text-xs font-medium text-[#1E5B4C] hover:underline cursor-pointer"
              >
                Select all
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ALL_COLUMNS.map((col) => {
              const checked = selectedCols.has(col.key);
              return (
                <button
                  key={col.key}
                  type="button"
                  onClick={() => toggleCol(col.key)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#1E5B4C] bg-[#EBF3F0] text-[#14231F]'
                      : 'border-[#E2E6E3] bg-white text-[#475550] hover:bg-[#FAFBF9]'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-[#1E5B4C] bg-[#1E5B4C] text-white'
                        : 'border-[#CBD2CE] bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate">{col.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64726D]">
                Row sort order
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full rounded-lg border border-[#E2E6E3] bg-white px-3 py-2 text-xs text-[#14231F] focus:border-[#1E5B4C] focus:outline-none"
              >
                <option value="date_desc">Newest date first</option>
                <option value="date_asc">Oldest date first</option>
                <option value="compound_asc">Lowest sentiment first</option>
                <option value="compound_desc">Highest sentiment first</option>
                <option value="rating_asc">Lowest star rating first</option>
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] px-3 py-2 text-xs font-medium text-[#14231F]">
                <span>Only starred, tagged, or noted reviews</span>
                <input
                  type="checkbox"
                  checked={onlyAnnotated}
                  onChange={(e) => setOnlyAnnotated(e.target.checked)}
                  className="h-4 w-4 accent-[#1E5B4C]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#64726D]">
              <span className="font-semibold uppercase tracking-[0.08em]">
                Live preview (first 3 rows)
              </span>
              <span className="font-mono">
                {preparedRows.length} rows ready
                {orderedCols.length > previewCols.length
                  ? ` · showing ${previewCols.length} of ${orderedCols.length} cols`
                  : ''}
              </span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#E2E6E3]">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#E2E6E3] bg-[#FAFBF9] text-[#475550]">
                  <tr>
                    {previewCols.map((col) => (
                      <th key={col.key} className="whitespace-nowrap px-2.5 py-2 font-semibold">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEFED] bg-white">
                  {previewRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={previewCols.length}
                        className="px-3 py-4 text-center text-[#64726D]"
                      >
                        No reviews match the current export scope.
                      </td>
                    </tr>
                  ) : (
                    previewRows.map((row) => (
                      <tr key={String(row.id)}>
                        {previewCols.map((col) => {
                          const val = getCellValue(row, col.key);
                          return (
                            <td
                              key={col.key}
                              className="max-w-[180px] truncate px-2.5 py-2 text-[#14231F] font-mono"
                              title={val}
                            >
                              {val || '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#E2E6E3] bg-[#FAFBF9] px-5 py-3.5">
          <p className="text-xs text-[#64726D] font-mono">
            {preparedRows.length} rows × {orderedCols.length} columns
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2E6E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#475550] hover:bg-[#EAECE9] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={preparedRows.length === 0}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E5B4C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#17483C] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

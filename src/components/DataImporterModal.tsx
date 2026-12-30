import React, { useMemo, useState } from 'react';
import { X, Upload, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { ListingMeta, RawReviewRecord } from '../types';

interface DataImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportReviews: (
    rows: RawReviewRecord[],
    name: string,
    listingMeta?: Record<string, ListingMeta>
  ) => void;
  hasLocalData: boolean;
  onClearLocalData: () => void;
}

/**
 * RFC-style CSV parser that safely handles quoted fields containing commas,
 * escaped double quotes, and embedded line breaks.
 */
function parseCsvMatrix(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

interface ColumnMapping {
  comment: number;
  listingId: number;
  rating: number;
  date: number;
  reviewerName: number;
  neighborhood: number;
  nightlyPrice: number;
}

function autoDetectMapping(headers: string[], sampleRows: string[][] = []): ColumnMapping {
  const lower = headers.map((h) => h.toLowerCase().trim());

  const findScored = (exact: string[], partial: string[], exclude: number[] = []) => {
    let bestIdx = -1;
    let bestScore = 0;
    lower.forEach((h, i) => {
      if (exclude.includes(i)) return;
      let score = 0;
      if (exact.some((e) => h === e)) score = 10;
      else if (partial.some((p) => h.includes(p))) score = 5;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    });
    return bestIdx;
  };

  let comment = findScored(
    ['comment', 'comments', 'review', 'review_text', 'text', 'body', 'feedback'],
    ['comment', 'review', 'text', 'body', 'feedback', 'message', 'note']
  );
  // Fallback: pick column with longest average text length
  if (comment < 0 && sampleRows.length > 0) {
    let longestAvg = 0;
    headers.forEach((_, colIdx) => {
      const avgLen =
        sampleRows.slice(0, 10).reduce((s, row) => s + (row[colIdx]?.length ?? 0), 0) /
        Math.max(1, Math.min(10, sampleRows.length));
      if (avgLen > longestAvg && avgLen >= 18) {
        longestAvg = avgLen;
        comment = colIdx;
      }
    });
  }
  const used: number[] = comment >= 0 ? [comment] : [];

  const listingId = findScored(
    ['listing_id', 'listing', 'property_id', 'unit_id', 'listing_name'],
    ['listing', 'property', 'video', 'unit', 'room_id', 'id'],
    used
  );
  if (listingId >= 0) used.push(listingId);

  let rating = findScored(['rating', 'stars', 'star_rating', 'score'], ['rating', 'star', 'score'], used);
  if (rating < 0 && sampleRows.length > 0) {
    const sample = sampleRows.slice(0, 10);
    const matchedIdx = headers.findIndex((_, colIdx) => {
      if (used.includes(colIdx)) return false;
      const vals = sample.map((r) => Number(r[colIdx])).filter((n) => !Number.isNaN(n));
      return vals.length >= Math.max(2, sample.length * 0.6) && vals.every((n) => n >= 1 && n <= 5);
    });
    if (matchedIdx >= 0) rating = matchedIdx;
  }
  if (rating >= 0) used.push(rating);

  let date = findScored(['date', 'review_date', 'created_at', 'timestamp'], ['date', 'time', 'created', 'month'], used);
  if (date < 0 && sampleRows.length > 0) {
    const sample = sampleRows.slice(0, 10);
    const isoLike = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/;
    const matchedIdx = headers.findIndex((_, colIdx) => {
      if (used.includes(colIdx)) return false;
      const hits = sample.filter((r) => isoLike.test(r[colIdx]?.trim() ?? '')).length;
      return hits >= Math.max(2, sample.length * 0.6);
    });
    if (matchedIdx >= 0) date = matchedIdx;
  }
  if (date >= 0) used.push(date);

  const reviewerName = findScored(
    ['reviewer_name', 'reviewer', 'guest_name', 'guest', 'author'],
    ['reviewer', 'guest', 'author', 'user', 'name'],
    used
  );
  if (reviewerName >= 0) used.push(reviewerName);

  const neighborhood = findScored(
    ['neighborhood', 'neighbourhood', 'area', 'district'],
    ['neighborhood', 'neighbourhood', 'area', 'district', 'city'],
    used
  );
  if (neighborhood >= 0) used.push(neighborhood);

  const nightlyPrice = findScored(
    ['price', 'nightly_price', 'rate', 'nightly_rate'],
    ['price', 'rate', 'nightly', 'cost'],
    used
  );

  return {
    comment: comment >= 0 ? comment : lower.length > 1 ? 1 : 0,
    listingId,
    rating,
    date,
    reviewerName,
    neighborhood,
    nightlyPrice,
  };
}

export const DataImporterModal: React.FC<DataImporterModalProps> = ({
  isOpen,
  onClose,
  onImportReviews,
  hasLocalData,
  onClearLocalData,
}) => {
  const [step, setStep] = useState<'input' | 'map'>('input');
  const [csvText, setCsvText] = useState('');
  const [datasetName, setDatasetName] = useState('Custom Reviews');
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    comment: 0,
    listingId: -1,
    rating: -1,
    date: -1,
    reviewerName: -1,
    neighborhood: -1,
    nightlyPrice: -1,
  });
  const [error, setError] = useState<string | null>(null);

  const previewRows = useMemo(() => parsedRows.slice(0, 5), [parsedRows]);

  const validRowCount = useMemo(() => {
    if (mapping.comment < 0) return 0;
    return parsedRows.filter((r) => Boolean(r[mapping.comment]?.trim())).length;
  }, [parsedRows, mapping.comment]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setStep('input');
    setError(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDatasetName(file.name.replace(/\.[^/.]+$/, ''));
    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvText(String(event.target?.result ?? ''));
      setError(null);
    };
    reader.readAsText(file);
  };

  const handleParseToStep2 = () => {
    setError(null);
    const matrix = parseCsvMatrix(csvText);
    if (matrix.length < 2) {
      setError('CSV needs a header row and at least one data row.');
      return;
    }
    const headers = matrix[0].map((h, i) => h || `Column ${i + 1}`);
    const body = matrix.slice(1);
    setParsedHeaders(headers);
    setParsedRows(body);
    setMapping(autoDetectMapping(headers, body));
    setStep('map');
  };

  const handleConfirmImport = () => {
    setError(null);
    if (mapping.comment < 0) {
      setError('Select which column contains the review text.');
      return;
    }

    const rows: RawReviewRecord[] = [];
    const metaMap: Record<string, ListingMeta> = {};

    parsedRows.forEach((cols, idx) => {
      const comment = cols[mapping.comment]?.trim() ?? '';
      if (!comment) return;

      const listingId =
        mapping.listingId >= 0 && cols[mapping.listingId]?.trim()
          ? cols[mapping.listingId].trim()
          : `LISTING-${idx + 1}`;
      const rawRating =
        mapping.rating >= 0 ? Number(cols[mapping.rating]?.replace(/[^0-9.]/g, '')) : NaN;
      const rating =
        !Number.isNaN(rawRating) && rawRating > 0 && rawRating <= 5
          ? rawRating
          : undefined;
      const date = mapping.date >= 0 ? cols[mapping.date]?.trim() || undefined : undefined;
      const reviewerName =
        mapping.reviewerName >= 0 ? cols[mapping.reviewerName]?.trim() || undefined : undefined;
      const neighborhood =
        mapping.neighborhood >= 0 ? cols[mapping.neighborhood]?.trim() || undefined : undefined;
      const rawPrice =
        mapping.nightlyPrice >= 0
          ? Number(cols[mapping.nightlyPrice]?.replace(/[^0-9.]/g, ''))
          : NaN;
      const nightlyPrice =
        !Number.isNaN(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : undefined;

      rows.push({
        id: `csv-${Date.now()}-${idx}`,
        listingId,
        comment,
        rating,
        date,
        reviewerName,
        neighborhood,
        nightlyPrice,
      });

      if ((neighborhood || nightlyPrice) && !metaMap[listingId]) {
        metaMap[listingId] = {
          listingId,
          title: listingId,
          neighborhood: neighborhood ?? '',
          roomType: '',
          nightlyPrice: nightlyPrice ?? 0,
          hostName: '',
        };
      }
    });

    if (rows.length === 0) {
      setError('No valid review rows were found with the selected text column.');
      return;
    }

    onImportReviews(
      rows,
      datasetName.trim() || 'Custom Upload',
      Object.keys(metaMap).length > 0 ? metaMap : undefined
    );
    setCsvText('');
    setStep('input');
    onClose();
  };

  const renderMappingSelect = (
    label: string,
    key: keyof ColumnMapping,
    required = false
  ) => (
    <div>
      <label className="block text-[11px] font-medium text-[#14231F] mb-1">
        {label} {required && <span className="text-[#BE123C]">*</span>}
      </label>
      <select
        value={mapping[key]}
        onChange={(e) =>
          setMapping((prev) => ({ ...prev, [key]: Number(e.target.value) }))
        }
        className="w-full px-2.5 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-xs text-[#14231F] cursor-pointer"
      >
        {!required && <option value={-1}>— Not mapped —</option>}
        {parsedHeaders.map((h, i) => (
          <option key={i} value={i}>
            {h}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Import reviews CSV"
        className={`bg-white border border-[#E2E6E3] rounded-xl w-full max-h-[90vh] flex flex-col shadow-xl relative overflow-hidden ${
          step === 'map' ? 'max-w-3xl' : 'max-w-xl'
        }`}
      >
        <div className="p-6 pb-4 border-b border-[#E2E6E3] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              {step === 'input' ? 'Import reviews CSV' : 'Map CSV columns & preview'}
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              {step === 'input'
                ? 'Step 1 of 2 · Upload a file or paste CSV rows. You will verify column mapping before saving.'
                : `Step 2 of 2 · Found ${parsedRows.length} rows (${validRowCount} with review text). Stored locally in your browser.`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'input' ? (
            <div className="space-y-4 text-xs">
              <div>
                <label htmlFor="import-name" className="font-medium text-[#14231F] block mb-1">
                  Dataset name
                </label>
                <input
                  id="import-name"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] text-sm text-[#14231F] focus:border-[#1E5B4C]"
                  placeholder="Seattle Summer 2024"
                />
              </div>

              <div>
                <label className="font-medium text-[#14231F] block mb-1">
                  Choose CSV file
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-dashed border-[#CBD3CE] bg-[#FAFBFA] hover:border-[#1E5B4C] text-[#475550] hover:text-[#1E5B4C] cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>Select a .csv or .txt file</span>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label htmlFor="import-csv-text" className="font-medium text-[#14231F] block mb-1">
                  Or paste CSV content
                </label>
                <textarea
                  id="import-csv-text"
                  rows={6}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={
                    'listing_id,neighborhood,price,rating,date,comment\nSEA-101,Ballard,160,5,2024-06-14,"Clean cottage and friendly host near the locks!"\nSEA-102,Belltown,195,2,2024-06-18,"Loud street noise late at night."'
                  }
                  className="w-full p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] font-mono text-xs text-[#14231F] placeholder-[#64726D] leading-relaxed focus:border-[#1E5B4C]"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Auto-mapped confidence banner */}
              {(() => {
                const mappedCount = Object.values(mapping).filter((v) => v >= 0).length;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#EBF3F0] border border-[#CFE0D9] text-xs">
                    <span className="font-medium text-[#14231F]">
                      Smart auto-mapping matched{' '}
                      <strong className="font-mono text-[#1E5B4C]">{mappedCount} of 7</strong> fields from your CSV headers &amp; sample rows.
                    </span>
                    <button
                      type="button"
                      onClick={() => setMapping(autoDetectMapping(parsedHeaders, parsedRows))}
                      className="text-[#1E5B4C] font-semibold hover:underline cursor-pointer"
                    >
                      Re-run auto-map
                    </button>
                  </div>
                );
              })()}

              {/* Auto-detected column mapping */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {renderMappingSelect('Review text', 'comment', true)}
                {renderMappingSelect('Listing ID', 'listingId')}
                {renderMappingSelect('Rating (1–5)', 'rating')}
                {renderMappingSelect('Date', 'date')}
                {renderMappingSelect('Guest name', 'reviewerName')}
                {renderMappingSelect('Neighborhood', 'neighborhood')}
                {renderMappingSelect('Nightly price', 'nightlyPrice')}
              </div>

              {/* 5-row live preview table */}
              <div>
                <h3 className="text-xs font-semibold text-[#14231F] mb-2">
                  Preview (first {previewRows.length} rows mapped)
                </h3>
                <div className="border border-[#E2E6E3] rounded-lg overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAFBFA] border-b border-[#E2E6E3] text-[#64726D]">
                        <th className="py-2 px-3 font-medium">Listing</th>
                        <th className="py-2 px-3 font-medium">Rating</th>
                        <th className="py-2 px-3 font-medium">Date</th>
                        <th className="py-2 px-3 font-medium">Neighborhood</th>
                        <th className="py-2 px-3 font-medium">Review text</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEFED]">
                      {previewRows.map((cols, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-mono text-[#14231F] whitespace-nowrap">
                            {mapping.listingId >= 0 ? cols[mapping.listingId] || '—' : `LISTING-${idx + 1}`}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#475550] whitespace-nowrap">
                            {mapping.rating >= 0 ? cols[mapping.rating] || '—' : '—'}
                          </td>
                          <td className="py-2 px-3 font-mono text-[#475550] whitespace-nowrap">
                            {mapping.date >= 0 ? cols[mapping.date] || '—' : '—'}
                          </td>
                          <td className="py-2 px-3 text-[#475550] whitespace-nowrap">
                            {mapping.neighborhood >= 0 ? cols[mapping.neighborhood] || '—' : '—'}
                          </td>
                          <td className="py-2 px-3 text-[#14231F] max-w-[260px] truncate">
                            {mapping.comment >= 0 ? cols[mapping.comment] || '' : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E2E6E3] bg-[#FAFBFA] flex items-center justify-between gap-2">
          <div>
            {step === 'input' ? (
              hasLocalData && (
                <button
                  type="button"
                  onClick={() => {
                    onClearLocalData();
                    resetAndClose();
                  }}
                  className="text-xs font-medium text-[#BE123C] hover:underline cursor-pointer"
                >
                  Clear saved local data
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setError(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to CSV input
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#475550] hover:text-[#14231F] cursor-pointer"
            >
              Cancel
            </button>
            {step === 'input' ? (
              <button
                type="button"
                disabled={!csvText.trim()}
                onClick={handleParseToStep2}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
              >
                Preview columns
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={validRowCount === 0}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
              >
                Save &amp; analyze ({validRowCount})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

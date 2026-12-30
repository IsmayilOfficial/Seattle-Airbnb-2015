import React, { useState } from 'react';
import { X, Upload, AlertCircle } from 'lucide-react';
import { RawReviewRecord } from '../types';

interface DataImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportReviews: (rows: RawReviewRecord[], name: string) => void;
  hasLocalData: boolean;
  onClearLocalData: () => void;
}

function splitCsvLine(line: string): string[] {
  const parts: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let c = 0; c < line.length; c++) {
    const char = line[c];
    if (char === '"') {
      if (inQuotes && line[c + 1] === '"') {
        current += '"';
        c++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts;
}

export const DataImporterModal: React.FC<DataImporterModalProps> = ({
  isOpen,
  onClose,
  onImportReviews,
  hasLocalData,
  onClearLocalData,
}) => {
  const [csvText, setCsvText] = useState('');
  const [datasetName, setDatasetName] = useState('Custom Reviews');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const parseCSV = (content: string): RawReviewRecord[] => {
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV needs a header row and at least one review row.');
    }

    const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    let commentIdx = header.findIndex(
      (h) => h.includes('comment') || h.includes('review') || h.includes('text')
    );
    let listingIdx = header.findIndex(
      (h) => h.includes('listing') || h.includes('video') || h.includes('id')
    );
    const ratingIdx = header.findIndex((h) => h.includes('rating') || h.includes('score') || h.includes('stars'));
    const dateIdx = header.findIndex((h) => h.includes('date'));

    if (commentIdx === -1) commentIdx = header.length > 1 ? 1 : 0;
    if (listingIdx === -1) listingIdx = 0;

    const rows: RawReviewRecord[] = [];
    for (let i = 1; i < lines.length; i++) {
      const parts = splitCsvLine(lines[i]);
      const comment = parts[commentIdx] ?? '';
      const listingId = parts[listingIdx] || `LISTING-${i}`;
      const rawRating = ratingIdx >= 0 ? Number(parts[ratingIdx]) : NaN;
      const date = dateIdx >= 0 ? parts[dateIdx] : undefined;

      if (comment.trim()) {
        rows.push({
          id: `csv-${Date.now()}-${i}`,
          listingId: listingId.trim() || `LISTING-${i}`,
          comment: comment.trim(),
          rating: !Number.isNaN(rawRating) && rawRating > 0 && rawRating <= 5 ? rawRating : undefined,
          date: date || undefined,
        });
      }
    }

    if (rows.length === 0) {
      throw new Error('No valid review rows were found. Check column headers and commas.');
    }
    return rows;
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

  const handleImport = () => {
    setError(null);
    try {
      const rows = parseCSV(csvText);
      onImportReviews(rows, datasetName.trim() || 'Custom Upload');
      setCsvText('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse CSV.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Import reviews CSV"
        className="bg-white border border-[#E2E6E3] rounded-xl max-w-xl w-full p-6 shadow-xl relative"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5 pr-8">
          <h2 className="font-display text-xl font-semibold text-[#14231F]">
            Import reviews CSV
          </h2>
          <p className="text-xs text-[#64726D] mt-1">
            Upload or paste rows with <code className="font-mono text-[#14231F]">listing_id, comment</code> (optional: <code className="font-mono text-[#14231F]">rating, date</code>). Uploaded datasets are saved in your browser.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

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
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#CBD3CE] bg-[#FAFBFA] hover:border-[#1E5B4C] text-[#475550] hover:text-[#1E5B4C] cursor-pointer transition-colors">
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
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'listing_id,rating,comment\nSEA-101,5,"Clean apartment and friendly host near the market!"\nSEA-102,2,"Loud street noise late at night."'}
              className="w-full p-3 rounded-lg bg-[#F6F7F5] border border-[#E2E6E3] font-mono text-xs text-[#14231F] placeholder-[#64726D] leading-relaxed focus:border-[#1E5B4C]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-[#E2E6E3]">
          <div>
            {hasLocalData && (
              <button
                type="button"
                onClick={() => {
                  onClearLocalData();
                  onClose();
                }}
                className="text-xs font-medium text-[#BE123C] hover:underline cursor-pointer"
              >
                Clear saved local data
              </button>
            )}
          </div>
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
              disabled={!csvText.trim()}
              onClick={handleImport}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#1E5B4C] hover:bg-[#16463A] text-white disabled:opacity-40 cursor-pointer"
            >
              Save &amp; analyze
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

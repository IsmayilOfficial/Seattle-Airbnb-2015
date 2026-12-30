import React, { useState } from 'react';
import { X, Upload, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { ReviewRecord } from '../types';
import { analyzeSentiment } from '../services/vaderSentiment';

interface DataImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportReviews: (newReviews: ReviewRecord[], name: string) => void;
}

export const DataImporterModal: React.FC<DataImporterModalProps> = ({
  isOpen,
  onClose,
  onImportReviews,
}) => {
  const [csvText, setCsvText] = useState('');
  const [datasetName, setDatasetName] = useState('Custom CSV Dataset');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  // Simple CSV parser supporting quotes
  const parseCSV = (content: string) => {
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one data row.');
    }

    const header = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    let commentIdx = header.findIndex((h) => h.includes('comment') || h.includes('review') || h.includes('text'));
    let listingIdx = header.findIndex((h) => h.includes('id') || h.includes('listing') || h.includes('video'));

    if (commentIdx === -1) {
      commentIdx = 1; // default to second column
    }
    if (listingIdx === -1) {
      listingIdx = 0; // default to first column
    }

    const rows: ReviewRecord[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Basic CSV tokenization
      const parts: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let c = 0; c < line.length; c++) {
        const char = line[c];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          parts.push(current.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
          current = '';
        } else {
          current += char;
        }
      }
      parts.push(current.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));

      const comment = parts[commentIdx] || parts[1] || parts[0];
      const listingId = parts[listingIdx] || `ITEM-${i}`;

      if (comment && comment.trim()) {
        const analysis = analyzeSentiment(comment);
        rows.push({
          id: `custom-${i}`,
          listingId: listingId.trim() || `ITEM-${i}`,
          comment: comment.trim(),
          positive: analysis.pos,
          neutral: analysis.neu,
          negative: analysis.neg,
          compound: analysis.compound,
          sentiment: analysis.sentiment,
        });
      }
    }

    if (rows.length === 0) {
      throw new Error('No valid review comments were found in the uploaded CSV.');
    }

    return rows;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDatasetName(file.name.replace(/\.[^/.]+$/, ''));
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setCsvText(content);
    };
    reader.readAsText(file);
  };

  const handleProcessImport = () => {
    setError(null);
    setIsProcessing(true);
    try {
      const parsed = parseCSV(csvText);
      onImportReviews(parsed, datasetName || 'Custom Upload');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to parse CSV');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Import Reviews CSV
            </h2>
            <p className="text-xs text-slate-400">
              Upload or paste reviews dataset (e.g., listing_id,comment) to run the full NLP pipeline
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-300 block mb-1">
              Dataset Label:
            </label>
            <input
              type="text"
              value={datasetName}
              onChange={(e) => setDatasetName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-teal-500/50"
              placeholder="e.g. Seattle Airbnb 2024"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-300 block mb-1">
              Upload File:
            </label>
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-850 file:text-teal-400 hover:file:bg-slate-800 cursor-pointer"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-300 block mb-1">
              Or Paste CSV Content:
            </label>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="listing_id,comment&#10;SEA-01,&quot;Great host and clean apartment!&quot;&#10;SEA-02,&quot;Noisy street and uncomfortable bed.&quot;"
              className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500/50 leading-relaxed"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-400 hover:text-white transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProcessImport}
            disabled={!csvText.trim() || isProcessing}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-40 transition shadow-sm"
          >
            {isProcessing ? 'Scoring Reviews...' : 'Run NLP Analysis'}
          </button>
        </div>
      </div>
    </div>
  );
};

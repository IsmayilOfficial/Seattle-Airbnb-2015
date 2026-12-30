import React, { useState } from 'react';
import { X, Download, Upload, AlertCircle, Check } from 'lucide-react';
import { WorkspaceBackupPayload } from '../types';
import { parseWorkspaceBackup } from '../services/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  buildBackup: () => WorkspaceBackupPayload;
  onRestoreBackup: (payload: WorkspaceBackupPayload) => void;
  summary: {
    customDatasets: number;
    addedReviews: number;
    customTopics: number;
    customStopwords: number;
    bookmarks: number;
  };
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  buildBackup,
  onRestoreBackup,
  summary,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [restoredNotice, setRestoredNotice] = useState(false);

  if (!isOpen) return null;

  const handleDownloadJson = () => {
    const payload = buildBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `seattle_stays_workspace_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = parseWorkspaceBackup(String(event.target?.result ?? ''));
        onRestoreBackup(parsed);
        setRestoredNotice(true);
        setTimeout(() => {
          setRestoredNotice(false);
          onClose();
        }, 900);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Backup and restore workspace"
        className="bg-white border border-[#E2E6E3] rounded-xl max-w-lg w-full shadow-xl overflow-hidden"
      >
        <div className="p-6 pb-4 border-b border-[#E2E6E3] flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14231F]">
              Workspace backup &amp; restore
            </h2>
            <p className="text-xs text-[#64726D] mt-0.5">
              Export or restore your custom datasets, added reviews, topics, stopwords, thresholds, bookmarks, and layout preference as a single JSON file.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close backup modal"
            className="p-1.5 rounded-lg text-[#64726D] hover:text-[#14231F] hover:bg-[#F6F7F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {restoredNotice && (
            <div className="p-3 rounded-lg bg-[#ECFDF3] border border-[#BBF7D0] text-[#15803D] text-xs flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>Workspace restored successfully.</span>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-lg bg-[#FAFBFA] border border-[#E2E6E3] text-xs">
            <div>
              <p className="text-[#64726D]">Custom CSVs</p>
              <p className="font-mono font-semibold text-[#14231F] text-base mt-0.5">{summary.customDatasets}</p>
            </div>
            <div>
              <p className="text-[#64726D]">Local reviews</p>
              <p className="font-mono font-semibold text-[#14231F] text-base mt-0.5">{summary.addedReviews}</p>
            </div>
            <div>
              <p className="text-[#64726D]">Topics</p>
              <p className="font-mono font-semibold text-[#14231F] text-base mt-0.5">{summary.customTopics}</p>
            </div>
            <div>
              <p className="text-[#64726D]">Stopwords</p>
              <p className="font-mono font-semibold text-[#14231F] text-base mt-0.5">{summary.customStopwords}</p>
            </div>
            <div>
              <p className="text-[#64726D]">Bookmarks</p>
              <p className="font-mono font-semibold text-[#14231F] text-base mt-0.5">{summary.bookmarks}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#1E5B4C] hover:bg-[#16463A] text-white text-xs font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download backup (.json)
            </button>

            <label className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-[#CBD3CE] bg-[#FAFBFA] hover:border-[#1E5B4C] text-[#14231F] hover:text-[#1E5B4C] text-xs font-medium cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              Restore from .json
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};

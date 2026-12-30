import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, Bookmark, MapPin, Building2, Tag, Zap } from 'lucide-react';
import {
  ListingMetrics,
  NeighborhoodMetrics,
  SavedBookmark,
  TabKey,
  TopicDefinition,
} from '../types';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  listings: ListingMetrics[];
  neighborhoods: NeighborhoodMetrics[];
  topics: TopicDefinition[];
  bookmarks: SavedBookmark[];
  onSelectTab: (tab: TabKey) => void;
  onSelectListing: (listingId: string) => void;
  onSelectNeighborhood: (neighborhood: string) => void;
  onSelectTopic: (topicKey: string) => void;
  onApplyBookmark: (bookmark: SavedBookmark) => void;
  onOpenImporter: () => void;
  onOpenSandbox: () => void;
  onOpenReport: () => void;
  onOpenBackup: () => void;
  onOpenTopics: () => void;
  onOpenLexicon: () => void;
  onOpenSnapshots: () => void;
  onOpenBriefing: () => void;
  onOpenTemplates: () => void;
  onOpenCustomizeOverview: () => void;
  onShareView: () => void;
  onOpenShortcuts: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  listings,
  neighborhoods,
  topics,
  bookmarks,
  onSelectTab,
  onSelectListing,
  onSelectNeighborhood,
  onSelectTopic,
  onApplyBookmark,
  onOpenImporter,
  onOpenSandbox,
  onOpenReport,
  onOpenBackup,
  onOpenTopics,
  onOpenLexicon,
  onOpenSnapshots,
  onOpenBriefing,
  onOpenTemplates,
  onOpenCustomizeOverview,
  onShareView,
  onOpenShortcuts,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      // Quick Actions
      { id: 'act-import', group: 'Actions', label: 'Import CSV dataset', subtitle: 'Smart column mapping & preview', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenImporter },
      { id: 'act-score', group: 'Actions', label: 'Score a review live', subtitle: 'Open VADER sandbox drawer', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenSandbox },
      { id: 'act-report', group: 'Actions', label: 'Open printable summary report', subtitle: 'PDF & inline charts', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenReport },
      { id: 'act-topics', group: 'Actions', label: 'Customize topics & keywords', subtitle: 'Add or edit topic lists', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenTopics },
      { id: 'act-lexicon', group: 'Actions', label: 'Custom VADER lexicon overrides', subtitle: 'Tune hospitality word scores', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenLexicon },
      { id: 'act-snapshots', group: 'Actions', label: 'Analysis snapshots & diff', subtitle: 'Save and compare metric states', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenSnapshots },
      { id: 'act-briefing', group: 'Actions', label: 'Presentation briefing deck', subtitle: 'Full-screen 5-slide mode (B)', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenBriefing },
      { id: 'act-templates', group: 'Actions', label: 'Host reply template library', subtitle: 'Manage reusable reply drafts', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenTemplates },
      { id: 'act-backup', group: 'Actions', label: 'Backup or restore workspace (JSON)', subtitle: 'Export/import local data', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenBackup },
      { id: 'act-layout', group: 'Actions', label: 'Customize overview layout', subtitle: 'Presets & section visibility', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenCustomizeOverview },
      { id: 'act-share', group: 'Actions', label: 'Copy shareable view link', subtitle: 'URL synced with active filters & tab', icon: <Zap className="w-3.5 h-3.5" />, action: onShareView },
      { id: 'act-keys', group: 'Actions', label: 'Keyboard shortcuts guide', subtitle: 'Press ? anytime', icon: <Zap className="w-3.5 h-3.5" />, action: onOpenShortcuts },

      // Navigation tabs
      { id: 'tab-overview', group: 'Views', label: 'Overview dashboard', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('overview') },
      { id: 'tab-listings', group: 'Views', label: 'Listings, neighborhoods & heatmap', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('listings') },
      { id: 'tab-compare', group: 'Views', label: 'Multi-item comparison', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('compare') },
      { id: 'tab-keywords', group: 'Views', label: 'Keywords & two-word phrases', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('keywords') },
      { id: 'tab-reviews', group: 'Views', label: 'Review explorer & bulk tools', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('reviews') },
      { id: 'tab-triage', group: 'Views', label: 'Triage action queue', subtitle: 'Follow-up, starred & mismatches', icon: <ArrowRight className="w-3.5 h-3.5" />, action: () => onSelectTab('triage') },

      // Bookmarks
      ...bookmarks.map((b) => ({
        id: `bm-${b.id}`,
        group: 'Saved bookmarks',
        label: b.name,
        subtitle: 'Apply saved filter view',
        icon: <Bookmark className="w-3.5 h-3.5" />,
        action: () => onApplyBookmark(b),
      })),

      // Topics
      ...topics.map((t) => ({
        id: `topic-${t.key}`,
        group: 'Topics',
        label: t.label,
        subtitle: `${t.terms.length} tracked terms`,
        icon: <Tag className="w-3.5 h-3.5" />,
        action: () => onSelectTopic(t.key),
      })),

      // Neighborhoods
      ...neighborhoods.map((n) => ({
        id: `hood-${n.neighborhood}`,
        group: 'Neighborhoods',
        label: n.neighborhood,
        subtitle: `${n.reviewCount} reviews · avg ${n.avgCompound > 0 ? `+${n.avgCompound.toFixed(2)}` : n.avgCompound.toFixed(2)}`,
        icon: <MapPin className="w-3.5 h-3.5" />,
        action: () => onSelectNeighborhood(n.neighborhood),
      })),

      // Listings
      ...listings.map((l) => ({
        id: `listing-${l.listingId}`,
        group: 'Listings',
        label: l.title,
        subtitle: `${l.neighborhood ?? l.listingId} · ${l.reviewCount} reviews`,
        icon: <Building2 className="w-3.5 h-3.5" />,
        action: () => onSelectListing(l.listingId),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 18);
    return list.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        (i.subtitle ?? '').toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [
    query,
    listings,
    neighborhoods,
    topics,
    bookmarks,
    onOpenImporter,
    onOpenSandbox,
    onOpenReport,
    onOpenTopics,
    onOpenLexicon,
    onOpenSnapshots,
    onOpenBriefing,
    onOpenTemplates,
    onOpenBackup,
    onOpenCustomizeOverview,
    onShareView,
    onOpenShortcuts,
    onSelectTab,
    onApplyBookmark,
    onSelectTopic,
    onSelectNeighborhood,
    onSelectListing,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(items.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].action();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#14231F]/35 backdrop-blur-[2px] no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick command search"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl bg-white border border-[#E2E6E3] rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E2E6E3]">
          <Search className="w-4 h-4 text-[#64726D] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a listing, neighborhood, topic, bookmark, or action…"
            className="flex-1 text-sm text-[#14231F] placeholder-[#64726D] bg-transparent outline-none"
          />
          <kbd className="text-[10px] font-mono text-[#64726D] px-1.5 py-0.5 rounded bg-[#F6F7F5] border border-[#E2E6E3]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto py-2">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64726D]">
              No matching views, listings, or actions.
            </p>
          ) : (
            items.map((item, idx) => {
              const showGroupHeader = idx === 0 || items[idx - 1].group !== item.group;
              const isSelected = idx === selectedIndex;

              return (
                <React.Fragment key={item.id}>
                  {showGroupHeader && (
                    <p className="px-4 pt-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wide text-[#64726D]">
                      {item.group}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className={`w-full px-4 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EBF3F0] text-[#14231F]' : 'text-[#475550]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className={isSelected ? 'text-[#1E5B4C]' : 'text-[#9FAEA7]'}>
                        {item.icon}
                      </span>
                      <span className="text-sm font-medium truncate">{item.label}</span>
                    </span>
                    {item.subtitle && (
                      <span className="text-xs text-[#64726D] truncate shrink-0 max-w-[200px]">
                        {item.subtitle}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

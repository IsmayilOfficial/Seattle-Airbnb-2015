import React from 'react';
import { Layers, ArrowRight } from 'lucide-react';
import { ComplaintCluster } from '../types';

interface ComplaintClustersProps {
  clusters: ComplaintCluster[];
  onSelectCluster: (cluster: ComplaintCluster) => void;
}

export const ComplaintClusters: React.FC<ComplaintClustersProps> = ({
  clusters,
  onSelectCluster,
}) => {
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
      <div className="flex items-start gap-2.5">
        <Layers className="w-4 h-4 text-[#BE123C] shrink-0 mt-1" />
        <div>
          <h2 className="font-display text-lg font-semibold text-[#14231F]">
            Recurring complaint clusters
          </h2>
          <p className="text-xs text-[#64726D] mt-0.5">
            Automatically groups critical and low-rating reviews by dominant topic and repeated friction phrase.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {clusters.slice(0, 6).map((cluster) => (
          <button
            key={cluster.id}
            type="button"
            onClick={() => onSelectCluster(cluster)}
            className="text-left rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] hover:border-[#BE123C]/60 hover:bg-white p-4 transition-colors space-y-2 cursor-pointer flex flex-col"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-[#14231F] leading-snug">
                {cluster.label}
              </p>
              <span className="font-mono text-[11px] font-semibold text-[#BE123C] bg-[#FFF1F2] border border-[#FECDD3] px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                {cluster.count} ({cluster.shareOfCriticalPct}%)
              </span>
            </div>

            <p className="text-xs text-[#475550] leading-relaxed line-clamp-2 flex-1">
              “{cluster.sampleComment}”
            </p>

            <div className="pt-2 border-t border-[#ECEFED] flex items-center justify-between text-[11px]">
              <span className="font-mono text-[#64726D] tabular-nums">
                Mean {cluster.avgCompound > 0 ? `+${cluster.avgCompound.toFixed(2)}` : cluster.avgCompound.toFixed(2)}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#1E5B4C]">
                Filter reviews <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

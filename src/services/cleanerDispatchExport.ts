import { AmenityGapMetric, ComplaintCluster, SopChecklistItem, UrgencySignal } from '../types';

export interface CleanerDispatchPayload {
  propertyTitle: string;
  assignee: string;
  turnoverDate: string;
  priorityNotes: string;
  sopItems: SopChecklistItem[];
  clusters: ComplaintCluster[];
  amenityGaps: AmenityGapMetric[];
  urgencySignals: UrgencySignal[];
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateCleanerDispatchHtml(payload: CleanerDispatchPayload): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Turnover Dispatch — ${esc(payload.propertyTitle)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; color: #14231F; background: #fff; margin: 28px auto; max-width: 820px; padding: 0 20px; line-height: 1.5; }
  header { border-bottom: 2px solid #1E5B4C; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
  h1 { margin: 0; font-size: 22px; color: #14231F; }
  .meta { font-size: 12px; color: #475550; }
  .badge { display: inline-block; background: #EBF3F0; color: #1E5B4C; border: 1px solid #CFE0D9; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #1E5B4C; border-bottom: 1px solid #E2E6E3; padding-bottom: 4px; margin: 20px 0 10px; }
  .box { border: 1px solid #E2E6E3; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; background: #FAFBF9; font-size: 13px; }
  .item { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; border-bottom: 1px solid #ECEFED; font-size: 13px; }
  .item:last-child { border-bottom: none; }
  .cb { width: 15px; height: 15px; border: 1.5px solid #1E5B4C; border-radius: 3px; flex-shrink: 0; margin-top: 2px; }
  .muted { color: #64726D; font-size: 12px; }
  .signoff { margin-top: 28px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; font-size: 12px; color: #475550; }
  .line { border-bottom: 1px solid #9CA3AF; height: 24px; margin-bottom: 4px; }
  @media print { body { margin: 12px auto; } }
</style>
</head>
<body>
  <header>
    <div>
      <span class="badge">CLEANER &amp; TURNOVER DISPATCH SHEET</span>
      <h1>${esc(payload.propertyTitle)}</h1>
    </div>
    <div class="meta">
      <div><strong>Assigned:</strong> ${esc(payload.assignee || 'Unassigned')}</div>
      <div><strong>Date:</strong> ${esc(payload.turnoverDate)}</div>
    </div>
  </header>

  ${
    payload.priorityNotes.trim()
      ? `<div class="box"><strong>Host Turnover Instructions:</strong><br/>${esc(payload.priorityNotes)}</div>`
      : ''
  }

  ${
    payload.urgencySignals.length > 0
      ? `<h2>Urgent Inspection Items (${payload.urgencySignals.length})</h2>
         <div class="box">
           ${payload.urgencySignals
             .slice(0, 5)
             .map(
               (u) =>
                 `<div class="item"><span class="cb"></span><div><strong>[${esc(u.categoryLabel)}]</strong> ${esc(u.listingTitle)} — <span class="muted">Terms: ${esc(u.matchedTerms.join(', '))}</span><br/>"${esc(u.review.comment.slice(0, 140))}${u.review.comment.length > 140 ? '…' : ''}"</div></div>`
             )
             .join('')}
         </div>`
      : ''
  }

  ${
    payload.clusters.length > 0
      ? `<h2>Complaint-Cluster Work Orders (${payload.clusters.length})</h2>
         <div>
           ${payload.clusters
             .map(
               (c) =>
                 `<div class="item"><span class="cb"></span><div><strong>${esc(c.label)} ("${esc(c.phrase)}")</strong> · ${c.count} guest mentions<br/><span class="muted">Verify &amp; photo-log area: "${esc(c.sampleComment.slice(0, 130))}${c.sampleComment.length > 130 ? '…' : ''}"</span></div></div>`
             )
             .join('')}
         </div>`
      : ''
  }

  <h2>Standard Turnover SOP Checklist (${payload.sopItems.length})</h2>
  <div>
    ${
      payload.sopItems.length === 0
        ? '<p class="muted">No SOP items selected.</p>'
        : payload.sopItems
            .map(
              (s) =>
                `<div class="item"><span class="cb"></span><div><strong>${esc(s.title)}</strong> <span class="muted">(${esc(s.topicLabel)} · ${esc(s.frequency)})</span></div></div>`
            )
            .join('')
    }
  </div>

  ${
    payload.amenityGaps.length > 0
      ? `<h2>Amenity Spot Checks</h2>
         <div class="box">
           ${payload.amenityGaps
             .slice(0, 4)
             .map(
               (g) =>
                 `<div class="item"><span class="cb"></span><div><strong>${esc(g.label)}</strong> — ${g.negativeCount} critical mentions (${g.negativePct}% neg)</div></div>`
             )
             .join('')}
         </div>`
      : ''
  }

  <div class="signoff">
    <div><div class="line"></div>Cleaner / Co-host Signature &amp; Time Completed</div>
    <div><div class="line"></div>Supply Restock / Photo Check Confirmation</div>
  </div>
</body>
</html>`;
}

export function downloadCleanerDispatchHtml(payload: CleanerDispatchPayload): void {
  const html = generateCleanerDispatchHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = payload.propertyTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32);
  link.download = `turnover_dispatch_${slug}_${payload.turnoverDate}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

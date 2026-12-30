import {
  ListingActionChecklist,
  ListingMetrics,
  ListingScorecard,
  RevenueRiskListing,
  ReviewRecord,
  SopChecklistItem,
} from '../types';

export interface OwnerPacketPayload {
  ownerGreeting: string;
  periodLabel: string;
  scopeTitle: string;
  avgCompound: number;
  positivePct: number;
  negativePct: number;
  avgRating: number | null;
  reviewCount: number;
  scorecard: ListingScorecard | null;
  checklist: ListingActionChecklist | null;
  riskListings: RevenueRiskListing[];
  topListings: ListingMetrics[];
  sopItems: SopChecklistItem[];
  highlightedQuotes: ReviewRecord[];
  listingTitleMap: Record<string, string>;
  includeFinancialRisk: boolean;
  includeWinsAndFixes: boolean;
  includeSopProgress: boolean;
  includeQuotes: boolean;
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateOwnerPacketHtml(payload: OwnerPacketPayload): string {
  const totalRisk = payload.riskListings.reduce((s, r) => s + r.monthlyRevenueAtRisk, 0);
  const sopDone = payload.sopItems.filter((i) => i.completed).length;

  const winsHtml =
    payload.includeWinsAndFixes && payload.checklist
      ? `
    <section class="grid2">
      <div class="card">
        <h3>Top Wins This Period</h3>
        <ul>
          ${payload.checklist.wins
            .map(
              (w) =>
                `<li><strong>${esc(w.title)}</strong>${w.metric ? ` <span class="mono">(${esc(w.metric)})</span>` : ''}<br/><span class="muted">${esc(w.detail)}</span></li>`
            )
            .join('')}
        </ul>
      </div>
      <div class="card">
        <h3>Priority Fixes</h3>
        <ul>
          ${payload.checklist.fixes
            .map(
              (f) =>
                `<li><strong>${esc(f.title)}</strong>${f.metric ? ` <span class="mono">(${esc(f.metric)})</span>` : ''}<br/><span class="muted">${esc(f.detail)}</span></li>`
            )
            .join('')}
        </ul>
      </div>
    </section>`
      : '';

  const riskHtml = payload.includeFinancialRisk
    ? `
    <section class="card">
      <h3>Superhost &amp; Revenue Protection</h3>
      <p class="muted">Estimated monthly booking revenue exposed under current sentiment &amp; 4.8★ Superhost cutoffs: <strong class="neg">$${totalRisk.toLocaleString()}/mo</strong></p>
      ${
        payload.riskListings.length > 0
          ? `<table><thead><tr><th>Listing</th><th>Avg Rating</th><th>Negative %</th><th>Monthly Risk</th></tr></thead><tbody>
              ${payload.riskListings
                .slice(0, 8)
                .map(
                  (r) =>
                    `<tr><td>${esc(r.title)}</td><td class="mono">${r.avgRating !== null ? r.avgRating.toFixed(2) + '★' : '—'}</td><td class="mono">${r.negativePct}%</td><td class="mono neg">-$${r.monthlyRevenueAtRisk.toLocaleString()}/mo</td></tr>`
                )
                .join('')}
            </tbody></table>`
          : '<p class="pos">All properties are currently tracking safely above Superhost and sentiment risk thresholds.</p>'
      }
    </section>`
    : '';

  const sopHtml = payload.includeSopProgress
    ? `
    <section class="card">
      <h3>Turnover &amp; Quality Checklist Progress (${sopDone}/${payload.sopItems.length} completed)</h3>
      <ul>
        ${payload.sopItems
          .slice(0, 8)
          .map(
            (i) =>
              `<li>${i.completed ? '☑' : '☐'} <strong>${esc(i.title)}</strong> <span class="badge">${esc(i.topicLabel)} · ${esc(i.frequency)}</span></li>`
          )
          .join('')}
      </ul>
    </section>`
    : '';

  const quotesHtml = payload.includeQuotes
    ? `
    <section class="card">
      <h3>Selected Guest Feedback</h3>
      ${payload.highlightedQuotes
        .slice(0, 5)
        .map((r) => {
          const score = r.compound >= 0 ? `+${r.compound.toFixed(2)}` : r.compound.toFixed(2);
          return `<div class="quote"><div class="qmeta"><strong>${esc(
            payload.listingTitleMap[r.listingId] ?? r.listingId
          )}</strong> · <span class="mono">${esc(r.date ?? '')}</span> · <span class="mono">${score}</span></div><p>“${esc(r.comment)}”</p></div>`;
        })
        .join('')}
    </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(payload.scopeTitle)} — Owner Summary Packet</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F6F7F5; color: #14231F; margin: 0; padding: 28px; line-height: 1.5; }
  .wrap { max-width: 920px; margin: 0 auto; space-y: 16px; }
  header { background: #14231F; color: #FFFFFF; padding: 24px 28px; border-radius: 12px; margin-bottom: 18px; }
  header h1 { margin: 0 0 4px 0; font-size: 22px; }
  header p { margin: 0; font-size: 13px; color: #C5D6CF; }
  .card { background: #FFFFFF; border: 1px solid #E2E6E3; border-radius: 10px; padding: 18px 20px; margin-bottom: 16px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .kpi { background: #FFFFFF; border: 1px solid #E2E6E3; border-radius: 10px; padding: 14px; }
  .kpi .lbl { font-size: 11px; color: #64726D; text-transform: uppercase; }
  .kpi .val { font-size: 22px; font-weight: 700; margin-top: 4px; font-family: monospace; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
  h3 { margin: 0 0 10px 0; font-size: 15px; color: #14231F; }
  ul { margin: 0; padding-left: 18px; font-size: 13px; }
  li { margin-bottom: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 8px; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid #ECEFED; }
  th { font-size: 11px; color: #64726D; text-transform: uppercase; }
  .quote { border-left: 3px solid #1E5B4C; padding: 6px 12px; margin-bottom: 10px; background: #FAFBF9; border-radius: 0 6px 6px 0; }
  .qmeta { font-size: 11px; color: #64726D; margin-bottom: 4px; }
  .quote p { margin: 0; font-size: 13px; }
  .muted { color: #64726D; font-size: 12px; }
  .mono { font-family: monospace; }
  .pos { color: #15803D; font-weight: 600; }
  .neg { color: #BE123C; font-weight: 600; }
  .badge { font-size: 11px; background: #F6F7F5; border: 1px solid #E2E6E3; padding: 1px 6px; border-radius: 4px; color: #475550; }
  @media print { body { background: #FFFFFF; padding: 0; } .card, .kpi { break-inside: avoid; } }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>${esc(payload.scopeTitle)} · Property Owner Report</h1>
    <p>Reporting period: ${esc(payload.periodLabel)} · Generated ${new Date().toISOString().slice(0, 10)}</p>
  </header>
  ${
    payload.ownerGreeting.trim()
      ? `<div class="card"><p style="margin:0;font-size:13px;">${esc(payload.ownerGreeting)}</p></div>`
      : ''
  }
  <div class="kpis">
    <div class="kpi"><div class="lbl">Reviews Analyzed</div><div class="val">${payload.reviewCount}</div></div>
    <div class="kpi"><div class="lbl">Mean Sentiment</div><div class="val">${payload.avgCompound >= 0 ? '+' : ''}${payload.avgCompound.toFixed(3)}</div></div>
    <div class="kpi"><div class="lbl">Positive Share</div><div class="val pos">${payload.positivePct}%</div></div>
    <div class="kpi"><div class="lbl">Avg Star Rating</div><div class="val">${payload.avgRating !== null ? payload.avgRating.toFixed(2) + '★' : '—'}</div></div>
  </div>
  ${winsHtml}
  ${riskHtml}
  ${sopHtml}
  ${quotesHtml}
</div>
</body>
</html>`;
}

export function downloadOwnerPacketHtml(payload: OwnerPacketPayload): void {
  const html = generateOwnerPacketHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `owner_packet_${payload.scopeTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

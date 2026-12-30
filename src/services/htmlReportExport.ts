import {
  ClusterStatusEntry,
  ComplaintCluster,
  ListingMetrics,
  MonthlyTrendPoint,
  NeighborhoodMetrics,
  ReviewRecord,
  SentimentOverview,
  SentimentThresholds,
} from '../types';

function esc(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtSigned(n: number, digits = 3): string {
  const s = n.toFixed(digits);
  return n > 0 ? `+${s}` : s;
}

function buildTrendSvg(points: MonthlyTrendPoint[]): string {
  if (points.length < 2) {
    return '<p style="font-size:12px;color:#64726D;">Add dated reviews across multiple months to render the trend line.</p>';
  }
  const w = 720;
  const h = 180;
  const pad = { top: 20, right: 24, bottom: 32, left: 42 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;

  const minY = -0.8;
  const maxY = 1.0;
  const xAt = (i: number) => pad.left + (i / Math.max(1, points.length - 1)) * innerW;
  const yAt = (v: number) => {
    const clamped = Math.max(minY, Math.min(maxY, v));
    return pad.top + ((maxY - clamped) / (maxY - minY)) * innerH;
  };

  const zeroY = yAt(0);
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.avgCompound).toFixed(1)}`)
    .join(' ');

  const dots = points
    .map(
      (p, i) =>
        `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(p.avgCompound).toFixed(1)}" r="3.5" fill="#1E5B4C" stroke="#FFFFFF" stroke-width="1.5" />`
    )
    .join('');

  const labels = points
    .map((p, i) => {
      if (points.length > 10 && i % 2 !== 0 && i !== points.length - 1) return '';
      return `<text x="${xAt(i).toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="10" fill="#64726D" font-family="monospace">${esc(p.label)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-height:190px;display:block;">
    <line x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${w - pad.right}" y2="${zeroY.toFixed(1)}" stroke="#CBD3CE" stroke-dasharray="4 3" />
    <text x="${pad.left - 6}" y="${(yAt(0.8) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#64726D" font-family="monospace">+0.8</text>
    <text x="${pad.left - 6}" y="${(zeroY + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#64726D" font-family="monospace">0.0</text>
    <text x="${pad.left - 6}" y="${(yAt(-0.6) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#64726D" font-family="monospace">-0.6</text>
    <path d="${path}" fill="none" stroke="#1E5B4C" stroke-width="2.2" stroke-linejoin="round" />
    ${dots}
    ${labels}
  </svg>`;
}

function buildSplitBarSvg(overview: SentimentOverview): string {
  const w = 720;
  const h = 36;
  const posW = (overview.positivePct / 100) * w;
  const neuW = (overview.neutralPct / 100) * w;
  const negW = Math.max(0, w - posW - neuW);
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;border-radius:8px;overflow:hidden;">
    <rect x="0" y="0" width="${posW.toFixed(1)}" height="${h}" fill="#15803D" />
    <rect x="${posW.toFixed(1)}" y="0" width="${neuW.toFixed(1)}" height="${h}" fill="#D97706" />
    <rect x="${(posW + neuW).toFixed(1)}" y="0" width="${negW.toFixed(1)}" height="${h}" fill="#BE123C" />
  </svg>`;
}

/**
 * Generates and downloads a self-contained single-file HTML executive briefing report
 * with embedded styles and inline SVG charts. Works completely offline.
 */
export function exportStandaloneHtmlReport(params: {
  datasetLabel: string;
  overview: SentimentOverview;
  thresholds: SentimentThresholds;
  listings: ListingMetrics[];
  neighborhoods: NeighborhoodMetrics[];
  monthlyTrends: MonthlyTrendPoint[];
  complaintClusters: ComplaintCluster[];
  clusterStatuses: Record<string, ClusterStatusEntry>;
  reviews: ReviewRecord[];
  listingTitleMap: Record<string, string>;
}): void {
  const {
    datasetLabel,
    overview,
    thresholds,
    listings,
    neighborhoods,
    monthlyTrends,
    complaintClusters,
    clusterStatuses,
    reviews,
    listingTitleMap,
  } = params;

  const generated = new Date().toLocaleString();
  const topListings = [...listings].sort((a, b) => b.avgCompound - a.avgCompound).slice(0, 8);
  const topCritical = [...reviews]
    .filter((r) => r.sentiment === 'negative' || r.compound < thresholds.negative)
    .sort((a, b) => a.compound - b.compound)
    .slice(0, 6);

  const statusBadge = (id: string) => {
    const entry = clusterStatuses[id]?.status ?? 'open';
    const map = {
      open: { label: 'Open', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
      in_progress: { label: 'In progress', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
      fixed: { label: 'Fixed', bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
    }[entry];
    return `<span style="display:inline-block;padding:2px 7px;border-radius:4px;font-size:11px;font-weight:600;background:${map.bg};color:${map.color};border:1px solid ${map.border};">${map.label}</span>`;
  };

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Seattle Stays · ${esc(datasetLabel)} Executive Report</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #F6F7F5; color: #14231F; line-height: 1.5; }
    .page { max-width: 920px; margin: 0 auto; padding: 36px 24px 64px; }
    .hero { border-bottom: 2px solid #1E5B4C; padding-bottom: 18px; margin-bottom: 24px; }
    .eyebrow { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #1E5B4C; font-weight: 700; margin: 0 0 6px; }
    h1 { font-family: Georgia, serif; font-size: 32px; margin: 0 0 6px; font-weight: 600; letter-spacing: -0.02em; }
    .meta { font-size: 13px; color: #64726D; margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 22px; }
    .card { background: #FFFFFF; border: 1px solid #E2E6E3; border-radius: 10px; padding: 16px; }
    .section { background: #FFFFFF; border: 1px solid #E2E6E3; border-radius: 10px; padding: 20px; margin-bottom: 18px; }
    .kpi-label { font-size: 11px; color: #64726D; text-transform: uppercase; letter-spacing: 0.05em; }
    .kpi-value { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 24px; font-weight: 700; margin-top: 4px; }
    h2 { font-family: Georgia, serif; font-size: 19px; margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; color: #64726D; padding: 8px 10px; border-bottom: 1px solid #E2E6E3; }
    td { padding: 9px 10px; border-bottom: 1px solid #ECEFED; vertical-align: top; }
    .num { text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .pos { color: #15803D; }
    .neg { color: #BE123C; }
    .neu { color: #B45309; }
    .quote { border-left: 3px solid #BE123C; padding: 8px 12px; margin: 10px 0; background: #FAFBF9; border-radius: 0 6px 6px 0; font-size: 13px; }
    .footer { font-size: 11px; color: #64726D; text-align: center; margin-top: 28px; }
    @media (max-width: 720px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media print { body { background: #FFFFFF; } .page { padding: 12px; } .section, .card { break-inside: avoid; } }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <p class="eyebrow">Seattle Stays · Standalone Executive Report</p>
      <h1>${esc(datasetLabel)}</h1>
      <p class="meta">Generated ${esc(generated)} · ${overview.total} reviews · Thresholds +${thresholds.positive.toFixed(2)} / ${thresholds.negative.toFixed(2)}</p>
    </div>

    <div class="grid">
      <div class="card">
        <div class="kpi-label">Mean sentiment</div>
        <div class="kpi-value ${overview.avgCompound >= thresholds.positive ? 'pos' : overview.avgCompound <= thresholds.negative ? 'neg' : ''}">${fmtSigned(overview.avgCompound)}</div>
      </div>
      <div class="card">
        <div class="kpi-label">Positive share</div>
        <div class="kpi-value pos">${overview.positivePct}%</div>
      </div>
      <div class="card">
        <div class="kpi-label">Negative share</div>
        <div class="kpi-value neg">${overview.negativePct}%</div>
      </div>
      <div class="card">
        <div class="kpi-label">Average rating</div>
        <div class="kpi-value">${overview.avgRating !== null ? overview.avgRating.toFixed(2) + '★' : '—'}</div>
      </div>
    </div>

    <div class="section">
      <h2>Sentiment distribution</h2>
      ${buildSplitBarSvg(overview)}
      <p style="font-size:12px;color:#475550;margin:10px 0 0;font-family:monospace;">
        <span class="pos">Positive ${overview.positiveCount} (${overview.positivePct}%)</span> ·
        <span class="neu">Neutral ${overview.neutralCount} (${overview.neutralPct}%)</span> ·
        <span class="neg">Negative ${overview.negativeCount} (${overview.negativePct}%)</span>
      </p>
    </div>

    <div class="section">
      <h2>Monthly sentiment trend</h2>
      ${buildTrendSvg(monthlyTrends)}
    </div>

    ${
      neighborhoods.length > 0
        ? `<div class="section">
      <h2>Neighborhood rollup</h2>
      <table>
        <thead><tr><th>Neighborhood</th><th class="num">Reviews</th><th class="num">Avg rate</th><th class="num">Rating</th><th class="num">Positive</th><th class="num">Sentiment</th></tr></thead>
        <tbody>
          ${neighborhoods
            .map(
              (n) => `<tr>
            <td><strong>${esc(n.neighborhood)}</strong></td>
            <td class="num">${n.reviewCount}</td>
            <td class="num">${n.avgPrice !== null ? '$' + n.avgPrice : '—'}</td>
            <td class="num">${n.avgRating !== null ? n.avgRating.toFixed(2) : '—'}</td>
            <td class="num">${n.positivePct}%</td>
            <td class="num ${n.avgCompound >= thresholds.positive ? 'pos' : n.avgCompound <= thresholds.negative ? 'neg' : ''}">${fmtSigned(n.avgCompound)}</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`
        : ''
    }

    <div class="section">
      <h2>Top listings leaderboard</h2>
      <table>
        <thead><tr><th>Listing</th><th>Neighborhood</th><th class="num">Reviews</th><th class="num">Rating</th><th class="num">Positive</th><th class="num">Sentiment</th></tr></thead>
        <tbody>
          ${topListings
            .map(
              (l) => `<tr>
            <td><strong>${esc(l.title)}</strong></td>
            <td>${esc(l.neighborhood ?? '—')}</td>
            <td class="num">${l.reviewCount}</td>
            <td class="num">${l.avgRating !== null ? l.avgRating.toFixed(2) : '—'}</td>
            <td class="num">${l.positivePct}%</td>
            <td class="num ${l.avgCompound >= thresholds.positive ? 'pos' : l.avgCompound <= thresholds.negative ? 'neg' : ''}">${fmtSigned(l.avgCompound)}</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>

    ${
      complaintClusters.length > 0
        ? `<div class="section">
      <h2>Recurring complaint clusters</h2>
      <table>
        <thead><tr><th>Cluster</th><th>Status</th><th class="num">Count</th><th class="num">Share</th><th class="num">Mean</th></tr></thead>
        <tbody>
          ${complaintClusters
            .slice(0, 8)
            .map(
              (c) => `<tr>
            <td><strong>${esc(c.label)}</strong></td>
            <td>${statusBadge(c.id)}</td>
            <td class="num">${c.count}</td>
            <td class="num">${c.shareOfCriticalPct}%</td>
            <td class="num neg">${fmtSigned(c.avgCompound, 2)}</td>
          </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>`
        : ''
    }

    ${
      topCritical.length > 0
        ? `<div class="section">
      <h2>Lowest-scoring reviews to address</h2>
      ${topCritical
        .map(
          (r) => `<div class="quote">
        <div style="font-size:11px;color:#64726D;margin-bottom:4px;font-family:monospace;">
          <strong>${esc(listingTitleMap[r.listingId] ?? r.listingId)}</strong> · ${r.date ?? 'undated'} · ${r.rating ? r.rating + '★' : 'unrated'} · <span class="neg">${fmtSigned(r.compound)}</span>
        </div>
        <div>“${esc(r.comment)}”</div>
      </div>`
        )
        .join('')}
    </div>`
        : ''
    }

    <p class="footer">Seattle Stays · Generated locally in your browser with zero external requests.</p>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = datasetLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  link.download = `seattle_stays_report_${safeName || 'workspace'}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

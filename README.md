# Seattle Stays — VADER Sentiment & Hospitality Operations Analytics

[![React](https://img.shields.io/badge/React-19-1E5B4C?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-1E5B4C?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-1E5B4C?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-6-1E5B4C?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-475550?style=flat-square)](LICENSE)

**Seattle Stays** is a 100% client-side, local-first hospitality analytics and operations workbench for short-term rental hosts, co-hosts, and portfolio managers. Powered by **VADER** (Valence Aware Dictionary and sEntiment Reasoner) polarity scoring, it turns raw guest review exports into neighborhood intelligence, revenue-at-risk estimates, complaint-cluster work orders, what-if rating simulations, and printable property owner summary packets—with zero backend dependencies or API keys required.

---

## Screenshots

### Executive Overview, Score Distribution & Seattle Neighborhood Map
Cross-filterable KPI cards, VADER compound histogram, Seattle neighborhood bubble map, and Urgency & Safety signal detection under unified `All`, `Executive`, `Ops`, and `Pricing` workspace modes.

![Seattle Stays Executive Overview Dashboard](docs/screenshots/overview-dashboard.jpg)

### What-If Improvement Simulator, Seasonal Topic Drift & Owner Summary Packets
Model how fixing top negative complaint categories lifts star ratings, Superhost standing, and monthly revenue—paired with monthly topic drift tracking and exportable HTML/PDF monthly owner packets.

![What-If Simulator, Seasonal Topic Drift, and Owner Summary Packet](docs/screenshots/simulator-owner-packet.jpg)

### Triage Action Queue, SLA Tracking & Co-Host Handoffs
Kanban (`Open`, `Working`, `Resolved`) and List triage workflows with customizable reply SLA targets, co-host/cleaner assignment, timestamped handoff audit logs, one-click work orders, and templated host replies.

![Triage Action Queue and Co-Host Handoffs](docs/screenshots/triage-action-queue.jpg)

---

## Key Capabilities

### 1. Sentiment Analytics & Forecasting
- **Live VADER Polarity Engine (`vader-sentiment`)**: Configurable positive/negative cutoffs, custom lexicon word overrides with live calibration preview, and interactive score sandbox.
- **Monthly Trends & 3-Month Forecast**: Volume vs. mean sentiment charts with 3-month moving average, Z-score anomaly markers, change-point regime shift detection, and 3-month projected band.
- **Seasonal Topic Drift**: Track monthly mention share (`%`) and topic-specific sentiment shifts across top guest themes.
- **2×2 Momentum & Risk Matrix**: Classify properties into *Star*, *Rising*, *Watch*, or *At-Risk* quadrants based on second-half vs. first-half trajectory.

### 2. Revenue, Pricing & Portfolio Intelligence
- **What-If Improvement Simulator**: Select target complaint topics, tune fix-rate percentage and nightly rate adjustments, and project resulting compound score, star rating, Superhost tier (`Safe` / `Watch` / `At risk`), and monthly revenue impact.
- **Revenue-at-Risk & Superhost Estimator**: Flags listings slipping below `4.8★` / `4.6★` Superhost thresholds and estimates monthly booking revenue exposure.
- **Pricing Elasticity & Neighborhood Gap Benchmarker**: Identify rate sweet spots and compare listing price vs. sentiment against neighborhood and city baselines.
- **Listing Scorecards & Side-by-Side Comparison**: Compare up to 4 listings, neighborhoods, or uploaded datasets across topic scores, strengths, and watchouts.

### 3. Hospitality Operations & Triage
- **Urgency & Safety-Risk Detector**: Automatically surfaces refund disputes, lockouts, pest/hygiene emergencies, and safety hazards with 1-click escalation into Triage.
- **Complaint Clusters & Cleaner Work Orders**: Auto-groups recurring critical phrases, tracks fix status (`Open`, `In progress`, `Fixed`), syncs into turnover SOP checklists, and copies formatted cleaner/maintenance work orders in one click.
- **Kanban & List Triage Queue**: Manage follow-ups across `Open → Working → Resolved`, track reply SLA aging, assign owners from a customizable co-host/cleaner roster, and record timestamped handoff logs.
- **Monthly Owner Summary Packets**: Generate clean, branded HTML or print-ready PDF owner reports featuring wins, priority fixes, Superhost exposure, SOP completion, and guest quotes.

### 4. Explorer, Search & Accessibility
- **Boolean Query Explorer & Saved Presets**: Filter reviews using `AND`, `OR`, `NOT`, and exact-phrase `"..."` queries, bulk-star/tag/resolve items, or export tailored columns via the CSV Export Wizard.
- **CSV Auto-Mapping Importer**: Upload custom Airbnb or hospitality CSV exports locally with automatic column mapping, deduplication, and inline field overrides.
- **Unified Workspace Settings Drawer**: Switch between Light Mist and Slate-Pine Dark themes, compact/comfortable density, and an **Okabe-Ito colorblind-safe & high-contrast chart palette**, plus test VADER threshold shifts live.
- **100% Private Local Storage & Backups**: All datasets, notes, lexicon overrides, interventions, and rules stay in browser `localStorage` with full JSON backup/restore and undo/redo (`⌘Z` / `⇧⌘Z`).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript 5.7 |
| **Build Tooling** | Vite 6 |
| **Styling** | Tailwind CSS v4 (custom light, slate-pine dark, and Okabe-Ito colorblind tokens) |
| **Charts** | Recharts 3 (`ComposedChart`, `LineChart`, `BarChart`, `PieChart`, `RadarChart`, `ScatterChart`) |
| **NLP Scoring** | `vader-sentiment` (client-side rule-based VADER polarity + custom lexicon support) |
| **Icons** | `lucide-react` |
| **Persistence** | Browser `localStorage` + portable JSON workspace backups |

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18`
- **npm** `>= 9`

### Local Development
```bash
# 1. Install dependencies
npm install

# 2. Start the development server on http://localhost:3000
npm run dev
```

### Production Build & Type Checking
```bash
# Run strict TypeScript checks
npm run lint

# Build production bundle to dist/
npm run build

# Preview production build locally
npm run preview
```

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `1` – `6` | Switch between **Overview**, **Listings**, **Compare**, **Keywords**, **Reviews**, and **Triage** |
| `⌘K` / `Ctrl+K` | Open global Command Palette |
| `⌘Z` / `⇧⌘Z` | Undo / Redo annotations, rules, goals, and lexicon edits |
| `S` | Toggle Live VADER Sentiment Sandbox drawer |
| `I` | Open CSV Data Importer |
| `B` | Open Executive Briefing Deck |
| `R` | Open Print Report modal |
| `D` | Toggle Slate-Pine Dark reading mode |
| `?` | Show full keyboard shortcuts reference |

---

## Data & Acknowledgements

- **Bundled Sample Data**: Includes curated Seattle Airbnb review records and repository comment samples for zero-setup exploration (inspired by the public Seattle Airbnb Open Data dataset on Kaggle).
- **Privacy Guarantee**: Uploaded CSV files, analyst notes, guest reply drafts, and owner packets are processed exclusively inside your browser and are never transmitted to external servers.

---

## License

Licensed under the [MIT License](LICENSE).

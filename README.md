# DisasterOS

**Unified Emergency Intelligence, Geospatial Dispatch & Crisis Operations Platform**

[![Live Deployment](https://img.shields.io/badge/Live-disaster--os.vercel.app-10B981?style=flat-square)](https://disaster-os.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-Keyless%20OSM-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com/)

**DisasterOS** is a real-time emergency command and dispatch platform built to unify fragmented crisis workflows—geospatial incident tracking, predictive flood risk forecasting, fleet & supply logistics, public alerting, and post-incident auditing—into a single operational surface with zero external API key dependencies.

- **Overview Dashboard:** [https://disaster-os.vercel.app](https://disaster-os.vercel.app)
- **Live Command Center:** [https://disaster-os.vercel.app/demo](https://disaster-os.vercel.app/demo)

---

## Core Capabilities

### 1. Keyless Tactical Map & Predictive Risk Engine
- **Interactive Geospatial Console:** Built on Leaflet + OpenStreetMap with a toggleable Dark Tactical / Street view, severity-coded incident markers, containment perimeter rings, emergency shelter overlays, and live mobile unit tracking.
- **1h / 3h / 6h / 12h Risk Forecasting:** Scores flood-prone basins (`/api/risk`) using live Open-Meteo rainfall, terrain elevation, drainage capacity indices, and historical incident density, rendering predicted danger zones directly on the map.

### 2. Multimodal AI Incident Intelligence
- **Multi-Input Intake (`/api/intelligence`):** Accepts text descriptions, uploaded field photographs, and browser Web Speech API voice reports.
- **Automated Extraction & Deduplication:** Extracts hazard category, location, affected population, and ICS priority score (0–10), while running geospatial + token similarity checks to flag duplicate reports.

### 3. Disaster Simulation & Digital Twin
- **Scenario Modeling:** Simulates flood spread radius (`T+0h` to `T+12h`), road segment closures, shelter overflow, and resource shortages across selectable rainfall intensities and response strategies (`Baseline`, `Early Evacuation + Boats`, `Dike Reinforcement`, `Mutual Aid Surge`).
- **Outcome Comparison:** Tracks predicted risk vs. actual progression to evaluate intervention effectiveness.

### 4. Agentic Emergency Copilot
- **Tool-Using ICS Assistant (`/api/copilot`):** Executes structured lookups (`query_incidents`, `query_fleet_haversine`, `query_safe_shelters`, `check_weather_constraints`) and explains *why* specific units and shelters were selected.
- **Human-in-the-Loop Dispatch:** Computes evacuation radii and ETAs, surfaces reserve warnings, and requires explicit operator approval before committing units.

### 5. Multi-Agency Collaboration & Dijkstra Route Optimization
- **Role-Based Agency Switching:** Supports `State SDRF`, `Fire Dept`, `EMS / Ambulance`, `Police`, and `NGO / Volunteers` with incident ownership assignment and live coordination comment threads.
- **Hazard-Aware Routing:** Runs Dijkstra shortest-path optimization over the sector road graph, applying detour penalties around active critical hazards and rendering the optimal route polyline on the map.

### 6. Supply Chain, Mutual Aid & Offline-First PWA
- **Logistics & Burn-Rate Forecasting:** Tracks water, rations, trauma kits, diesel fuel, and swiftwater gear with hours-until-depletion estimates, one-click replenishment, and inter-agency mutual aid tracking (`Requested` → `In Transit` → `Delivered`).
- **Offline-First Field Mode:** Uses a Service Worker (`/sw.js`) and IndexedDB sync queue (`disasteros_offline_db`) to capture offline incident logs and automatically synchronize when connectivity returns.

### 7. CAP Public Warnings, Citizen Queue, Analytics & Audit Trail
- **OASIS CAP v1.2 Alerting (`/api/warnings`):** Generates standards-compliant CAP XML and multilingual warnings (`English`, `Hindi`, `Kannada`, `Tamil`, `Telugu`) with geo-fence radii and delivery/acknowledgement tracking.
- **Crowdsourced Verification Queue:** Validates citizen-submitted hazard reports with geo-checks and duplicate scoring prior to operator promotion.
- **Analytics & Immutable Audit Ledger:** Tracks acknowledgement/dispatch/response SLAs, fleet utilization, and shelter bottlenecks alongside an append-only, hash-chained audit trail recording actor, agency, timestamp, and before/after state diffs.

---

## Architecture & Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Plus Jakarta Sans, Inter, JetBrains Mono |
| **Mapping** | Leaflet + OpenStreetMap (zero API keys) |
| **Weather Telemetry** | Open-Meteo Forecast API (`/api/weather`) |
| **Offline Storage** | Service Worker + IndexedDB (`disasteros_offline_db`) |
| **Deployment** | Vercel (Serverless Functions + Edge CDN) |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── copilot/route.ts        # Agentic ICS Copilot endpoint
│   │   ├── intelligence/route.ts   # Multimodal extraction & duplicate detection
│   │   ├── risk/route.ts           # 1h-12h predictive flood risk scoring
│   │   ├── warnings/route.ts       # OASIS CAP v1.2 XML & multilingual alerts
│   │   └── weather/route.ts        # Live Open-Meteo meteorological telemetry
│   ├── demo/page.tsx               # Live Command Center route
│   ├── globals.css                 # Theme tokens, Leaflet dark styling & animations
│   ├── icon.svg                    # Custom vector favicon
│   ├── layout.tsx                  # Root layout & Google Fonts
│   └── page.tsx                    # Overview Dashboard & Live Demo launchpad
├── components/
│   ├── AnalyticsAuditView.tsx      # SLA analytics & hash-chained audit trail
│   ├── CopilotView.tsx             # Tool-using Copilot & approval workflow
│   ├── DisasterOSApp.tsx           # Command Center state & multi-view orchestrator
│   ├── IncidentDrawer.tsx          # Dispatch, routing & multi-agency comments
│   ├── IncidentsView.tsx           # Filterable ledger & CSV/JSON SitRep exports
│   ├── OverviewDashboard.tsx       # Project overview & live sector snapshot
│   ├── ReportIncidentModal.tsx     # Text, voice & image multimodal intake
│   ├── ResourcesView.tsx           # Fleet readiness & shelter occupancy matrix
│   ├── SimulationRiskView.tsx      # Predictive risk & digital twin simulator
│   ├── SupplyChainPanel.tsx        # Supply burn-rate & mutual aid logistics
│   ├── TacticalMap.tsx             # Leaflet map with risk zones & route polylines
│   └── WarningsCitizenView.tsx     # CAP alerts & citizen verification queue
├── lib/
│   ├── audit-offline.ts            # Integrity hash chain & IndexedDB sync queue
│   ├── risk-engine.ts              # Geospatial & weather risk scoring
│   ├── routing-engine.ts           # Haversine & Dijkstra route optimizer
│   ├── seed-data.ts                # Baseline operational dataset
│   ├── simulation-engine.ts        # Digital twin flood & strategy simulator
│   └── tactical-engine.ts          # ICS triage & agentic copilot engine
└── types/
    └── disaster.ts                 # Shared TypeScript domain interfaces
```

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) for the Overview Dashboard or [http://localhost:3000/demo](http://localhost:3000/demo) for the Command Center.

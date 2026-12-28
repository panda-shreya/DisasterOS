# DisasterOS

Real-time emergency intelligence, incident command, fleet dispatch, and meteorological telemetry platform built with Next.js, TypeScript, Tailwind CSS, and Leaflet.

## Capabilities

- **Command Map**: Dark-mode Leaflet tactical map with severity-coded incident markers, containment perimeter rings, emergency shelter overlays, live unit tracking, and click-to-pin coordinate reporting.
- **Live Weather Telemetry**: Real-time sector temperature, wind speed, precipitation, and hazard advisories powered by Open-Meteo (`/api/weather`).
- **Incident Lifecycle & Dispatch Drawer**: Log new incidents with automated ICS priority scoring, assign/recall fleet units & medical/ration kits with live inventory sync, and transition incidents through `Active` → `Contained` → `Resolved`.
- **Resources & Fleet Matrix**: Track vehicle/team readiness, add reserve capacity, and manage emergency shelter occupancy.
- **ICS Triage Copilot**: Context-aware tactical briefing engine (`/api/copilot`) with evacuation radius, ETA, reserve warnings, and one-click recommended unit dispatch.
- **SitRep Exports**: Downloadable CSV and full JSON situation reports from the Incidents ledger.

## Local Development

```bash
npm install
npm run dev
```

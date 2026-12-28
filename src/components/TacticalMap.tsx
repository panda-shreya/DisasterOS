"use client";

import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  Crosshair,
  Layers,
  LocateFixed,
  Maximize2,
  Shield,
  Wind,
  CloudRain,
  Thermometer,
  SunMoon,
} from "lucide-react";
import {
  Incident,
  OptimizedRoute,
  RiskZoneForecast,
  ShelterSite,
  WeatherTelemetry,
} from "@/types/disaster";

interface TacticalMapProps {
  incidents: Incident[];
  shelters: ShelterSite[];
  riskZones?: RiskZoneForecast[];
  riskHorizon?: "1h" | "3h" | "6h" | "12h";
  optimizedRoute?: OptimizedRoute | null;
  selectedIncidentId: string | null;
  onSelectIncident: (incident: Incident) => void;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onMapPick: (lat: number, lng: number) => void;
  weather: WeatherTelemetry | null;
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "#F43F5E",
  High: "#F59E0B",
  Medium: "#38BDF8",
  Low: "#10B981",
};

export default function TacticalMap({
  incidents,
  shelters,
  riskZones = [],
  riskHorizon = "3h",
  optimizedRoute = null,
  selectedIncidentId,
  onSelectIncident,
  pickMode,
  onTogglePickMode,
  onMapPick,
  weather,
}: TacticalMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const incidentLayerRef = useRef<L.LayerGroup | null>(null);
  const shelterLayerRef = useRef<L.LayerGroup | null>(null);
  const unitLayerRef = useRef<L.LayerGroup | null>(null);
  const riskLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef(pickMode);
  const onMapPickRef = useRef(onMapPick);

  const [showShelters, setShowShelters] = useState(true);
  const [showPerimeters, setShowPerimeters] = useState(true);
  const [showRiskZones, setShowRiskZones] = useState(true);
  const [darkMap, setDarkMap] = useState(true);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);

  useEffect(() => {
    onMapPickRef.current = onMapPick;
  }, [onMapPick]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [12.9716, 77.5946],
      zoom: 11,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Primary OpenStreetMap tiles (always reliable, zero API key; styled dark via CSS filter when darkMap is enabled)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    riskLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    incidentLayerRef.current = L.layerGroup().addTo(map);
    shelterLayerRef.current = L.layerGroup().addTo(map);
    unitLayerRef.current = L.layerGroup().addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onMapPickRef.current(
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5))
        );
      }
    });

    mapRef.current = map;

    // Ensure Leaflet recalculates container size after layout settles
    const t1 = setTimeout(() => map.invalidateSize(), 120);
    const t2 = setTimeout(() => map.invalidateSize(), 500);
    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(el);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render predictive risk zones
  useEffect(() => {
    const layer = riskLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showRiskZones || riskZones.length === 0) return;

    riskZones.forEach((rz) => {
      const score = rz.horizons[riskHorizon];
      const color =
        score >= 75 ? "#F43F5E" : score >= 55 ? "#F59E0B" : "#38BDF8";
      L.circle([rz.lat, rz.lng], {
        radius: rz.radiusMeters,
        color,
        weight: 1,
        opacity: 0.45,
        dashArray: "4 6",
        fillColor: color,
        fillOpacity: 0.08,
      })
        .addTo(layer)
        .bindTooltip(
          `<div style="font-family:monospace;font-size:11px;">
            <strong>${rz.name}</strong><br/>
            ${riskHorizon} Risk: ${score}/100 · ${rz.dominantFactor}
          </div>`
        );
    });
  }, [riskZones, riskHorizon, showRiskZones]);

  // Render Dijkstra optimized route polyline
  useEffect(() => {
    const layer = routeLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!optimizedRoute || optimizedRoute.waypoints.length < 2) return;

    L.polyline(optimizedRoute.waypoints, {
      color: "#10B981",
      weight: 3.5,
      opacity: 0.9,
      dashArray: "8 6",
    })
      .addTo(layer)
      .bindTooltip(
        `<div style="font-family:monospace;font-size:11px;">
          <strong>Optimal Route → ${optimizedRoute.incidentCode}</strong><br/>
          ${optimizedRoute.unitType} · ${optimizedRoute.distanceKm} km (${optimizedRoute.etaMinutes}m)
        </div>`
      );
  }, [optimizedRoute]);

  // Render incidents & perimeter rings
  useEffect(() => {
    const layer = incidentLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    incidents.forEach((inc) => {
      const color =
        inc.status === "Resolved"
          ? "#10B981"
          : SEVERITY_COLORS[inc.severity] || "#38BDF8";
      const isSelected = inc.id === selectedIncidentId;

      if (showPerimeters && inc.status !== "Resolved") {
        const radiusMeters =
          inc.severity === "Critical" ? 1200 : inc.severity === "High" ? 800 : 500;
        L.circle([inc.lat, inc.lng], {
          radius: radiusMeters,
          color,
          weight: isSelected ? 2 : 1.2,
          opacity: isSelected ? 0.9 : 0.45,
          fillColor: color,
          fillOpacity: isSelected ? 0.18 : 0.09,
          dashArray: inc.status === "Contained" ? "6 6" : undefined,
        }).addTo(layer);
      }

      const iconHtml = `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
          ${
            inc.severity === "Critical" && inc.status === "Active"
              ? `<span class="tactical-ping" style="position:absolute;width:22px;height:22px;border-radius:9999px;background:${color};opacity:0.35;"></span>`
              : ""
          }
          <span style="width:${isSelected ? 16 : 12}px;height:${
        isSelected ? 16 : 12
      }px;border-radius:9999px;background:${color};border:2px solid #000000;box-shadow:0 0 0 2px ${
        isSelected ? "#F8FAFC" : "rgba(255,255,255,0.25)"
      };"></span>
        </div>
      `;

      const icon = L.divIcon({
        className: "disasteros-marker",
        html: iconHtml,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([inc.lat, inc.lng], { icon }).addTo(layer);
      marker.bindTooltip(
        `<div style="font-family:monospace;font-size:11px;">
          <strong>${inc.code}</strong> · ${inc.type}<br/>
          ${inc.location} (${inc.severity})
        </div>`,
        { direction: "top", offset: [0, -10] }
      );
      marker.on("click", () => {
        if (!pickModeRef.current) {
          onSelectIncident(inc);
        }
      });
    });
  }, [incidents, selectedIncidentId, showPerimeters, onSelectIncident]);

  // Render shelters
  useEffect(() => {
    const layer = shelterLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (!showShelters) return;

    shelters.forEach((sh) => {
      const icon = L.divIcon({
        className: "disasteros-shelter",
        html: `<div style="width:22px;height:22px;border-radius:6px;background:#0A0A0C;border:1.5px solid #38BDF8;color:#38BDF8;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;font-family:monospace;box-shadow:0 4px 12px rgba(0,0,0,0.4);">H</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      L.marker([sh.lat, sh.lng], { icon })
        .addTo(layer)
        .bindPopup(
          `<div style="font-size:12px;line-height:1.45;">
            <div style="font-weight:600;color:#F8FAFC;">${sh.name}</div>
            <div style="color:#94A3B8;font-size:11px;">${sh.sector} · ${sh.status}</div>
            <div style="margin-top:6px;font-family:monospace;font-size:11px;">Occupancy: ${sh.occupied} / ${sh.capacity}</div>
          </div>`
        );
    });
  }, [shelters, showShelters]);

  // Pan to selected incident
  useEffect(() => {
    if (!mapRef.current || !selectedIncidentId) return;
    const target = incidents.find((i) => i.id === selectedIncidentId);
    if (target) {
      mapRef.current.flyTo([target.lat, target.lng], 13, { duration: 0.7 });
    }
  }, [selectedIncidentId, incidents]);

  // Simulated mobile rescue unit patrol around active critical incident
  useEffect(() => {
    const layer = unitLayerRef.current;
    if (!layer) return;
    let step = 0;

    const drawUnit = () => {
      layer.clearLayers();
      const active =
        incidents.find((i) => i.status === "Active") || incidents[0];
      if (!active) return;

      const angle = step * 0.35;
      const lat = active.lat + Math.sin(angle) * 0.006;
      const lng = active.lng + Math.cos(angle) * 0.006;

      const unitIcon = L.divIcon({
        className: "disasteros-unit",
        html: `<div style="padding:2px 8px;border-radius:9999px;background:#2563EB;color:#fff;font-size:10px;font-weight:600;font-family:monospace;white-space:nowrap;border:1px solid #000000;box-shadow:0 4px 12px rgba(37,99,235,0.45);">UNIT-A1</div>`,
        iconSize: [64, 20],
        iconAnchor: [32, 10],
      });

      L.marker([lat, lng], { icon: unitIcon }).addTo(layer);

      if (userCoords) {
        L.circleMarker(userCoords, {
          radius: 6,
          color: "#F8FAFC",
          weight: 2,
          fillColor: "#38BDF8",
          fillOpacity: 1,
        })
          .addTo(layer)
          .bindTooltip("Command Operator Location");
      }
    };

    drawUnit();
    const timer = setInterval(() => {
      step += 1;
      drawUnit();
    }, 3000);

    return () => clearInterval(timer);
  }, [incidents, userCoords]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const coords: [number, number] = [
        pos.coords.latitude,
        pos.coords.longitude,
      ];
      setUserCoords(coords);
      mapRef.current?.flyTo(coords, 13, { duration: 0.8 });
    });
  };

  const handleFitAll = () => {
    if (!mapRef.current || incidents.length === 0) return;
    const bounds = L.latLngBounds(incidents.map((i) => [i.lat, i.lng]));
    mapRef.current.fitBounds(bounds.pad(0.25));
  };

  return (
    <div className="relative h-full min-h-[500px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0A0A0C] shadow-2xl">
      <div
        ref={containerRef}
        className={`h-full min-h-[500px] w-full ${
          darkMap ? "leaflet-dark-tiles" : ""
        } ${pickMode ? "cursor-crosshair" : ""}`}
      />

      {/* Top-left Weather Telemetry HUD */}
      {weather && (
        <div className="pointer-events-auto absolute left-3.5 top-3.5 z-[400] flex flex-wrap items-center gap-3 rounded-full border border-white/10 bg-[#0A0A0C]/90 px-4 py-2 text-xs shadow-lg backdrop-blur-xl">
          <div className="flex items-center gap-1.5 text-[#F8FAFC]">
            <Thermometer className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span className="font-mono-tabular font-semibold">
              {weather.temperatureC}°C
            </span>
            <span className="text-[#94A3B8]">{weather.condition}</span>
          </div>
          <span className="h-3 w-px bg-white/15" />
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <Wind className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="font-mono-tabular">{weather.windSpeedKmh} km/h</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#94A3B8]">
            <CloudRain className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="font-mono-tabular">{weather.precipitationMm} mm</span>
          </div>
        </div>
      )}

      {/* Top-right Map Controls */}
      <div className="pointer-events-auto absolute right-3.5 top-3.5 z-[400] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTogglePickMode}
          className={`smooth-transition flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${
            pickMode
              ? "border-[#F43F5E]/60 bg-[#F43F5E]/20 text-[#F43F5E]"
              : "border-white/10 bg-[#0A0A0C]/90 text-[#F8FAFC] hover:border-white/25"
          }`}
          title="Click map to pin new incident coordinates"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {pickMode ? "Click Map to Pin..." : "Pin Coordinates"}
        </button>

        <button
          type="button"
          onClick={() => setShowShelters((s) => !s)}
          className={`smooth-transition flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${
            showShelters
              ? "border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#38BDF8]"
              : "border-white/10 bg-[#0A0A0C]/90 text-[#94A3B8] hover:text-[#F8FAFC]"
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          Shelters
        </button>

        <button
          type="button"
          onClick={() => setShowPerimeters((p) => !p)}
          className={`smooth-transition flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${
            showPerimeters
              ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
              : "border-white/10 bg-[#0A0A0C]/90 text-[#94A3B8] hover:text-[#F8FAFC]"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Zones
        </button>

        <button
          type="button"
          onClick={() => setShowRiskZones((r) => !r)}
          className={`smooth-transition flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${
            showRiskZones
              ? "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#F43F5E]"
              : "border-white/10 bg-[#0A0A0C]/90 text-[#94A3B8] hover:text-[#F8FAFC]"
          }`}
        >
          Risk ({riskHorizon})
        </button>

        <button
          type="button"
          onClick={() => setDarkMap((d) => !d)}
          className="smooth-transition rounded-full border border-white/10 bg-[#0A0A0C]/90 p-2 text-[#94A3B8] shadow-lg backdrop-blur-xl hover:border-white/25 hover:text-[#F8FAFC]"
          title="Toggle Dark / Street Map"
        >
          <SunMoon className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          className="smooth-transition rounded-full border border-white/10 bg-[#0A0A0C]/90 p-2 text-[#94A3B8] shadow-lg backdrop-blur-xl hover:border-white/25 hover:text-[#F8FAFC]"
          title="Center on my location"
        >
          <LocateFixed className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleFitAll}
          className="smooth-transition rounded-full border border-white/10 bg-[#0A0A0C]/90 p-2 text-[#94A3B8] shadow-lg backdrop-blur-xl hover:border-white/25 hover:text-[#F8FAFC]"
          title="Fit all active incidents"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-left Legend */}
      <div className="pointer-events-auto absolute bottom-3.5 left-3.5 z-[400] flex items-center gap-3.5 rounded-full border border-white/10 bg-[#0A0A0C]/90 px-4 py-1.5 text-[11px] text-[#94A3B8] shadow-lg backdrop-blur-xl">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#F43F5E]" /> Critical
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#F59E0B]" /> High
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" /> Medium
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" /> Resolved
        </span>
      </div>
    </div>
  );
}

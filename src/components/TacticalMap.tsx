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
} from "lucide-react";
import {
  Incident,
  ShelterSite,
  WeatherTelemetry,
} from "@/types/disaster";

interface TacticalMapProps {
  incidents: Incident[];
  shelters: ShelterSite[];
  selectedIncidentId: string | null;
  onSelectIncident: (incident: Incident) => void;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onMapPick: (lat: number, lng: number) => void;
  weather: WeatherTelemetry | null;
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "#FF453A",
  High: "#FF9F0A",
  Medium: "#0A84FF",
  Low: "#30D158",
};

export default function TacticalMap({
  incidents,
  shelters,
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
  const pickModeRef = useRef(pickMode);

  const [showShelters, setShowShelters] = useState(true);
  const [showPerimeters, setShowPerimeters] = useState(true);
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);

  useEffect(() => {
    pickModeRef.current = pickMode;
  }, [pickMode]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [12.9716, 77.5946],
      zoom: 11,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    incidentLayerRef.current = L.layerGroup().addTo(map);
    shelterLayerRef.current = L.layerGroup().addTo(map);
    unitLayerRef.current = L.layerGroup().addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onMapPick(
          Number(e.latlng.lat.toFixed(5)),
          Number(e.latlng.lng.toFixed(5))
        );
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [onMapPick]);

  // Render incidents & perimeter rings
  useEffect(() => {
    const layer = incidentLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    incidents.forEach((inc) => {
      const color =
        inc.status === "Resolved"
          ? "#30D158"
          : SEVERITY_COLORS[inc.severity] || "#0A84FF";
      const isSelected = inc.id === selectedIncidentId;

      if (showPerimeters && inc.status !== "Resolved") {
        const radiusMeters =
          inc.severity === "Critical" ? 1200 : inc.severity === "High" ? 800 : 500;
        L.circle([inc.lat, inc.lng], {
          radius: radiusMeters,
          color,
          weight: isSelected ? 2 : 1,
          opacity: isSelected ? 0.85 : 0.4,
          fillColor: color,
          fillOpacity: isSelected ? 0.16 : 0.08,
          dashArray: inc.status === "Contained" ? "6 6" : undefined,
        }).addTo(layer);
      }

      const iconHtml = `
        <div style="position:relative;display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
          ${
            inc.severity === "Critical" && inc.status === "Active"
              ? `<span style="position:absolute;width:26px;height:26px;border-radius:9999px;background:${color};opacity:0.28;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
              : ""
          }
          <span style="width:${isSelected ? 16 : 12}px;height:${
        isSelected ? 16 : 12
      }px;border-radius:9999px;background:${color};border:2px solid #0A0C0F;box-shadow:0 0 0 2px ${
        isSelected ? "#F0F4F8" : "rgba(255,255,255,0.2)"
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
        html: `<div style="width:20px;height:20px;border-radius:4px;background:#11151B;border:1.5px solid #0A84FF;color:#0A84FF;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;font-family:monospace;">H</div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      L.marker([sh.lat, sh.lng], { icon })
        .addTo(layer)
        .bindPopup(
          `<div style="font-size:12px;line-height:1.4;">
            <div style="font-weight:600;color:#F0F4F8;">${sh.name}</div>
            <div style="color:#8B96A5;font-size:11px;">${sh.sector} · ${sh.status}</div>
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
        html: `<div style="padding:2px 6px;border-radius:4px;background:#0A84FF;color:#fff;font-size:10px;font-weight:600;font-family:monospace;white-space:nowrap;border:1px solid #0A0C0F;box-shadow:0 2px 8px rgba(0,0,0,0.6);">UNIT-A1</div>`,
        iconSize: [58, 18],
        iconAnchor: [29, 9],
      });

      L.marker([lat, lng], { icon: unitIcon }).addTo(layer);

      if (userCoords) {
        L.circleMarker(userCoords, {
          radius: 6,
          color: "#F0F4F8",
          weight: 2,
          fillColor: "#0A84FF",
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
    <div className="relative h-full min-h-[480px] w-full overflow-hidden rounded-lg border border-[#1C222B] bg-[#0A0C0F]">
      <div
        ref={containerRef}
        className={`h-full w-full ${pickMode ? "cursor-crosshair" : ""}`}
      />

      {/* Top-left Weather Telemetry HUD */}
      {weather && (
        <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-3 rounded-md border border-[#1C222B] bg-[#11151B]/90 px-3 py-2 text-xs backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-[#F0F4F8]">
            <Thermometer className="h-3.5 w-3.5 text-[#FF9F0A]" />
            <span className="font-mono-tabular font-medium">
              {weather.temperatureC}°C
            </span>
            <span className="text-[#8B96A5]">{weather.condition}</span>
          </div>
          <span className="h-3 w-px bg-[#1C222B]" />
          <div className="flex items-center gap-1.5 text-[#8B96A5]">
            <Wind className="h-3.5 w-3.5 text-[#0A84FF]" />
            <span className="font-mono-tabular">{weather.windSpeedKmh} km/h</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#8B96A5]">
            <CloudRain className="h-3.5 w-3.5 text-[#0A84FF]" />
            <span className="font-mono-tabular">{weather.precipitationMm} mm</span>
          </div>
        </div>
      )}

      {/* Top-right Map Controls */}
      <div className="pointer-events-auto absolute right-3 top-3 z-[400] flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePickMode}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
            pickMode
              ? "border-[#FF453A] bg-[#FF453A]/20 text-[#FF453A]"
              : "border-[#1C222B] bg-[#11151B]/90 text-[#F0F4F8] hover:border-[#2A3340]"
          }`}
          title="Click map to pin new incident coordinates"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {pickMode ? "Click Map to Pin..." : "Pin Coordinates"}
        </button>

        <button
          type="button"
          onClick={() => setShowShelters((s) => !s)}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
            showShelters
              ? "border-[#0A84FF]/50 bg-[#0A84FF]/15 text-[#0A84FF]"
              : "border-[#1C222B] bg-[#11151B]/90 text-[#8B96A5] hover:text-[#F0F4F8]"
          }`}
        >
          <Shield className="h-3.5 w-3.5" />
          Shelters
        </button>

        <button
          type="button"
          onClick={() => setShowPerimeters((p) => !p)}
          className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
            showPerimeters
              ? "border-[#FF9F0A]/50 bg-[#FF9F0A]/15 text-[#FF9F0A]"
              : "border-[#1C222B] bg-[#11151B]/90 text-[#8B96A5] hover:text-[#F0F4F8]"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Zones
        </button>

        <button
          type="button"
          onClick={handleLocateMe}
          className="rounded-md border border-[#1C222B] bg-[#11151B]/90 p-1.5 text-[#8B96A5] transition hover:border-[#2A3340] hover:text-[#F0F4F8]"
          title="Center on my location"
        >
          <LocateFixed className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleFitAll}
          className="rounded-md border border-[#1C222B] bg-[#11151B]/90 p-1.5 text-[#8B96A5] transition hover:border-[#2A3340] hover:text-[#F0F4F8]"
          title="Fit all active incidents"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-left Legend */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] flex items-center gap-3 rounded-md border border-[#1C222B] bg-[#11151B]/90 px-3 py-1.5 text-[11px] text-[#8B96A5] backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FF453A]" /> Critical
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FF9F0A]" /> High
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#0A84FF]" /> Medium
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#30D158]" /> Resolved
        </span>
      </div>
    </div>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  Bot,
  Clock,
  Layers,
  Map as MapIcon,
  Plus,
  Radio,
  RotateCcw,
  Truck,
} from "lucide-react";
import {
  DispatchEvent,
  Incident,
  IncidentStatus,
  IncidentType,
  ResourceAllocation,
  ResourceInventoryItem,
  ResourceKey,
  ShelterSite,
  WeatherTelemetry,
} from "@/types/disaster";
import {
  INITIAL_EVENTS,
  INITIAL_INCIDENTS,
  INITIAL_RESOURCES,
  INITIAL_SHELTERS,
} from "@/lib/seed-data";
import { triageIncidentInput } from "@/lib/tactical-engine";
import IncidentsView from "@/components/IncidentsView";
import ResourcesView from "@/components/ResourcesView";
import CopilotView from "@/components/CopilotView";
import IncidentDrawer from "@/components/IncidentDrawer";
import ReportIncidentModal from "@/components/ReportIncidentModal";

const TacticalMap = dynamic(() => import("@/components/TacticalMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[480px] w-full items-center justify-center rounded-lg border border-[#1C222B] bg-[#0A0C0F] text-xs text-[#8B96A5]">
      Initializing tactical map tiles...
    </div>
  ),
});

type ActiveTab = "map" | "incidents" | "resources" | "copilot";

const STORAGE_KEY = "disasteros_v2_state";

interface ToastItem {
  id: string;
  message: string;
  tone: "info" | "success" | "warning" | "critical";
}

export default function DisasterOSApp() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab") as ActiveTab | null;
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    initialTabParam &&
      ["map", "incidents", "resources", "copilot"].includes(initialTabParam)
      ? initialTabParam
      : "map"
  );
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [resources, setResources] =
    useState<ResourceInventoryItem[]>(INITIAL_RESOURCES);
  const [shelters, setShelters] = useState<ShelterSite[]>(INITIAL_SHELTERS);
  const [events, setEvents] = useState<DispatchEvent[]>(INITIAL_EVENTS);

  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null
  );
  const [drawerIncidentId, setDrawerIncidentId] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [weather, setWeather] = useState<WeatherTelemetry | null>(null);
  const [clockText, setClockText] = useState<string>("--:--:--");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const pushToast = useCallback(
    (message: string, tone: ToastItem["tone"] = "info") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const logEvent = useCallback(
    (
      message: string,
      level: DispatchEvent["level"] = "info",
      incident?: { id: string; code: string }
    ) => {
      const evt: DispatchEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        incidentId: incident?.id,
        incidentCode: incident?.code,
        level,
        message,
        actor: "Command",
      };
      setEvents((prev) => [evt, ...prev].slice(0, 40));
    },
    []
  );

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.incidents)) setIncidents(parsed.incidents);
        if (Array.isArray(parsed.resources)) setResources(parsed.resources);
        if (Array.isArray(parsed.shelters)) setShelters(parsed.shelters);
        if (Array.isArray(parsed.events)) setEvents(parsed.events);
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ incidents, resources, shelters, events })
      );
    } catch {
      // ignore quota issues
    }
  }, [incidents, resources, shelters, events, hydrated]);

  // Live clock
  useEffect(() => {
    const tick = () => {
      setClockText(
        new Date().toLocaleTimeString([], {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Live Open-Meteo weather telemetry
  useEffect(() => {
    const selected = incidents.find((i) => i.id === selectedIncidentId);
    const lat = selected?.lat ?? 12.9716;
    const lng = selected?.lng ?? 77.5946;
    fetch(`/api/weather?lat=${lat}&lng=${lng}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setWeather(data);
      })
      .catch(() => {});
  }, [selectedIncidentId, incidents]);

  const drawerIncident = useMemo(
    () => incidents.find((i) => i.id === drawerIncidentId) || null,
    [incidents, drawerIncidentId]
  );

  const metrics = useMemo(() => {
    const active = incidents.filter((i) => i.status !== "Resolved");
    const critical = active.filter((i) => i.severity === "Critical").length;
    const people = incidents.reduce((sum, i) => sum + i.peopleAffected, 0);
    const deployedUnits = resources
      .filter((r) => r.category === "fleet")
      .reduce((sum, r) => sum + r.deployed, 0);
    return {
      activeCount: active.length,
      criticalCount: critical,
      peopleAssisted: people,
      deployedUnits,
    };
  }, [incidents, resources]);

  const handleSelectIncident = useCallback((inc: Incident) => {
    setSelectedIncidentId(inc.id);
    setDrawerIncidentId(inc.id);
  }, []);

  const handleMapPick = useCallback(
    (lat: number, lng: number) => {
      setPickedCoords({ lat, lng });
      setPickMode(false);
      setReportModalOpen(true);
      pushToast(`Pinned coordinates ${lat.toFixed(4)}, ${lng.toFixed(4)}`, "info");
    },
    [pushToast]
  );

  const handleReportSubmit = useCallback(
    (payload: {
      type: IncidentType;
      location: string;
      sector: string;
      peopleAffected: number;
      description: string;
      lat: number;
      lng: number;
    }) => {
      const triage = triageIncidentInput({
        type: payload.type,
        location: payload.location,
        peopleAffected: payload.peopleAffected,
        description: payload.description,
        resources,
      });

      const nextNum = 101 + incidents.length;
      const code = `INC-${nextNum}`;
      const id = `inc-${Date.now()}`;

      // Allocate available units up to recommended amount
      const allocated: ResourceAllocation = {
        ambulances: 0,
        fireTrucks: 0,
        rescueTeams: 0,
        boats: 0,
        helicopters: 0,
        medicalKits: 0,
        foodKits: 0,
      };

      setResources((prev) =>
        prev.map((item) => {
          const k = item.key as keyof ResourceAllocation;
          if (!(k in allocated)) return item;
          const wanted = triage.recommendedUnits[k] || 0;
          const granted = Math.min(item.available, wanted);
          allocated[k] = granted;
          return {
            ...item,
            available: item.available - granted,
            deployed: item.deployed + granted,
          };
        })
      );

      const now = new Date().toISOString();
      const newIncident: Incident = {
        id,
        code,
        type: payload.type,
        location: payload.location,
        sector: payload.sector,
        lat: payload.lat,
        lng: payload.lng,
        peopleAffected: payload.peopleAffected,
        severity: triage.severity,
        status: "Active",
        description: payload.description,
        reportedAt: now,
        updatedAt: now,
        aiConfidence: triage.aiConfidence,
        priorityScore: triage.priorityScore,
        assignedUnits: allocated,
        recommendedPlan: triage.recommendedPlan,
      };

      setIncidents((prev) => [newIncident, ...prev]);
      setSelectedIncidentId(id);
      setDrawerIncidentId(id);
      setActiveTab("map");

      logEvent(
        `Logged ${code} (${payload.type}) at ${payload.location} — auto-dispatched initial units`,
        triage.severity === "Critical" ? "critical" : "warning",
        { id, code }
      );
      pushToast(`${code} logged and triaged (${triage.severity})`, "critical");
    },
    [incidents.length, logEvent, pushToast, resources]
  );

  const handleUpdateStatus = useCallback(
    (incidentId: string, newStatus: IncidentStatus) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target || target.status === newStatus) return;

      if (newStatus === "Resolved") {
        // Return assigned units back to reserve pool
        setResources((prev) =>
          prev.map((item) => {
            const k = item.key as keyof ResourceAllocation;
            const qty = target.assignedUnits[k] || 0;
            if (qty <= 0) return item;
            return {
              ...item,
              available: Math.min(item.total, item.available + qty),
              deployed: Math.max(0, item.deployed - qty),
            };
          })
        );
      }

      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                status: newStatus,
                updatedAt: new Date().toISOString(),
                assignedUnits:
                  newStatus === "Resolved"
                    ? {
                        ambulances: 0,
                        fireTrucks: 0,
                        rescueTeams: 0,
                        boats: 0,
                        helicopters: 0,
                        medicalKits: 0,
                        foodKits: 0,
                      }
                    : inc.assignedUnits,
              }
            : inc
        )
      );

      logEvent(
        `${target.code} transitioned to ${newStatus}`,
        newStatus === "Resolved" ? "success" : "info",
        { id: target.id, code: target.code }
      );
      pushToast(
        `${target.code} marked ${newStatus}`,
        newStatus === "Resolved" ? "success" : "info"
      );
    },
    [incidents, logEvent, pushToast]
  );

  const handleAdjustUnit = useCallback(
    (incidentId: string, unitKey: keyof ResourceAllocation, delta: number) => {
      const inv = resources.find((r) => r.key === unitKey);
      if (!inv) return;
      if (delta > 0 && inv.available < delta) {
        pushToast(`Insufficient ${inv.label} in reserve`, "warning");
        return;
      }

      setResources((prev) =>
        prev.map((r) =>
          r.key === unitKey
            ? {
                ...r,
                available: Math.max(0, r.available - delta),
                deployed: Math.max(0, r.deployed + delta),
              }
            : r
        )
      );

      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                updatedAt: new Date().toISOString(),
                assignedUnits: {
                  ...inc.assignedUnits,
                  [unitKey]: Math.max(0, (inc.assignedUnits[unitKey] || 0) + delta),
                },
              }
            : inc
        )
      );

      const target = incidents.find((i) => i.id === incidentId);
      if (target) {
        logEvent(
          `${delta > 0 ? "Dispatched" : "Recalled"} ${Math.abs(delta)} ${inv.label} ${delta > 0 ? "to" : "from"} ${target.code}`,
          "info",
          { id: target.id, code: target.code }
        );
      }
    },
    [incidents, logEvent, pushToast, resources]
  );

  const handleExecuteRecommendedDispatch = useCallback(
    (incidentId: string, units: Partial<ResourceAllocation>) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) return;

      const applied: Partial<ResourceAllocation> = {};
      setResources((prev) =>
        prev.map((item) => {
          const k = item.key as keyof ResourceAllocation;
          const reqQty = units[k] || 0;
          if (reqQty <= 0) return item;
          const grant = Math.min(item.available, reqQty);
          applied[k] = grant;
          return {
            ...item,
            available: item.available - grant,
            deployed: item.deployed + grant,
          };
        })
      );

      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                updatedAt: new Date().toISOString(),
                assignedUnits: {
                  ambulances:
                    inc.assignedUnits.ambulances + (applied.ambulances || 0),
                  fireTrucks:
                    inc.assignedUnits.fireTrucks + (applied.fireTrucks || 0),
                  rescueTeams:
                    inc.assignedUnits.rescueTeams + (applied.rescueTeams || 0),
                  boats: inc.assignedUnits.boats + (applied.boats || 0),
                  helicopters:
                    inc.assignedUnits.helicopters + (applied.helicopters || 0),
                  medicalKits:
                    inc.assignedUnits.medicalKits + (applied.medicalKits || 0),
                  foodKits: inc.assignedUnits.foodKits + (applied.foodKits || 0),
                },
              }
            : inc
        )
      );

      logEvent(
        `Copilot dispatch executed for ${target.code}`,
        "success",
        { id: target.id, code: target.code }
      );
      pushToast(`Dispatched recommended units to ${target.code}`, "success");
    },
    [incidents, logEvent, pushToast]
  );

  const handleRestockResource = useCallback(
    (key: ResourceKey, amount: number) => {
      setResources((prev) =>
        prev.map((r) =>
          r.key === key
            ? { ...r, total: r.total + amount, available: r.available + amount }
            : r
        )
      );
      pushToast(`Added +${amount} reserve capacity`, "success");
    },
    [pushToast]
  );

  const handleAdjustShelterOccupancy = useCallback(
    (shelterId: string, delta: number) => {
      setShelters((prev) =>
        prev.map((sh) => {
          if (sh.id !== shelterId) return sh;
          const occupied = Math.max(0, Math.min(sh.capacity, sh.occupied + delta));
          const ratio = occupied / sh.capacity;
          const status =
            ratio >= 0.98 ? "Full" : ratio >= 0.8 ? "Near Capacity" : "Open";
          return { ...sh, occupied, status };
        })
      );
    },
    []
  );

  const handleExportCsv = useCallback(() => {
    const header = [
      "Code",
      "Type",
      "Location",
      "Sector",
      "Severity",
      "PriorityScore",
      "Status",
      "PeopleAffected",
      "Latitude",
      "Longitude",
      "ReportedAt",
    ].join(",");
    const rows = incidents.map((i) =>
      [
        i.code,
        `"${i.type}"`,
        `"${i.location.replace(/"/g, '""')}"`,
        `"${i.sector}"`,
        i.severity,
        i.priorityScore,
        i.status,
        i.peopleAffected,
        i.lat,
        i.lng,
        i.reportedAt,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `disasteros-sitrep-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Exported SitRep CSV", "success");
  }, [incidents, pushToast]);

  const handleExportJson = useCallback(() => {
    const payload = {
      generatedAt: new Date().toISOString(),
      weather,
      metrics,
      incidents,
      resources,
      shelters,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `disasteros-sitrep-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast("Exported full SitRep JSON", "success");
  }, [incidents, metrics, pushToast, resources, shelters, weather]);

  const handleResetDemo = useCallback(() => {
    setIncidents(INITIAL_INCIDENTS);
    setResources(INITIAL_RESOURCES);
    setShelters(INITIAL_SHELTERS);
    setEvents(INITIAL_EVENTS);
    setSelectedIncidentId(null);
    setDrawerIncidentId(null);
    localStorage.removeItem(STORAGE_KEY);
    pushToast("Command state reset to baseline", "info");
  }, [pushToast]);

  const sortedQueue = useMemo(
    () =>
      [...incidents]
        .filter((i) => i.status !== "Resolved")
        .sort((a, b) => b.priorityScore - a.priorityScore),
    [incidents]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#060911] text-[#F8FAFC]">
      {/* Top Command Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060911]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="smooth-transition flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0D131F] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-white/25 hover:text-[#F8FAFC]"
              title="Back to Project Overview"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Overview</span>
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white shadow-[0_4px_12px_rgba(244,63,94,0.35)]">
                <Radio className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold text-[#F8FAFC]">
                Disaster<span className="text-[#F43F5E]">OS</span>
              </span>
            </div>

            <nav className="flex items-center gap-1 rounded-full border border-white/10 bg-[#0D131F] p-1">
              {[
                { id: "map", label: "Command Map", icon: MapIcon },
                { id: "incidents", label: "Incidents", icon: AlertOctagon },
                { id: "resources", label: "Resources & Fleet", icon: Truck },
                { id: "copilot", label: "Triage Copilot", icon: Bot },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as ActiveTab)}
                    className={`smooth-transition flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium ${
                      active
                        ? "bg-[#1E293B] text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                        : "text-[#94A3B8] hover:text-[#F8FAFC]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 rounded-full border border-white/10 bg-[#0D131F] px-3.5 py-1.5 text-xs md:flex">
              <span className="flex items-center gap-1.5 text-[#10B981]">
                <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                ONLINE
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span className="flex items-center gap-1.5 font-mono-tabular text-[#94A3B8]">
                <Clock className="h-3.5 w-3.5" />
                {clockText}
              </span>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className="smooth-transition rounded-full border border-white/12 bg-[#0D131F] p-2 text-[#94A3B8] hover:border-white/25 hover:text-[#F8FAFC]"
              title="Reset baseline demo state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setPickedCoords(null);
                setReportModalOpen(true);
              }}
              className="smooth-transition flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(244,63,94,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Report Incident
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4 sm:px-6">
        {/* Compact Operational Telemetry Strip */}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-[#1C222B] bg-[#11151B] px-4 py-3">
            <div className="text-xs text-[#8B96A5]">Active Incidents</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F0F4F8]">
                {metrics.activeCount}
              </span>
              <span className="font-mono-tabular text-xs text-[#FF453A]">
                {metrics.criticalCount} critical
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#1C222B] bg-[#11151B] px-4 py-3">
            <div className="text-xs text-[#8B96A5]">Units Deployed</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F0F4F8]">
                {metrics.deployedUnits}
              </span>
              <span className="text-xs text-[#0A84FF]">Active fleet</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#1C222B] bg-[#11151B] px-4 py-3">
            <div className="text-xs text-[#8B96A5]">Citizens Assisted</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F0F4F8]">
                {metrics.peopleAssisted}
              </span>
              <span className="text-xs text-[#30D158]">Tracked across sectors</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#1C222B] bg-[#11151B] px-4 py-3">
            <div className="text-xs text-[#8B96A5]">Weather Advisory</div>
            <div className="mt-1 truncate text-sm font-medium text-[#F0F4F8]">
              {weather ? weather.condition : "Syncing telemetry..."}
            </div>
            <div className="truncate text-[11px] text-[#8B96A5]">
              {weather ? weather.riskAdvisory : "Open-Meteo live feed"}
            </div>
          </div>
        </div>

        {/* Active View */}
        {activeTab === "map" && (
          <div className="animate-enter grid gap-4 lg:grid-cols-12">
            {/* Map Canvas */}
            <div className="h-[560px] lg:col-span-8 lg:h-[640px]">
              <TacticalMap
                incidents={incidents}
                shelters={shelters}
                selectedIncidentId={selectedIncidentId}
                onSelectIncident={handleSelectIncident}
                pickMode={pickMode}
                onTogglePickMode={() => setPickMode((p) => !p)}
                onMapPick={handleMapPick}
                weather={weather}
              />
            </div>

            {/* Right Operations Rail */}
            <div className="flex flex-col gap-4 lg:col-span-4">
              {/* Priority Queue */}
              <div className="flex flex-1 flex-col rounded-lg border border-[#1C222B] bg-[#11151B]">
                <div className="flex items-center justify-between border-b border-[#1C222B] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F0F4F8]">
                    <Layers className="h-3.5 w-3.5 text-[#FF453A]" />
                    Priority Incident Queue
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#8B96A5]">
                    {sortedQueue.length} open
                  </span>
                </div>

                <div className="max-h-[300px] divide-y divide-[#1C222B] overflow-y-auto">
                  {sortedQueue.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#8B96A5]">
                      All incidents resolved.
                    </div>
                  ) : (
                    sortedQueue.map((inc) => {
                      const selected = inc.id === selectedIncidentId;
                      return (
                        <button
                          key={inc.id}
                          type="button"
                          onClick={() => handleSelectIncident(inc)}
                          className={`w-full px-4 py-3 text-left transition hover:bg-[#171C24] ${
                            selected ? "bg-[#171C24]" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-xs font-semibold text-[#F0F4F8]">
                                {inc.code}
                              </span>
                              <span className="text-xs font-medium text-[#F0F4F8]">
                                {inc.type}
                              </span>
                            </div>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                inc.severity === "Critical"
                                  ? "bg-[#FF453A]/15 text-[#FF453A]"
                                  : inc.severity === "High"
                                    ? "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                                    : "bg-[#0A84FF]/15 text-[#0A84FF]"
                              }`}
                            >
                              {inc.severity}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#8B96A5]">
                            <span className="truncate pr-2">{inc.location}</span>
                            <span className="font-mono-tabular shrink-0">
                              {inc.peopleAffected} ppl · {inc.status}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Live Dispatch Log */}
              <div className="flex flex-1 flex-col rounded-lg border border-[#1C222B] bg-[#11151B]">
                <div className="flex items-center justify-between border-b border-[#1C222B] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F0F4F8]">
                    <Activity className="h-3.5 w-3.5 text-[#0A84FF]" />
                    Dispatch & Telemetry Log
                  </div>
                </div>
                <div className="max-h-[260px] divide-y divide-[#1C222B] overflow-y-auto">
                  {events.map((evt) => (
                    <div key={evt.id} className="px-4 py-2.5 text-xs">
                      <div className="flex items-center justify-between text-[10px] text-[#8B96A5]">
                        <span className="font-mono-tabular">
                          {new Date(evt.timestamp).toLocaleTimeString([], {
                            hour12: false,
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                        <span
                          className={
                            evt.level === "critical"
                              ? "text-[#FF453A]"
                              : evt.level === "warning"
                                ? "text-[#FF9F0A]"
                                : evt.level === "success"
                                  ? "text-[#30D158]"
                                  : "text-[#0A84FF]"
                          }
                        >
                          {evt.actor}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[#F0F4F8]/90">
                        {evt.message}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "incidents" && (
          <IncidentsView
            incidents={incidents}
            onSelectIncident={handleSelectIncident}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
          />
        )}

        {activeTab === "resources" && (
          <ResourcesView
            resources={resources}
            shelters={shelters}
            onRestockResource={handleRestockResource}
            onAdjustShelterOccupancy={handleAdjustShelterOccupancy}
          />
        )}

        {activeTab === "copilot" && (
          <CopilotView
            incidents={incidents}
            resources={resources}
            weather={weather}
            onExecuteRecommendedDispatch={handleExecuteRecommendedDispatch}
          />
        )}
      </main>

      {/* Incident Dispatch Drawer */}
      <IncidentDrawer
        incident={drawerIncident}
        resources={resources}
        onClose={() => setDrawerIncidentId(null)}
        onUpdateStatus={handleUpdateStatus}
        onAdjustUnit={handleAdjustUnit}
      />

      {/* Report Modal */}
      <ReportIncidentModal
        open={reportModalOpen}
        initialCoords={pickedCoords}
        onClose={() => setReportModalOpen(false)}
        onSubmit={handleReportSubmit}
      />

      {/* Non-blocking Toasts */}
      <div className="fixed bottom-4 right-4 z-[1100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-md border px-3.5 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${
              t.tone === "critical"
                ? "border-[#FF453A]/40 bg-[#11151B]/95 text-[#FF453A]"
                : t.tone === "warning"
                  ? "border-[#FF9F0A]/40 bg-[#11151B]/95 text-[#FF9F0A]"
                  : t.tone === "success"
                    ? "border-[#30D158]/40 bg-[#11151B]/95 text-[#30D158]"
                    : "border-[#2A3340] bg-[#11151B]/95 text-[#F0F4F8]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

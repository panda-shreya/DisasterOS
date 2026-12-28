"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  BarChart3,
  BellRing,
  Bot,
  Clock,
  CloudOff,
  Layers,
  Map as MapIcon,
  Plus,
  Radio,
  RotateCcw,
  Shield,
  Truck,
  Wifi,
} from "lucide-react";
import {
  AgencyRole,
  AuditEntry,
  CitizenReport,
  DispatchEvent,
  Incident,
  IncidentStatus,
  IncidentType,
  MutualAidRequest,
  OptimizedRoute,
  PublicWarningAlert,
  ResourceAllocation,
  ResourceInventoryItem,
  ResourceKey,
  RiskZoneForecast,
  ShelterSite,
  SupplyChainItem,
  WeatherTelemetry,
} from "@/types/disaster";
import {
  INITIAL_AUDIT_LOG,
  INITIAL_CITIZEN_REPORTS,
  INITIAL_EVENTS,
  INITIAL_INCIDENTS,
  INITIAL_MUTUAL_AID,
  INITIAL_RESOURCES,
  INITIAL_SHELTERS,
  INITIAL_SUPPLY_CHAIN,
  INITIAL_WARNINGS,
} from "@/lib/seed-data";
import { triageIncidentInput } from "@/lib/tactical-engine";
import { computePredictiveRiskZones } from "@/lib/risk-engine";
import { computeOptimalRoute } from "@/lib/routing-engine";
import {
  clearOfflineQueue,
  createAuditEntry,
  enqueueOfflineItem,
  getOfflineQueue,
} from "@/lib/audit-offline";
import IncidentsView from "@/components/IncidentsView";
import ResourcesView from "@/components/ResourcesView";
import SupplyChainPanel from "@/components/SupplyChainPanel";
import CopilotView from "@/components/CopilotView";
import SimulationRiskView from "@/components/SimulationRiskView";
import WarningsCitizenView from "@/components/WarningsCitizenView";
import AnalyticsAuditView from "@/components/AnalyticsAuditView";
import IncidentDrawer from "@/components/IncidentDrawer";
import ReportIncidentModal from "@/components/ReportIncidentModal";

const TacticalMap = dynamic(() => import("@/components/TacticalMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[500px] w-full items-center justify-center rounded-2xl border border-white/10 bg-[#0D131F] text-xs text-[#94A3B8]">
      Initializing tactical map tiles...
    </div>
  ),
});

type ActiveTab =
  | "map"
  | "incidents"
  | "resources"
  | "copilot"
  | "simulation"
  | "warnings"
  | "analytics";

const STORAGE_KEY = "disasteros_v3_state";

const AGENCIES: AgencyRole[] = [
  "State SDRF",
  "Fire Dept",
  "EMS / Ambulance",
  "Police",
  "NGO / Volunteers",
];

interface ToastItem {
  id: string;
  message: string;
  tone: "info" | "success" | "warning" | "critical";
}

export default function DisasterOSApp() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab") as ActiveTab | null;
  const validTabs: ActiveTab[] = [
    "map",
    "incidents",
    "resources",
    "copilot",
    "simulation",
    "warnings",
    "analytics",
  ];
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    initialTabParam && validTabs.includes(initialTabParam)
      ? initialTabParam
      : "map"
  );

  const [currentAgency, setCurrentAgency] = useState<AgencyRole>("State SDRF");
  const [incidents, setIncidents] = useState<Incident[]>(INITIAL_INCIDENTS);
  const [resources, setResources] =
    useState<ResourceInventoryItem[]>(INITIAL_RESOURCES);
  const [shelters, setShelters] = useState<ShelterSite[]>(INITIAL_SHELTERS);
  const [events, setEvents] = useState<DispatchEvent[]>(INITIAL_EVENTS);
  const [supplies, setSupplies] =
    useState<SupplyChainItem[]>(INITIAL_SUPPLY_CHAIN);
  const [mutualAid, setMutualAid] =
    useState<MutualAidRequest[]>(INITIAL_MUTUAL_AID);
  const [warnings, setWarnings] =
    useState<PublicWarningAlert[]>(INITIAL_WARNINGS);
  const [citizenReports, setCitizenReports] = useState<CitizenReport[]>(
    INITIAL_CITIZEN_REPORTS
  );
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(INITIAL_AUDIT_LOG);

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
  const [riskHorizon, setRiskHorizon] = useState<"1h" | "3h" | "6h" | "12h">(
    "3h"
  );
  const [optimizedRoute, setOptimizedRoute] = useState<OptimizedRoute | null>(
    null
  );
  const [isOffline, setIsOffline] = useState(false);
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);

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

  const appendAudit = useCallback(
    (
      action: string,
      targetCode: string,
      beforeState: string,
      afterState: string
    ) => {
      setAuditLog((prev) => [
        createAuditEntry({
          prevLog: prev,
          actor: `${currentAgency} Lead`,
          agency: currentAgency,
          action,
          targetCode,
          beforeState,
          afterState,
        }),
        ...prev,
      ]);
    },
    [currentAgency]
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
        actor: currentAgency,
      };
      setEvents((prev) => [evt, ...prev].slice(0, 40));
    },
    [currentAgency]
  );

  // Register Service Worker & BroadcastChannel
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Sync offline IndexedDB queue when back online
  useEffect(() => {
    if (!isOffline && offlineQueueCount > 0) {
      clearOfflineQueue().then(() => {
        setOfflineQueueCount(0);
        pushToast(
          `Synced ${offlineQueueCount} offline field updates`,
          "success"
        );
      });
    }
  }, [isOffline, offlineQueueCount, pushToast]);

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
        if (Array.isArray(parsed.supplies)) setSupplies(parsed.supplies);
        if (Array.isArray(parsed.mutualAid)) setMutualAid(parsed.mutualAid);
        if (Array.isArray(parsed.warnings)) setWarnings(parsed.warnings);
        if (Array.isArray(parsed.citizenReports))
          setCitizenReports(parsed.citizenReports);
        if (Array.isArray(parsed.auditLog)) setAuditLog(parsed.auditLog);
      }
      getOfflineQueue().then((q) => setOfflineQueueCount(q.length));
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          incidents,
          resources,
          shelters,
          events,
          supplies,
          mutualAid,
          warnings,
          citizenReports,
          auditLog,
        })
      );
    } catch {
      // ignore
    }
  }, [
    incidents,
    resources,
    shelters,
    events,
    supplies,
    mutualAid,
    warnings,
    citizenReports,
    auditLog,
    hydrated,
  ]);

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

  useEffect(() => {
    if (isOffline) return;
    const selected = incidents.find((i) => i.id === selectedIncidentId);
    const lat = selected?.lat ?? 12.9716;
    const lng = selected?.lng ?? 77.5946;
    fetch(`/api/weather?lat=${lat}&lng=${lng}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setWeather(data);
      })
      .catch(() => {});
  }, [selectedIncidentId, incidents, isOffline]);

  const riskZones: RiskZoneForecast[] = useMemo(
    () => computePredictiveRiskZones(weather, incidents),
    [weather, incidents]
  );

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
    async (payload: {
      type: IncidentType;
      location: string;
      sector: string;
      peopleAffected: number;
      description: string;
      lat: number;
      lng: number;
      imageName?: string;
      source?: "Operator" | "Multimodal AI";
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
        acknowledgedAt: now,
        aiConfidence: triage.aiConfidence,
        priorityScore: triage.priorityScore,
        assignedUnits: allocated,
        assignedAgency: currentAgency,
        recommendedPlan: triage.recommendedPlan,
        comments: [],
        imageName: payload.imageName,
        source: payload.source || "Operator",
      };

      if (isOffline) {
        await enqueueOfflineItem({
          id: `off-${Date.now()}`,
          actionType: "LOG_INCIDENT",
          payload: newIncident,
          createdAt: now,
        });
        setOfflineQueueCount((c) => c + 1);
      }

      setIncidents((prev) => [newIncident, ...prev]);
      setSelectedIncidentId(id);
      setDrawerIncidentId(id);
      setActiveTab("map");

      appendAudit(
        "INCIDENT_CREATED",
        code,
        "NONE",
        `Severity=${triage.severity}, Source=${newIncident.source}`
      );
      logEvent(
        `Logged ${code} (${payload.type}) at ${payload.location}${isOffline ? " [Offline Queued]" : ""}`,
        triage.severity === "Critical" ? "critical" : "warning",
        { id, code }
      );
      pushToast(
        isOffline
          ? `${code} saved offline (queued for sync)`
          : `${code} logged and triaged (${triage.severity})`,
        isOffline ? "warning" : "critical"
      );
    },
    [
      appendAudit,
      currentAgency,
      incidents.length,
      isOffline,
      logEvent,
      pushToast,
      resources,
    ]
  );

  const handleUpdateStatus = useCallback(
    (incidentId: string, newStatus: IncidentStatus) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target || target.status === newStatus) return;

      if (newStatus === "Resolved") {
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
                resolvedAt:
                  newStatus === "Resolved"
                    ? new Date().toISOString()
                    : inc.resolvedAt,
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

      appendAudit(
        `STATUS_${newStatus.toUpperCase()}`,
        target.code,
        `Status=${target.status}`,
        `Status=${newStatus}`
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
    [appendAudit, incidents, logEvent, pushToast]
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

      const target = incidents.find((i) => i.id === incidentId);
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

      if (target) {
        appendAudit(
          delta > 0 ? "UNITS_DISPATCHED" : "UNITS_RECALLED",
          target.code,
          `${unitKey}=${target.assignedUnits[unitKey] || 0}`,
          `${unitKey}=${Math.max(0, (target.assignedUnits[unitKey] || 0) + delta)}`
        );
        logEvent(
          `${delta > 0 ? "Dispatched" : "Recalled"} ${Math.abs(delta)} ${inv.label} ${delta > 0 ? "to" : "from"} ${target.code}`,
          "info",
          { id: target.id, code: target.code }
        );
      }
    },
    [appendAudit, incidents, logEvent, pushToast, resources]
  );

  const handleAssignAgency = useCallback(
    (incidentId: string, agency: AgencyRole) => {
      const target = incidents.find((i) => i.id === incidentId);
      if (!target) return;
      setIncidents((prev) =>
        prev.map((i) =>
          i.id === incidentId ? { ...i, assignedAgency: agency } : i
        )
      );
      appendAudit(
        "AGENCY_REASSIGNED",
        target.code,
        target.assignedAgency || "Unassigned",
        agency
      );
      pushToast(`${target.code} assigned to ${agency}`, "info");
    },
    [appendAudit, incidents, pushToast]
  );

  const handleAddComment = useCallback(
    (incidentId: string, text: string) => {
      setIncidents((prev) =>
        prev.map((i) =>
          i.id === incidentId
            ? {
                ...i,
                comments: [
                  ...(i.comments || []),
                  {
                    id: `c-${Date.now()}`,
                    author: `${currentAgency} Ops`,
                    agency: currentAgency,
                    text,
                    timestamp: new Date().toISOString(),
                  },
                ],
              }
            : i
        )
      );
    },
    [currentAgency]
  );

  const handleOptimizeRoute = useCallback(
    (incident: Incident) => {
      const route = computeOptimalRoute({
        incident,
        resources,
        allIncidents: incidents,
      });
      setOptimizedRoute(route);
      setActiveTab("map");
      setSelectedIncidentId(incident.id);
      pushToast(
        `Dijkstra route: ${route.distanceKm} km (${route.etaMinutes}m ETA)${route.detourApplied ? " w/ hazard detour" : ""}`,
        "success"
      );
    },
    [incidents, pushToast, resources]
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

      appendAudit(
        "COPILOT_DISPATCH_APPROVED",
        target.code,
        "Pending Operator Approval",
        "Approved & Dispatched"
      );
      logEvent(
        `Copilot dispatch approved for ${target.code}`,
        "success",
        { id: target.id, code: target.code }
      );
      pushToast(`Dispatched recommended units to ${target.code}`, "success");
    },
    [appendAudit, incidents, logEvent, pushToast]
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

  const handleReplenishSupply = useCallback(
    (id: string, amount: number) => {
      setSupplies((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          const stock = s.stock + amount;
          const status =
            stock < s.minThreshold
              ? "Critical"
              : stock < s.minThreshold * 1.4
                ? "Low"
                : "Optimal";
          return { ...s, stock, status };
        })
      );
      pushToast(`Replenished +${amount} supply units`, "success");
    },
    [pushToast]
  );

  const handleRequestMutualAid = useCallback(
    (agency: string, item: string, quantity: number) => {
      setMutualAid((prev) => [
        {
          id: `ma-${Date.now()}`,
          agency,
          item,
          quantity,
          status: "Requested",
          etaMinutes: 35,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      appendAudit("MUTUAL_AID_REQUESTED", item, "0", `${quantity} from ${agency}`);
      pushToast(`Mutual aid requested from ${agency}`, "info");
    },
    [appendAudit, pushToast]
  );

  const handleAdvanceMutualAid = useCallback(
    (id: string) => {
      setMutualAid((prev) =>
        prev.map((m) => {
          if (m.id !== id) return m;
          const next = m.status === "Requested" ? "In Transit" : "Delivered";
          return { ...m, status: next };
        })
      );
    },
    []
  );

  const handleSendWarning = useCallback(
    (warning: PublicWarningAlert) => {
      setWarnings((prev) => [warning, ...prev]);
      appendAudit(
        "CAP_ALERT_BROADCAST",
        warning.capId,
        "Draft",
        `${warning.language} (${warning.sector})`
      );
      pushToast(`CAP alert ${warning.capId} broadcast`, "critical");
    },
    [appendAudit, pushToast]
  );

  const handleVerifyCitizenReport = useCallback(
    (id: string) => {
      const rep = citizenReports.find((r) => r.id === id);
      if (!rep) return;
      setCitizenReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "Verified" } : r))
      );
      handleReportSubmit({
        type:
          rep.category === "Flooded Road"
            ? "Flood"
            : rep.category === "Rescue / Medical"
              ? "Medical Mass Casualty"
              : "Landslide",
        location: rep.location,
        sector: "Sector 4",
        peopleAffected: 18,
        description: `[Citizen Verified] ${rep.description}`,
        lat: rep.lat,
        lng: rep.lng,
      });
    },
    [citizenReports, handleReportSubmit]
  );

  const handleDismissCitizenReport = useCallback((id: string) => {
    setCitizenReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: "Dismissed" } : r))
    );
  }, []);

  const handleSubmitCitizenReport = useCallback(
    (payload: {
      category: CitizenReport["category"];
      location: string;
      description: string;
      reporterName: string;
    }) => {
      setCitizenReports((prev) => [
        {
          id: `cit-${Date.now()}`,
          category: payload.category,
          location: payload.location,
          lat: 12.96 + Math.random() * 0.04,
          lng: 77.58 + Math.random() * 0.04,
          description: payload.description,
          reporterName: payload.reporterName,
          submittedAt: new Date().toISOString(),
          duplicateScore: 18,
          geoValid: true,
          status: "Pending Verification",
        },
        ...prev,
      ]);
      pushToast("Citizen report queued for operator verification", "info");
    },
    [pushToast]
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
      auditLog,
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
  }, [auditLog, incidents, metrics, pushToast, resources, shelters, weather]);

  const handleResetDemo = useCallback(() => {
    setIncidents(INITIAL_INCIDENTS);
    setResources(INITIAL_RESOURCES);
    setShelters(INITIAL_SHELTERS);
    setEvents(INITIAL_EVENTS);
    setSupplies(INITIAL_SUPPLY_CHAIN);
    setMutualAid(INITIAL_MUTUAL_AID);
    setWarnings(INITIAL_WARNINGS);
    setCitizenReports(INITIAL_CITIZEN_REPORTS);
    setAuditLog(INITIAL_AUDIT_LOG);
    setOptimizedRoute(null);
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
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="smooth-transition flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0D131F] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-white/25 hover:text-[#F8FAFC]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Overview</span>
            </Link>

            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white">
                <Radio className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold text-[#F8FAFC]">
                Disaster<span className="text-[#F43F5E]">OS</span>
              </span>
            </div>

            <nav className="flex flex-wrap items-center gap-1 rounded-full border border-white/10 bg-[#0D131F] p-1">
              {[
                { id: "map", label: "Map", icon: MapIcon },
                { id: "incidents", label: "Incidents", icon: AlertOctagon },
                { id: "resources", label: "Logistics", icon: Truck },
                { id: "copilot", label: "Copilot", icon: Bot },
                { id: "simulation", label: "Risk & Twin", icon: Layers },
                { id: "warnings", label: "CAP & Citizen", icon: BellRing },
                { id: "analytics", label: "Analytics & Audit", icon: BarChart3 },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as ActiveTab)}
                    className={`smooth-transition flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                      active
                        ? "bg-[#1E293B] text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                        : "text-[#94A3B8] hover:text-[#F8FAFC]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-Agency Role Switcher */}
            <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#0D131F] px-3 py-1 text-xs lg:flex">
              <Shield className="h-3.5 w-3.5 text-[#38BDF8]" />
              <select
                value={currentAgency}
                onChange={(e) => setCurrentAgency(e.target.value as AgencyRole)}
                className="bg-transparent text-xs font-medium text-[#F8FAFC] focus:outline-none"
              >
                {AGENCIES.map((ag) => (
                  <option key={ag} value={ag} className="bg-[#0D131F]">
                    {ag}
                  </option>
                ))}
              </select>
            </div>

            {/* Offline-First Field Mode Toggle */}
            <button
              type="button"
              onClick={() => setIsOffline((o) => !o)}
              className={`smooth-transition flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                isOffline
                  ? "border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#F59E0B]"
                  : "border-white/10 bg-[#0D131F] text-[#10B981]"
              }`}
              title="Toggle Offline-First Field Responder Mode"
            >
              {isOffline ? (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  Offline ({offlineQueueCount})
                </>
              ) : (
                <>
                  <Wifi className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Synced</span>
                </>
              )}
            </button>

            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#0D131F] px-3 py-1.5 font-mono-tabular text-xs text-[#94A3B8] 2xl:flex">
              <Clock className="h-3.5 w-3.5" />
              {clockText}
            </span>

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
              className="smooth-transition flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(244,63,94,0.35)] hover:-translate-y-0.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Report
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4 sm:px-6">
        {/* Compact Operational Telemetry Strip */}
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#0D131F] px-4 py-3">
            <div className="text-xs text-[#94A3B8]">Active Incidents</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
                {metrics.activeCount}
              </span>
              <span className="font-mono-tabular text-xs text-[#F43F5E]">
                {metrics.criticalCount} critical
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D131F] px-4 py-3">
            <div className="text-xs text-[#94A3B8]">Units Deployed</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
                {metrics.deployedUnits}
              </span>
              <span className="text-xs text-[#38BDF8]">
                {optimizedRoute
                  ? `Route ETA ${optimizedRoute.etaMinutes}m`
                  : "Dijkstra ready"}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D131F] px-4 py-3">
            <div className="text-xs text-[#94A3B8]">Citizens Assisted</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-mono-tabular text-2xl font-bold text-[#F8FAFC]">
                {metrics.peopleAssisted}
              </span>
              <span className="text-xs text-[#10B981]">
                {citizenReports.filter((r) => r.status === "Pending Verification").length}{" "}
                citizen pending
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D131F] px-4 py-3">
            <div className="text-xs text-[#94A3B8]">Weather & Top Risk</div>
            <div className="mt-1 truncate text-sm font-medium text-[#F8FAFC]">
              {weather ? `${weather.condition} · ${weather.temperatureC}°C` : "Syncing..."}
            </div>
            <div className="truncate text-[11px] text-[#94A3B8]">
              Top Zone: {riskZones[0]?.name} ({riskZones[0]?.horizons[riskHorizon]}/100)
            </div>
          </div>
        </div>

        {/* Active Views */}
        {activeTab === "map" && (
          <div className="animate-enter grid gap-4 lg:grid-cols-12">
            <div className="h-[560px] lg:col-span-8 lg:h-[640px]">
              <TacticalMap
                incidents={incidents}
                shelters={shelters}
                riskZones={riskZones}
                riskHorizon={riskHorizon}
                optimizedRoute={optimizedRoute}
                selectedIncidentId={selectedIncidentId}
                onSelectIncident={handleSelectIncident}
                pickMode={pickMode}
                onTogglePickMode={() => setPickMode((p) => !p)}
                onMapPick={handleMapPick}
                weather={weather}
              />
            </div>

            <div className="flex flex-col gap-4 lg:col-span-4">
              <div className="flex flex-1 flex-col rounded-2xl border border-white/10 bg-[#0D131F]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                    <Layers className="h-3.5 w-3.5 text-[#F43F5E]" />
                    Priority Incident Queue
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
                    {sortedQueue.length} open
                  </span>
                </div>

                <div className="max-h-[300px] divide-y divide-white/10 overflow-y-auto">
                  {sortedQueue.map((inc) => {
                    const selected = inc.id === selectedIncidentId;
                    return (
                      <button
                        key={inc.id}
                        type="button"
                        onClick={() => handleSelectIncident(inc)}
                        className={`w-full px-4 py-3 text-left transition hover:bg-white/[0.04] ${
                          selected ? "bg-white/[0.05]" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tabular text-xs font-semibold text-[#F8FAFC]">
                              {inc.code}
                            </span>
                            <span className="text-xs font-medium text-[#F8FAFC]">
                              {inc.type}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              inc.severity === "Critical"
                                ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                                : inc.severity === "High"
                                  ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                                  : "bg-[#38BDF8]/15 text-[#38BDF8]"
                            }`}
                          >
                            {inc.severity}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-[#94A3B8]">
                          <span className="truncate pr-2">{inc.location}</span>
                          <span className="font-mono-tabular shrink-0">
                            {inc.peopleAffected} ppl · {inc.status}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-1 flex-col rounded-2xl border border-white/10 bg-[#0D131F]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                    <Activity className="h-3.5 w-3.5 text-[#38BDF8]" />
                    Live Multi-Agency Feed
                  </div>
                </div>
                <div className="max-h-[260px] divide-y divide-white/10 overflow-y-auto">
                  {events.map((evt) => (
                    <div key={evt.id} className="px-4 py-2.5 text-xs">
                      <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
                        <span className="font-mono-tabular">
                          {new Date(evt.timestamp).toLocaleTimeString([], {
                            hour12: false,
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                        <span className="text-[#38BDF8]">{evt.actor}</span>
                      </div>
                      <div className="mt-0.5 text-[#F8FAFC]/90">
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
          <>
            <ResourcesView
              resources={resources}
              shelters={shelters}
              onRestockResource={handleRestockResource}
              onAdjustShelterOccupancy={handleAdjustShelterOccupancy}
            />
            <SupplyChainPanel
              supplies={supplies}
              mutualAid={mutualAid}
              onReplenishSupply={handleReplenishSupply}
              onRequestMutualAid={handleRequestMutualAid}
              onAdvanceMutualAid={handleAdvanceMutualAid}
            />
          </>
        )}

        {activeTab === "copilot" && (
          <CopilotView
            incidents={incidents}
            resources={resources}
            weather={weather}
            onExecuteRecommendedDispatch={handleExecuteRecommendedDispatch}
          />
        )}

        {activeTab === "simulation" && (
          <SimulationRiskView
            riskZones={riskZones}
            riskHorizon={riskHorizon}
            onChangeHorizon={setRiskHorizon}
          />
        )}

        {activeTab === "warnings" && (
          <WarningsCitizenView
            warnings={warnings}
            citizenReports={citizenReports}
            onSendWarning={handleSendWarning}
            onVerifyCitizenReport={handleVerifyCitizenReport}
            onDismissCitizenReport={handleDismissCitizenReport}
            onSubmitCitizenReport={handleSubmitCitizenReport}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsAuditView
            incidents={incidents}
            resources={resources}
            shelters={shelters}
            auditLog={auditLog}
          />
        )}
      </main>

      <IncidentDrawer
        incident={drawerIncident}
        resources={resources}
        currentAgency={currentAgency}
        onClose={() => setDrawerIncidentId(null)}
        onUpdateStatus={handleUpdateStatus}
        onAdjustUnit={handleAdjustUnit}
        onAssignAgency={handleAssignAgency}
        onAddComment={handleAddComment}
        onOptimizeRoute={handleOptimizeRoute}
      />

      <ReportIncidentModal
        open={reportModalOpen}
        initialCoords={pickedCoords}
        existingIncidents={incidents}
        onClose={() => setReportModalOpen(false)}
        onSubmit={handleReportSubmit}
      />

      <div className="fixed bottom-4 right-4 z-[1100] flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-full border px-4 py-2 text-xs font-medium shadow-xl backdrop-blur-xl ${
              t.tone === "critical"
                ? "border-[#F43F5E]/40 bg-[#0D131F]/95 text-[#F43F5E]"
                : t.tone === "warning"
                  ? "border-[#F59E0B]/40 bg-[#0D131F]/95 text-[#F59E0B]"
                  : t.tone === "success"
                    ? "border-[#10B981]/40 bg-[#0D131F]/95 text-[#10B981]"
                    : "border-white/15 bg-[#0D131F]/95 text-[#F8FAFC]"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

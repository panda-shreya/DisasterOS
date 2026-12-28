"use client";

import React, { useState } from "react";
import {
  X,
  MapPin,
  Users,
  CheckCircle2,
  Plus,
  Minus,
  Radio,
  Navigation,
  MessageSquare,
  Send,
} from "lucide-react";
import {
  AgencyRole,
  Incident,
  IncidentStatus,
  ResourceAllocation,
  ResourceInventoryItem,
} from "@/types/disaster";

interface IncidentDrawerProps {
  incident: Incident | null;
  resources: ResourceInventoryItem[];
  currentAgency: AgencyRole;
  onClose: () => void;
  onUpdateStatus: (incidentId: string, status: IncidentStatus) => void;
  onAdjustUnit: (
    incidentId: string,
    unitKey: keyof ResourceAllocation,
    delta: number
  ) => void;
  onAssignAgency: (incidentId: string, agency: AgencyRole) => void;
  onAddComment: (incidentId: string, text: string) => void;
  onOptimizeRoute: (incident: Incident) => void;
}

const UNIT_LABELS: { key: keyof ResourceAllocation; label: string }[] = [
  { key: "ambulances", label: "ALS Ambulances" },
  { key: "fireTrucks", label: "Fire & Hazmat Engines" },
  { key: "rescueTeams", label: "Swiftwater / USAR Squads" },
  { key: "boats", label: "Rescue Boats" },
  { key: "helicopters", label: "Medevac Helicopters" },
  { key: "medicalKits", label: "Trauma Kits" },
  { key: "foodKits", label: "72-Hr Ration Packs" },
];

export default function IncidentDrawer({
  incident,
  resources,
  currentAgency,
  onClose,
  onUpdateStatus,
  onAdjustUnit,
  onAssignAgency,
  onAddComment,
  onOptimizeRoute,
}: IncidentDrawerProps) {
  const [commentText, setCommentText] = useState("");
  if (!incident) return null;

  const statuses: IncidentStatus[] = ["Active", "Contained", "Resolved"];
  const agencies: AgencyRole[] = [
    "State SDRF",
    "Fire Dept",
    "EMS / Ambulance",
    "Police",
    "NGO / Volunteers",
  ];

  return (
    <div className="fixed inset-y-0 right-0 z-[950] flex w-full max-w-md flex-col border-l border-[#1C222B] bg-[#11151B] shadow-2xl">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-[#1C222B] px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-tabular rounded bg-[#171C24] px-2 py-0.5 text-xs font-semibold text-[#F0F4F8]">
              {incident.code}
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                incident.severity === "Critical"
                  ? "bg-[#FF453A]/15 text-[#FF453A]"
                  : incident.severity === "High"
                    ? "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                    : "bg-[#0A84FF]/15 text-[#0A84FF]"
              }`}
            >
              {incident.severity}
            </span>
            <span className="font-mono-tabular text-xs text-[#8B96A5]">
              Score {incident.priorityScore}/10
            </span>
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-[#F0F4F8]">
            {incident.type} — {incident.location}
          </h3>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#8B96A5]">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#0A84FF]" />
              {incident.sector}
            </span>
            <span className="font-mono-tabular">
              {incident.lat.toFixed(4)}, {incident.lng.toFixed(4)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1.5 text-[#8B96A5] transition hover:bg-[#1C222B] hover:text-[#F0F4F8]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {/* Status Switcher */}
        <div>
          <div className="mb-2 text-xs font-medium text-[#8B96A5]">
            Operational Status
          </div>
          <div className="grid grid-cols-3 gap-2">
            {statuses.map((st) => {
              const active = incident.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdateStatus(incident.id, st)}
                  className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? st === "Resolved"
                        ? "border-[#30D158] bg-[#30D158]/15 text-[#30D158]"
                        : st === "Contained"
                          ? "border-[#FF9F0A] bg-[#FF9F0A]/15 text-[#FF9F0A]"
                          : "border-[#FF453A] bg-[#FF453A]/15 text-[#FF453A]"
                      : "border-[#1C222B] bg-[#0A0C0F] text-[#8B96A5] hover:text-[#F0F4F8]"
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
          {incident.status !== "Resolved" && (
            <p className="mt-1.5 text-[11px] text-[#8B96A5]">
              Marking Resolved automatically returns assigned units to fleet reserve.
            </p>
          )}
        </div>

        {/* Situation Summary */}
        <div className="rounded-lg border border-[#1C222B] bg-[#0A0C0F] p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#8B96A5]">Field Situation</span>
            <span className="flex items-center gap-1 font-mono-tabular text-[#F0F4F8]">
              <Users className="h-3.5 w-3.5 text-[#FF9F0A]" />
              {incident.peopleAffected} affected
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#F0F4F8]/90">
            {incident.description}
          </p>
        </div>

        {/* Unit Dispatch Controls */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#8B96A5]">
              <Radio className="h-3.5 w-3.5 text-[#0A84FF]" />
              Assigned Units & Supplies
            </span>
            <span className="text-[11px] text-[#8B96A5]">Live pool sync</span>
          </div>
          <div className="divide-y divide-[#1C222B] rounded-lg border border-[#1C222B] bg-[#0A0C0F]">
            {UNIT_LABELS.map(({ key, label }) => {
              const assigned = incident.assignedUnits[key] || 0;
              const inv = resources.find((r) => r.key === key);
              const available = inv?.available ?? 0;
              const step = key === "medicalKits" || key === "foodKits" ? 5 : 1;

              return (
                <div
                  key={key}
                  className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#F0F4F8]">{label}</div>
                    <div className="font-mono-tabular text-[11px] text-[#8B96A5]">
                      {available} available in reserve
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={assigned <= 0 || incident.status === "Resolved"}
                      onClick={() => onAdjustUnit(incident.id, key, -step)}
                      className="rounded border border-[#1C222B] bg-[#11151B] p-1 text-[#8B96A5] transition hover:text-[#F0F4F8] disabled:opacity-30"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono-tabular w-7 text-center font-semibold text-[#F0F4F8]">
                      {assigned}
                    </span>
                    <button
                      type="button"
                      disabled={
                        available < step || incident.status === "Resolved"
                      }
                      onClick={() => onAdjustUnit(incident.id, key, step)}
                      className="rounded border border-[#1C222B] bg-[#11151B] p-1 text-[#8B96A5] transition hover:text-[#F0F4F8] disabled:opacity-30"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ICS Action Plan */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-[#8B96A5]">
              Recommended ICS Protocol
            </span>
            <button
              type="button"
              onClick={() => onOptimizeRoute(incident)}
              className="flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/15 px-3 py-1 text-[11px] font-semibold text-[#10B981] hover:bg-[#10B981]/25"
            >
              <Navigation className="h-3 w-3" />
              Optimize Route (A*)
            </button>
          </div>
          <ul className="space-y-2">
            {incident.recommendedPlan.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-xs text-[#F0F4F8]/90"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#30D158]" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Multi-Agency Collaboration */}
        <div className="space-y-3 border-t border-[#1C222B] pt-4">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#8B96A5]">
              <MessageSquare className="h-3.5 w-3.5 text-[#38BDF8]" />
              Multi-Agency Coordination
            </span>
            <select
              value={incident.assignedAgency || currentAgency}
              onChange={(e) =>
                onAssignAgency(incident.id, e.target.value as AgencyRole)
              }
              className="rounded-full border border-white/10 bg-[#0A0C0F] px-2.5 py-1 text-[11px] text-[#F0F4F8]"
            >
              {agencies.map((ag) => (
                <option key={ag} value={ag}>
                  Lead: {ag}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-36 space-y-2 overflow-y-auto rounded-lg border border-[#1C222B] bg-[#0A0C0F] p-2.5">
            {(incident.comments || []).length === 0 ? (
              <div className="text-[11px] text-[#8B96A5]">
                No agency notes yet. Post a coordination update below.
              </div>
            ) : (
              incident.comments?.map((c) => (
                <div key={c.id} className="text-[11px]">
                  <div className="flex justify-between text-[#8B96A5]">
                    <span className="font-semibold text-[#38BDF8]">
                      {c.agency} · {c.author}
                    </span>
                    <span className="font-mono-tabular">
                      {new Date(c.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#F0F4F8]">{c.text}</div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentText.trim()) return;
              onAddComment(incident.id, commentText.trim());
              setCommentText("");
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={`Post note as ${currentAgency}...`}
              className="flex-1 rounded-full border border-white/10 bg-[#0A0C0F] px-3 py-1.5 text-xs text-[#F0F4F8] focus:border-[#38BDF8] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import { X, AlertTriangle, MapPin, ShieldAlert } from "lucide-react";
import { IncidentType } from "@/types/disaster";
import { triageIncidentInput } from "@/lib/tactical-engine";

interface ReportIncidentModalProps {
  open: boolean;
  initialCoords?: { lat: number; lng: number } | null;
  onClose: () => void;
  onSubmit: (payload: {
    type: IncidentType;
    location: string;
    sector: string;
    peopleAffected: number;
    description: string;
    lat: number;
    lng: number;
  }) => void;
}

const INCIDENT_TYPES: IncidentType[] = [
  "Flood",
  "Fire",
  "Earthquake",
  "Cyclone",
  "Landslide",
  "Building Collapse",
  "Hazmat Spill",
  "Medical Mass Casualty",
];

export default function ReportIncidentModal({
  open,
  initialCoords,
  onClose,
  onSubmit,
}: ReportIncidentModalProps) {
  const [type, setType] = useState<IncidentType>("Flood");
  const [location, setLocation] = useState("");
  const [sector, setSector] = useState("Sector 4B");
  const [peopleAffected, setPeopleAffected] = useState<number>(35);
  const [description, setDescription] = useState("");
  const [lat, setLat] = useState<number>(initialCoords?.lat ?? 12.9716);
  const [lng, setLng] = useState<number>(initialCoords?.lng ?? 77.5946);

  React.useEffect(() => {
    if (initialCoords) {
      setLat(initialCoords.lat);
      setLng(initialCoords.lng);
    }
  }, [initialCoords]);

  const preview = useMemo(
    () =>
      triageIncidentInput({
        type,
        location: location || "Target Sector",
        peopleAffected: Number(peopleAffected) || 0,
        description,
      }),
    [type, location, peopleAffected, description]
  );

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) return;
    onSubmit({
      type,
      location: location.trim(),
      sector: sector.trim() || "Sector 1",
      peopleAffected: Math.max(0, Number(peopleAffected) || 0),
      description:
        description.trim() ||
        `${type} reported at ${location.trim()}. Field verification requested.`,
      lat,
      lng,
    });
    setLocation("");
    setDescription("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#2A3340] bg-[#11151B] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1C222B] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FF453A]/15 text-[#FF453A]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#F0F4F8]">
                Log New Emergency Incident
              </h2>
              <p className="text-xs text-[#8B96A5]">
                Automated ICS triage calculates priority score and unit allocation
              </p>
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

        <form onSubmit={handleSubmit} className="grid gap-5 p-5 md:grid-cols-5">
          <div className="space-y-3.5 md:col-span-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                  Incident Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as IncidentType)}
                  className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
                >
                  {INCIDENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                  Sector / Zone
                </label>
                <input
                  type="text"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
                  placeholder="Sector 4B"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                Location / Landmark
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Silk Board Junction Underpass"
                className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] placeholder:text-[#4F5A69] focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                  Affected Est.
                </label>
                <input
                  type="number"
                  min={0}
                  value={peopleAffected}
                  onChange={(e) => setPeopleAffected(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                Field Situation Notes
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe structural damage, hazards, trapped individuals, or access constraints..."
                className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-sm text-[#F0F4F8] placeholder:text-[#4F5A69] focus:border-[#0A84FF] focus:outline-none"
              />
            </div>
          </div>

          {/* Live ICS Triage Preview */}
          <div className="flex flex-col justify-between rounded-lg border border-[#1C222B] bg-[#0A0C0F] p-4 md:col-span-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#8B96A5]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#0A84FF]" />
                  Live Triage Preview
                </span>
                <span className="font-mono-tabular text-xs text-[#8B96A5]">
                  {preview.aiConfidence}% conf
                </span>
              </div>

              <div className="flex items-baseline justify-between border-y border-[#1C222B] py-2.5">
                <div>
                  <div className="text-[11px] text-[#8B96A5]">Severity</div>
                  <div
                    className={`text-sm font-semibold ${
                      preview.severity === "Critical"
                        ? "text-[#FF453A]"
                        : preview.severity === "High"
                          ? "text-[#FF9F0A]"
                          : "text-[#0A84FF]"
                    }`}
                  >
                    {preview.severity}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#8B96A5]">Priority</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#F0F4F8]">
                    {preview.priorityScore}
                    <span className="text-xs font-normal text-[#8B96A5]">
                      /10
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-medium text-[#8B96A5]">
                  Suggested Initial Dispatch
                </div>
                <div className="font-mono-tabular grid grid-cols-2 gap-1.5 text-xs">
                  <div className="rounded border border-[#1C222B] bg-[#11151B] px-2 py-1">
                    Amb: {preview.recommendedUnits.ambulances}
                  </div>
                  <div className="rounded border border-[#1C222B] bg-[#11151B] px-2 py-1">
                    USAR: {preview.recommendedUnits.rescueTeams}
                  </div>
                  {preview.recommendedUnits.fireTrucks > 0 && (
                    <div className="rounded border border-[#1C222B] bg-[#11151B] px-2 py-1">
                      Fire: {preview.recommendedUnits.fireTrucks}
                    </div>
                  )}
                  {preview.recommendedUnits.boats > 0 && (
                    <div className="rounded border border-[#1C222B] bg-[#11151B] px-2 py-1">
                      Boats: {preview.recommendedUnits.boats}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#8B96A5]">
                <MapPin className="h-3 w-3 shrink-0 text-[#0A84FF]" />
                <span className="font-mono-tabular truncate">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-md border border-[#1C222B] bg-[#11151B] px-3 py-2 text-xs font-medium text-[#8B96A5] transition hover:text-[#F0F4F8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-md bg-[#FF453A] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#ff5a50]"
              >
                Log Incident
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

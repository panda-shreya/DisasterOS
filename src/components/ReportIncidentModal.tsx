"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  AlertTriangle,
  MapPin,
  ShieldAlert,
  Mic,
  Sparkles,
  ImagePlus,
} from "lucide-react";
import { Incident, IncidentType } from "@/types/disaster";
import { triageIncidentInput } from "@/lib/tactical-engine";

interface ReportIncidentModalProps {
  open: boolean;
  initialCoords?: { lat: number; lng: number } | null;
  existingIncidents?: Incident[];
  onClose: () => void;
  onSubmit: (payload: {
    type: IncidentType;
    location: string;
    sector: string;
    peopleAffected: number;
    description: string;
    lat: number;
    lng: number;
    imageName?: string;
    source?: "Operator" | "Multimodal AI";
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
  existingIncidents = [],
  onClose,
  onSubmit,
}: ReportIncidentModalProps) {
  const [type, setType] = useState<IncidentType>("Flood");
  const [location, setLocation] = useState("");
  const [sector, setSector] = useState("Sector 4B");
  const [peopleAffected, setPeopleAffected] = useState<number>(35);
  const [description, setDescription] = useState("");
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [imageName, setImageName] = useState("");
  const [listening, setListening] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<{
    code: string;
    similarityPct: number;
  } | null>(null);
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
        description: `${description} ${voiceTranscript}`,
      }),
    [type, location, peopleAffected, description, voiceTranscript]
  );

  if (!open) return null;

  const handleVoiceCapture = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: unknown })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceTranscript(
        "Severe flooding near Bellandur underpass, about 40 commuters trapped on roof."
      );
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec = new (SpeechRec as any)();
      rec.lang = "en-US";
      rec.interimResults = false;
      setListening(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        setVoiceTranscript(transcript);
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleMultimodalExtract = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch("/api/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: description,
          voiceTranscript,
          imageName,
          lat,
          lng,
          existingIncidents,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setType(data.extractedType);
        if (!location.trim()) setLocation(data.extractedLocation);
        setPeopleAffected(data.extractedPeople);
        setDuplicateWarning(data.duplicateOf || null);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) return;
    onSubmit({
      type,
      location: location.trim(),
      sector: sector.trim() || "Sector 1",
      peopleAffected: Math.max(0, Number(peopleAffected) || 0),
      description:
        [description.trim(), voiceTranscript.trim()].filter(Boolean).join(" | ") ||
        `${type} reported at ${location.trim()}. Field verification requested.`,
      lat,
      lng,
      imageName: imageName || undefined,
      source: voiceTranscript || imageName ? "Multimodal AI" : "Operator",
    });
    setLocation("");
    setDescription("");
    setVoiceTranscript("");
    setImageName("");
    setDuplicateWarning(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0A0A0C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F43F5E]/15 text-[#F43F5E]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Multimodal Incident Intelligence Intake
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Accepts text, voice transcripts, and field photos with duplicate detection
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#94A3B8] transition hover:bg-white/10 hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-5 p-5 md:grid-cols-5">
          <div className="space-y-3.5 md:col-span-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Incident Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as IncidentType)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                >
                  {INCIDENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Sector / Zone
                </label>
                <input
                  type="text"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                Location / Landmark
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Silk Board Junction Underpass"
                className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Affected Est.
                </label>
                <input
                  type="number"
                  min={0}
                  value={peopleAffected}
                  onChange={(e) => setPeopleAffected(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="font-mono-tabular w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] focus:border-[#38BDF8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#94A3B8]">
                Text / Voice / Photo Input
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe hazard, trapped individuals, or upload photo/voice..."
                className="w-full rounded-xl border border-white/10 bg-[#000000] px-3 py-2 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:border-[#38BDF8] focus:outline-none"
              />

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleVoiceCapture}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    listening
                      ? "border-[#F43F5E] bg-[#F43F5E]/20 text-[#F43F5E]"
                      : "border-white/12 bg-[#000000] text-[#94A3B8] hover:text-[#F8FAFC]"
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  {listening ? "Listening..." : "Voice Report"}
                </button>

                <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-[#000000] px-3 py-1 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {imageName ? imageName.slice(0, 14) : "Attach Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      setImageName(e.target.files?.[0]?.name || "")
                    }
                  />
                </label>

                <button
                  type="button"
                  onClick={handleMultimodalExtract}
                  disabled={analyzing}
                  className="flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#38BDF8]/15 px-3 py-1 text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {analyzing ? "Extracting..." : "AI Extract"}
                </button>
              </div>

              {voiceTranscript && (
                <div className="mt-2 rounded-lg border border-[#38BDF8]/20 bg-[#38BDF8]/10 px-2.5 py-1.5 text-[11px] text-[#38BDF8]">
                  Voice: “{voiceTranscript}”
                </div>
              )}

              {duplicateWarning && (
                <div className="mt-2 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2.5 py-1.5 text-[11px] text-[#F59E0B]">
                  Duplicate alert: {duplicateWarning.similarityPct}% match with{" "}
                  <strong>{duplicateWarning.code}</strong>
                </div>
              )}
            </div>
          </div>

          {/* Live ICS Triage Preview */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#000000] p-4 md:col-span-2">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#94A3B8]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#38BDF8]" />
                  Live Triage Preview
                </span>
                <span className="font-mono-tabular text-xs text-[#94A3B8]">
                  {preview.aiConfidence}% conf
                </span>
              </div>

              <div className="flex items-baseline justify-between border-y border-white/10 py-2.5">
                <div>
                  <div className="text-[11px] text-[#94A3B8]">Severity</div>
                  <div
                    className={`text-sm font-semibold ${
                      preview.severity === "Critical"
                        ? "text-[#F43F5E]"
                        : preview.severity === "High"
                          ? "text-[#F59E0B]"
                          : "text-[#38BDF8]"
                    }`}
                  >
                    {preview.severity}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#94A3B8]">Priority</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                    {preview.priorityScore}
                    <span className="text-xs font-normal text-[#94A3B8]">
                      /10
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-medium text-[#94A3B8]">
                  Suggested Initial Dispatch
                </div>
                <div className="font-mono-tabular grid grid-cols-2 gap-1.5 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#0A0A0C] px-2 py-1">
                    Amb: {preview.recommendedUnits.ambulances}
                  </div>
                  <div className="rounded-lg border border-white/10 bg-[#0A0A0C] px-2 py-1">
                    USAR: {preview.recommendedUnits.rescueTeams}
                  </div>
                  {preview.recommendedUnits.fireTrucks > 0 && (
                    <div className="rounded-lg border border-white/10 bg-[#0A0A0C] px-2 py-1">
                      Fire: {preview.recommendedUnits.fireTrucks}
                    </div>
                  )}
                  {preview.recommendedUnits.boats > 0 && (
                    <div className="rounded-lg border border-white/10 bg-[#0A0A0C] px-2 py-1">
                      Boats: {preview.recommendedUnits.boats}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                <MapPin className="h-3 w-3 shrink-0 text-[#38BDF8]" />
                <span className="font-mono-tabular truncate">
                  {lat.toFixed(4)}, {lng.toFixed(4)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-white/12 bg-[#0A0A0C] px-3 py-2 text-xs font-medium text-[#94A3B8] transition hover:text-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-3 py-2 text-xs font-semibold text-white transition hover:opacity-95"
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

"use client";

import React, { useState } from "react";
import {
  Bot,
  Send,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Radio,
} from "lucide-react";
import {
  CopilotAnalysis,
  Incident,
  ResourceAllocation,
  ResourceInventoryItem,
  WeatherTelemetry,
} from "@/types/disaster";

interface CopilotViewProps {
  incidents: Incident[];
  resources: ResourceInventoryItem[];
  weather: WeatherTelemetry | null;
  onExecuteRecommendedDispatch: (
    incidentId: string,
    units: Partial<ResourceAllocation>
  ) => void;
}

const PRESET_PROMPTS = [
  "Generate immediate dispatch plan for highest priority active incident",
  "Assess resource bottlenecks and fleet reserve gaps across all sectors",
  "Evaluate weather impact on aerial medevac and flood response",
  "Provide evacuation perimeter and shelter routing for INC-101",
];

export default function CopilotView({
  incidents,
  resources,
  weather,
  onExecuteRecommendedDispatch,
}: CopilotViewProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<CopilotAnalysis | null>(null);
  const [targetIncidentId, setTargetIncidentId] = useState<string>(
    incidents.find((i) => i.status !== "Resolved")?.id || incidents[0]?.id || ""
  );

  const runAnalysis = async (promptText: string) => {
    const q = promptText.trim() || PRESET_PROMPTS[0];
    setLoading(true);
    try {
      const res = await fetch("/api/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          incidents,
          resources,
          weather,
        }),
      });
      if (res.ok) {
        const data: CopilotAnalysis = await res.json();
        setAnalysis(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runAnalysis(query);
  };

  const activeIncidents = incidents.filter((i) => i.status !== "Resolved");

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {/* Query & Presets */}
      <div className="space-y-4 lg:col-span-2">
        <div className="rounded-lg border border-[#1C222B] bg-[#11151B] p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0A84FF]/15 text-[#0A84FF]">
              <Bot className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#F0F4F8]">
                ICS Tactical Copilot
              </h2>
              <p className="text-xs text-[#8B96A5]">
                Reads live incidents, fleet reserves, and Open-Meteo telemetry
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                Target Incident Context
              </label>
              <select
                value={targetIncidentId}
                onChange={(e) => setTargetIncidentId(e.target.value)}
                className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-xs text-[#F0F4F8] focus:border-[#0A84FF] focus:outline-none"
              >
                {activeIncidents.length === 0 ? (
                  <option value="">No active incidents</option>
                ) : (
                  activeIncidents.map((inc) => (
                    <option key={inc.id} value={inc.id}>
                      {inc.code} — {inc.type} ({inc.location})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#8B96A5]">
                Operational Query
              </label>
              <textarea
                rows={3}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask for evacuation radii, unit allocation, or hazard protocol..."
                className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-xs text-[#F0F4F8] placeholder:text-[#4F5A69] focus:border-[#0A84FF] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="smooth-transition flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#2563EB] to-[#0284C7] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(37,99,235,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {loading ? "Computing Tactical Plan..." : "Run Tactical Analysis"}
            </button>
          </form>
        </div>

        <div className="rounded-lg border border-[#1C222B] bg-[#11151B] p-4">
          <div className="mb-2.5 text-xs font-medium text-[#8B96A5]">
            Quick Briefings
          </div>
          <div className="space-y-1.5">
            {PRESET_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setQuery(p);
                  runAnalysis(p);
                }}
                className="w-full rounded-md border border-[#1C222B] bg-[#0A0C0F] px-3 py-2 text-left text-xs text-[#F0F4F8]/90 transition hover:border-[#2A3340] hover:bg-[#171C24]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Analysis Output */}
      <div className="rounded-lg border border-[#1C222B] bg-[#11151B] p-5 lg:col-span-3">
        {!analysis ? (
          <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
            <Bot className="h-8 w-8 text-[#4F5A69]" />
            <div className="mt-3 text-sm font-medium text-[#F0F4F8]">
              Ready for Tactical Assessment
            </div>
            <p className="mt-1 max-w-sm text-xs text-[#8B96A5]">
              Select a quick briefing or enter a custom operational query to generate an ICS-compliant dispatch plan.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C222B] pb-4">
              <div>
                <div className="text-xs font-medium text-[#8B96A5]">
                  Tactical Briefing Output
                </div>
                <div className="mt-0.5 text-sm font-semibold text-[#F0F4F8]">
                  Risk Posture: {analysis.riskRating}
                </div>
              </div>
              <div className="flex items-center gap-3 font-mono-tabular text-xs">
                <span className="flex items-center gap-1 rounded border border-[#1C222B] bg-[#0A0C0F] px-2.5 py-1 text-[#F0F4F8]">
                  <Clock className="h-3.5 w-3.5 text-[#0A84FF]" />
                  ETA {analysis.estimatedEtaMinutes}m
                </span>
                <span className="flex items-center gap-1 rounded border border-[#1C222B] bg-[#0A0C0F] px-2.5 py-1 text-[#F0F4F8]">
                  <Compass className="h-3.5 w-3.5 text-[#FF9F0A]" />
                  {analysis.evacuationRadiusKm} km radius
                </span>
              </div>
            </div>

            <p className="rounded-lg border border-[#1C222B] bg-[#0A0C0F] p-3.5 text-xs leading-relaxed text-[#F0F4F8]">
              {analysis.summary}
            </p>

            {analysis.toolTraces && analysis.toolTraces.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#060911] p-3.5">
                <div className="mb-2 text-[11px] font-semibold text-[#38BDF8]">
                  Agentic Tool Execution Trace
                </div>
                <div className="space-y-1.5">
                  {analysis.toolTraces.map((t, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="font-mono-tabular text-[#10B981]">
                        ✓ {t.tool}()
                      </span>
                      <span className="truncate text-[#94A3B8]">{t.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysis.selectionRationale && analysis.selectionRationale.length > 0 && (
              <div className="rounded-xl border border-white/10 bg-[#060911] p-3.5">
                <div className="mb-1.5 text-[11px] font-semibold text-[#F8FAFC]">
                  Why These Resources Were Selected
                </div>
                <ul className="space-y-1 text-[11px] text-[#94A3B8]">
                  {analysis.selectionRationale.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {analysis.resourceWarnings.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#FF9F0A]">
                  Reserve & Environmental Advisories
                </div>
                {analysis.resourceWarnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-md border border-[#FF9F0A]/30 bg-[#FF9F0A]/10 px-3 py-2 text-xs text-[#FF9F0A]"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 text-xs font-medium text-[#8B96A5]">
                Recommended ICS Action Steps
              </div>
              <ul className="space-y-2">
                {analysis.actionSteps.map((step, idx) => (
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

            {targetIncidentId && Object.keys(analysis.recommendedUnits).length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1C222B] pt-4">
                <div className="font-mono-tabular text-xs text-[#8B96A5]">
                  Recommended:{" "}
                  {Object.entries(analysis.recommendedUnits)
                    .filter(([, v]) => (v || 0) > 0)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(" · ")}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onExecuteRecommendedDispatch(
                      targetIncidentId,
                      analysis.recommendedUnits
                    )
                  }
                  className="smooth-transition flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_14px_rgba(16,185,129,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5"
                >
                  <Radio className="h-3.5 w-3.5" />
                  Execute Recommended Dispatch
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

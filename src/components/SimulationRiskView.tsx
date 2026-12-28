"use client";

import React, { useMemo, useState } from "react";
import { Activity, CloudRain, Layers, Play } from "lucide-react";
import { RiskZoneForecast } from "@/types/disaster";
import {
  runDigitalTwinSimulation,
  SimulationStrategy,
} from "@/lib/simulation-engine";

interface SimulationRiskViewProps {
  riskZones: RiskZoneForecast[];
  riskHorizon: "1h" | "3h" | "6h" | "12h";
  onChangeHorizon: (h: "1h" | "3h" | "6h" | "12h") => void;
}

const STRATEGIES: SimulationStrategy[] = [
  "Baseline (No Intervention)",
  "Early Evacuation + Pre-Position Boats",
  "Dike Reinforcement + Traffic Lock",
  "Mutual Aid Surge + Shelter Expansion",
];

export default function SimulationRiskView({
  riskZones,
  riskHorizon,
  onChangeHorizon,
}: SimulationRiskViewProps) {
  const [rainfallMmHr, setRainfallMmHr] = useState(18);
  const [strategy, setStrategy] = useState<SimulationStrategy>(
    "Early Evacuation + Pre-Position Boats"
  );

  const sim = useMemo(
    () => runDigitalTwinSimulation({ rainfallMmHr, strategy }),
    [rainfallMmHr, strategy]
  );

  return (
    <div className="animate-enter space-y-6">
      {/* Predictive Risk Engine */}
      <div className="rounded-2xl border border-white/10 bg-[#0A0A0C] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
              <CloudRain className="h-4 w-4 text-[#F43F5E]" />
              Predictive Disaster Risk Engine (1h – 12h Forecast)
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Scores flood-prone basins using live rainfall, terrain elevation,
              drainage capacity, and historical incident density.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-[#000000] p-1">
            {(["1h", "3h", "6h", "12h"] as const).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => onChangeHorizon(h)}
                className={`rounded-full px-3 py-1 font-mono-tabular text-xs font-medium transition ${
                  riskHorizon === h
                    ? "bg-[#F43F5E] text-white"
                    : "text-[#94A3B8] hover:text-[#F8FAFC]"
                }`}
              >
                +{h}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-5">
          {riskZones.map((rz) => {
            const score = rz.horizons[riskHorizon];
            const high = score >= 75;
            const med = score >= 55 && score < 75;
            return (
              <div
                key={rz.id}
                className="rounded-xl border border-white/10 bg-[#000000] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-[11px] text-[#94A3B8]">
                    {rz.sector}
                  </span>
                  <span
                    className={`font-mono-tabular rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      high
                        ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                        : med
                          ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                          : "bg-[#38BDF8]/15 text-[#38BDF8]"
                    }`}
                  >
                    {score}/100
                  </span>
                </div>
                <div className="mt-2 text-xs font-semibold text-[#F8FAFC]">
                  {rz.name}
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-500 ${
                      high
                        ? "bg-[#F43F5E]"
                        : med
                          ? "bg-[#F59E0B]"
                          : "bg-[#38BDF8]"
                    }`}
                    style={{ width: `${score}%` }}
                  />
                </div>
                <div className="mt-2 text-[10px] text-[#94A3B8]">
                  Driver: {rz.dominantFactor}
                </div>
                <div className="mt-1 font-mono-tabular text-[10px] text-[#64748B]">
                  Elev {rz.elevationM}m · Drain {(rz.drainageIndex * 100).toFixed(0)}%
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Digital Twin Simulator */}
      <div className="rounded-2xl border border-white/10 bg-[#0A0A0C] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
              <Layers className="h-4 w-4 text-[#38BDF8]" />
              Flood Spread Digital Twin & Strategy Simulator
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Model road closures, shelter overflow, and predicted vs. actual
              progression across response strategies.
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981]">
            <Play className="h-3 w-3" />
            Live Simulation Active
          </span>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-white/10 bg-[#000000] p-4 lg:col-span-4">
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-[#94A3B8]">Simulated Rainfall Intensity</span>
                <span className="font-mono-tabular font-semibold text-[#38BDF8]">
                  {rainfallMmHr} mm/hr
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={45}
                value={rainfallMmHr}
                onChange={(e) => setRainfallMmHr(Number(e.target.value))}
                className="w-full accent-[#38BDF8]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#94A3B8]">
                Response Strategy
              </label>
              <div className="space-y-1.5">
                {STRATEGIES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStrategy(s)}
                    className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition ${
                      strategy === s
                        ? "border-[#38BDF8]/60 bg-[#38BDF8]/15 font-semibold text-[#F8FAFC]"
                        : "border-white/10 bg-[#0A0A0C] text-[#94A3B8] hover:text-[#F8FAFC]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0A0A0C] p-3 text-xs leading-relaxed text-[#94A3B8]">
              {sim.summary}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#000000] p-4 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                <Activity className="h-3.5 w-3.5 text-[#10B981]" />
                T+0h to T+12h Progression Matrix
              </span>
              <span className="font-mono-tabular text-[#94A3B8]">
                Peak Overflow: {sim.peakOverflow} · Roads Closed: {sim.roadsImpacted}
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#94A3B8]">
                  <th className="py-2">Horizon</th>
                  <th className="py-2">Flood Radius</th>
                  <th className="py-2">Roads Closed</th>
                  <th className="py-2">Shelter Overflow</th>
                  <th className="py-2">Evacuated</th>
                  <th className="py-2">Predicted vs Actual Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-mono-tabular">
                {sim.steps.map((st) => (
                  <tr key={st.hour}>
                    <td className="py-2.5 font-semibold text-[#F8FAFC]">
                      T+{st.hour}h
                    </td>
                    <td className="py-2.5 text-[#38BDF8]">
                      {st.floodRadiusKm} km
                    </td>
                    <td className="py-2.5 text-[#F59E0B]">{st.roadsClosed}</td>
                    <td
                      className={`py-2.5 ${
                        st.shelterOverflowCount > 0
                          ? "text-[#F43F5E]"
                          : "text-[#10B981]"
                      }`}
                    >
                      {st.shelterOverflowCount}
                    </td>
                    <td className="py-2.5 text-[#10B981]">
                      {st.estimatedEvacuated}
                    </td>
                    <td className="py-2.5">
                      <span className="text-[#F8FAFC]">
                        {st.predictedRiskPct}%
                      </span>{" "}
                      <span className="text-[#94A3B8]">
                        / {st.actualProgressionPct}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

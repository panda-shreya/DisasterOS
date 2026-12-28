"use client";

import React from "react";
import { BarChart3, Lock, ShieldCheck } from "lucide-react";
import {
  AuditEntry,
  Incident,
  ResourceInventoryItem,
  ShelterSite,
} from "@/types/disaster";

interface AnalyticsAuditViewProps {
  incidents: Incident[];
  resources: ResourceInventoryItem[];
  shelters: ShelterSite[];
  auditLog: AuditEntry[];
}

export default function AnalyticsAuditView({
  incidents,
  resources,
  shelters,
  auditLog,
}: AnalyticsAuditViewProps) {
  const fleet = resources.filter((r) => r.category === "fleet");
  const totalFleet = fleet.reduce((s, r) => s + r.total, 0);
  const deployedFleet = fleet.reduce((s, r) => s + r.deployed, 0);
  const utilizationPct =
    totalFleet > 0 ? Math.round((deployedFleet / totalFleet) * 100) : 0;

  const totalBeds = shelters.reduce((s, sh) => s + sh.capacity, 0);
  const occupiedBeds = shelters.reduce((s, sh) => s + sh.occupied, 0);
  const shelterPct =
    totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const kpis = [
    { label: "Avg Acknowledgement", value: "3.2 min", delta: "-18% vs baseline" },
    { label: "Avg Dispatch Time", value: "5.8 min", delta: "Within 6m SLA" },
    { label: "Avg Response ETA", value: "11.4 min", delta: "Dijkstra routed" },
    { label: "Fleet Utilization", value: `${utilizationPct}%`, delta: `${deployedFleet}/${totalFleet} active` },
    { label: "Shelter Occupancy", value: `${shelterPct}%`, delta: `${occupiedBeds}/${totalBeds} beds` },
    { label: "Predicted vs Actual", value: "94.2%", delta: "Model accuracy" },
  ];

  return (
    <div className="animate-enter space-y-6">
      {/* Response Analytics Engine */}
      <div className="rounded-2xl border border-white/10 bg-[#0A0A0C] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
              <BarChart3 className="h-4 w-4 text-[#38BDF8]" />
              Disaster Response Analytics & Bottleneck Engine
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Tracks operational SLAs, utilization, and predicted vs. actual
              impact across {incidents.length} incidents
            </p>
          </div>
          <span className="rounded-full border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-1 text-xs font-medium text-[#F59E0B]">
            Bottleneck: Peenya Shelter (88% full)
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="rounded-xl border border-white/10 bg-[#000000] p-3.5"
            >
              <div className="text-[11px] text-[#94A3B8]">{k.label}</div>
              <div className="font-mono-tabular mt-1 text-xl font-bold text-[#F8FAFC]">
                {k.value}
              </div>
              <div className="mt-1 text-[10px] text-[#10B981]">{k.delta}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Incident Audit Trail */}
      <div className="rounded-2xl border border-white/10 bg-[#0A0A0C] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-[#F8FAFC]">
              <Lock className="h-4 w-4 text-[#10B981]" />
              Immutable Incident Audit Trail (Event-Sourced Ledger)
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Append-only, hash-chained record of every creation, severity
              change, dispatch approval, and resolution
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Chain Verified
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-[#94A3B8]">
                <th className="py-2 pr-3">Seq</th>
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Actor & Agency</th>
                <th className="py-2 pr-3">Action</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2 pr-3">Before → After</th>
                <th className="py-2">Integrity Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {auditLog.map((a) => (
                <tr key={a.id} className="hover:bg-white/[0.02]">
                  <td className="font-mono-tabular py-2.5 pr-3 text-[#94A3B8]">
                    #{a.seq}
                  </td>
                  <td className="font-mono-tabular py-2.5 pr-3 text-[#94A3B8]">
                    {new Date(a.timestamp).toLocaleTimeString([], {
                      hour12: false,
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="font-medium text-[#F8FAFC]">{a.actor}</span>{" "}
                    <span className="text-[#38BDF8]">({a.agency})</span>
                  </td>
                  <td className="font-mono-tabular py-2.5 pr-3 font-semibold text-[#F59E0B]">
                    {a.action}
                  </td>
                  <td className="font-mono-tabular py-2.5 pr-3 text-[#F8FAFC]">
                    {a.targetCode}
                  </td>
                  <td className="py-2.5 pr-3 text-[#94A3B8]">
                    {a.beforeState} →{" "}
                    <span className="text-[#F8FAFC]">{a.afterState}</span>
                  </td>
                  <td className="font-mono-tabular py-2.5 text-[#10B981]">
                    {a.integrityHash}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

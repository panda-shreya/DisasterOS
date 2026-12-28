"use client";

import React, { useMemo, useState } from "react";
import { Download, FileJson, Search, SlidersHorizontal } from "lucide-react";
import { Incident, IncidentStatus } from "@/types/disaster";

interface IncidentsViewProps {
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export default function IncidentsView({
  incidents,
  onSelectIncident,
  onExportCsv,
  onExportJson,
}: IncidentsViewProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | IncidentStatus>(
    "All"
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incidents
      .filter((i) => (statusFilter === "All" ? true : i.status === statusFilter))
      .filter((i) =>
        q
          ? `${i.code} ${i.type} ${i.location} ${i.sector} ${i.severity}`
              .toLowerCase()
              .includes(q)
          : true
      )
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [incidents, query, statusFilter]);

  const counts = useMemo(
    () => ({
      All: incidents.length,
      Active: incidents.filter((i) => i.status === "Active").length,
      Contained: incidents.filter((i) => i.status === "Contained").length,
      Resolved: incidents.filter((i) => i.status === "Resolved").length,
    }),
    [incidents]
  );

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-[#1C222B] bg-[#11151B] p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["All", "Active", "Contained", "Resolved"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                statusFilter === tab
                  ? "bg-[#1C222B] text-[#F0F4F8]"
                  : "text-[#8B96A5] hover:text-[#F0F4F8]"
              }`}
            >
              {tab}{" "}
              <span className="font-mono-tabular ml-1 text-[11px] text-[#8B96A5]">
                {counts[tab]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8B96A5]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by code, type, sector..."
              className="w-56 rounded-md border border-[#1C222B] bg-[#0A0C0F] py-1.5 pl-8 pr-3 text-xs text-[#F0F4F8] placeholder:text-[#4F5A69] focus:border-[#0A84FF] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="smooth-transition flex items-center gap-1.5 rounded-full border border-white/12 bg-[#000000] px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-white/25"
          >
            <Download className="h-3.5 w-3.5 text-[#0A84FF]" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="smooth-transition flex items-center gap-1.5 rounded-full border border-white/12 bg-[#000000] px-3.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-white/25"
          >
            <FileJson className="h-3.5 w-3.5 text-[#30D158]" />
            SitRep JSON
          </button>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="overflow-hidden rounded-lg border border-[#1C222B] bg-[#11151B]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#1C222B] bg-[#0A0C0F] text-[#8B96A5]">
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Incident & Location</th>
                <th className="px-4 py-3 font-medium">Sector</th>
                <th className="px-4 py-3 font-medium">Severity</th>
                <th className="px-4 py-3 font-medium">Priority</th>
                <th className="px-4 py-3 font-medium">Affected</th>
                <th className="px-4 py-3 font-medium">Units</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C222B]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-xs text-[#8B96A5]"
                  >
                    No incidents match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inc) => {
                  const totalUnits =
                    inc.assignedUnits.ambulances +
                    inc.assignedUnits.fireTrucks +
                    inc.assignedUnits.rescueTeams +
                    inc.assignedUnits.boats +
                    inc.assignedUnits.helicopters;
                  return (
                    <tr
                      key={inc.id}
                      onClick={() => onSelectIncident(inc)}
                      className="cursor-pointer transition hover:bg-[#171C24]"
                    >
                      <td className="font-mono-tabular px-4 py-3 font-semibold text-[#F0F4F8]">
                        {inc.code}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#F0F4F8]">
                          {inc.type}
                        </div>
                        <div className="text-[11px] text-[#8B96A5]">
                          {inc.location}
                        </div>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-[#8B96A5]">
                        {inc.sector}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                            inc.severity === "Critical"
                              ? "bg-[#FF453A]/15 text-[#FF453A]"
                              : inc.severity === "High"
                                ? "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                                : inc.severity === "Medium"
                                  ? "bg-[#0A84FF]/15 text-[#0A84FF]"
                                  : "bg-[#30D158]/15 text-[#30D158]"
                          }`}
                        >
                          {inc.severity}
                        </span>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 font-semibold text-[#F0F4F8]">
                        {inc.priorityScore.toFixed(1)}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-[#F0F4F8]">
                        {inc.peopleAffected}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-[#8B96A5]">
                        {totalUnits} active
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            inc.status === "Resolved"
                              ? "text-[#30D158]"
                              : inc.status === "Contained"
                                ? "text-[#FF9F0A]"
                                : "text-[#FF453A]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              inc.status === "Resolved"
                                ? "bg-[#30D158]"
                                : inc.status === "Contained"
                                  ? "bg-[#FF9F0A]"
                                  : "bg-[#FF453A]"
                            }`}
                          />
                          {inc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0A84FF]">
                          <SlidersHorizontal className="h-3 w-3" />
                          Manage
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { Plus, ShieldCheck, Zap, HeartPulse } from "lucide-react";
import {
  ResourceInventoryItem,
  ResourceKey,
  ShelterSite,
} from "@/types/disaster";

interface ResourcesViewProps {
  resources: ResourceInventoryItem[];
  shelters: ShelterSite[];
  onRestockResource: (key: ResourceKey, amount: number) => void;
  onAdjustShelterOccupancy: (shelterId: string, delta: number) => void;
}

export default function ResourcesView({
  resources,
  shelters,
  onRestockResource,
  onAdjustShelterOccupancy,
}: ResourcesViewProps) {
  return (
    <div className="space-y-6">
      {/* Fleet & Supply Matrix */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F0F4F8]">
              Fleet & Supply Readiness Matrix
            </h2>
            <p className="text-xs text-[#8B96A5]">
              Real-time availability synced with active incident dispatches
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {resources.map((item) => {
            const availPct =
              item.total > 0
                ? Math.round((item.available / item.total) * 100)
                : 0;
            const lowReserve = availPct <= 35;

            return (
              <div
                key={item.key}
                className="flex flex-col justify-between rounded-lg border border-[#1C222B] bg-[#11151B] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-medium text-[#8B96A5]">
                      {item.label}
                    </div>
                    <span
                      className={`font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        lowReserve
                          ? "bg-[#FF453A]/15 text-[#FF453A]"
                          : "bg-[#30D158]/15 text-[#30D158]"
                      }`}
                    >
                      {item.readinessPct}% ready
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-mono-tabular text-2xl font-bold text-[#F0F4F8]">
                      {item.available}
                    </span>
                    <span className="font-mono-tabular text-xs text-[#8B96A5]">
                      / {item.total} {item.unit}
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1C222B]">
                    <div
                      className={`h-full transition-all ${
                        lowReserve ? "bg-[#FF453A]" : "bg-[#0A84FF]"
                      }`}
                      style={{ width: `${availPct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#1C222B] pt-2.5 text-[11px]">
                  <span className="font-mono-tabular text-[#8B96A5]">
                    {item.deployed} deployed
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onRestockResource(
                        item.key,
                        item.category === "supplies" ? 20 : 2
                      )
                    }
                    className="flex items-center gap-1 font-medium text-[#0A84FF] transition hover:text-[#409cff]"
                  >
                    <Plus className="h-3 w-3" />
                    Add Reserve
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Emergency Shelter Capacity */}
      <div>
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-[#F0F4F8]">
            Emergency Shelter Network
          </h2>
          <p className="text-xs text-[#8B96A5]">
            Live intake capacity, backup power, and triage post readiness
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {shelters.map((sh) => {
            const pct = Math.round((sh.occupied / sh.capacity) * 100);
            return (
              <div
                key={sh.id}
                className="rounded-lg border border-[#1C222B] bg-[#11151B] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#F0F4F8]">
                      {sh.name}
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-xs text-[#8B96A5]">
                      {sh.sector} · {sh.lat.toFixed(3)}, {sh.lng.toFixed(3)}
                    </div>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      sh.status === "Full"
                        ? "bg-[#FF453A]/15 text-[#FF453A]"
                        : sh.status === "Near Capacity"
                          ? "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                          : "bg-[#30D158]/15 text-[#30D158]"
                    }`}
                  >
                    {sh.status}
                  </span>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#8B96A5]">Occupancy</span>
                    <span className="font-mono-tabular text-[#F0F4F8]">
                      {sh.occupied} / {sh.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C222B]">
                    <div
                      className={`h-full transition-all ${
                        pct >= 85
                          ? "bg-[#FF9F0A]"
                          : "bg-[#30D158]"
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#1C222B] pt-2.5 text-xs">
                  <div className="flex items-center gap-3 text-[#8B96A5]">
                    <span className="flex items-center gap-1">
                      <HeartPulse
                        className={`h-3.5 w-3.5 ${
                          sh.hasMedical ? "text-[#30D158]" : "text-[#4F5A69]"
                        }`}
                      />
                      Medical
                    </span>
                    <span className="flex items-center gap-1">
                      <Zap
                        className={`h-3.5 w-3.5 ${
                          sh.hasPower ? "text-[#30D158]" : "text-[#4F5A69]"
                        }`}
                      />
                      Generator
                    </span>
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0A84FF]" />
                      Verified
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAdjustShelterOccupancy(sh.id, -10)}
                      className="rounded border border-[#1C222B] bg-[#0A0C0F] px-2 py-0.5 font-mono-tabular text-[11px] text-[#8B96A5] hover:text-[#F0F4F8]"
                    >
                      -10
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustShelterOccupancy(sh.id, 10)}
                      className="rounded border border-[#1C222B] bg-[#0A0C0F] px-2 py-0.5 font-mono-tabular text-[11px] text-[#8B96A5] hover:text-[#F0F4F8]"
                    >
                      +10
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

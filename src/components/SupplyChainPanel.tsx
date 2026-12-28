"use client";

import React from "react";
import { PackageCheck, RefreshCw, Truck } from "lucide-react";
import { MutualAidRequest, SupplyChainItem } from "@/types/disaster";

interface SupplyChainPanelProps {
  supplies: SupplyChainItem[];
  mutualAid: MutualAidRequest[];
  onReplenishSupply: (id: string, amount: number) => void;
  onRequestMutualAid: (agency: string, item: string, quantity: number) => void;
  onAdvanceMutualAid: (id: string) => void;
}

export default function SupplyChainPanel({
  supplies,
  mutualAid,
  onReplenishSupply,
  onRequestMutualAid,
  onAdvanceMutualAid,
}: SupplyChainPanelProps) {
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-12">
      {/* Supply Burn-Rate & Shortage Forecast */}
      <div className="rounded-2xl border border-white/10 bg-[#0D131F] p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Emergency Supply Chain & Shortage Forecast
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Tracks shelter consumption burn-rate and hours until depletion
            </p>
          </div>
        </div>

        <div className="divide-y divide-white/10">
          {supplies.map((s) => {
            const hoursLeft = Math.max(
              1,
              Math.round(s.stock / Math.max(1, s.burnRatePerHour))
            );
            return (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#F8FAFC]">
                      {s.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        s.status === "Critical"
                          ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                          : s.status === "Low"
                            ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                            : "bg-[#10B981]/15 text-[#10B981]"
                      }`}
                    >
                      {s.status}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-[#94A3B8]">
                    {s.stock} {s.unit} · Burn {s.burnRatePerHour}/hr · Est.{" "}
                    {hoursLeft}h remaining
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onReplenishSupply(s.id, 150)}
                  className="flex items-center gap-1 rounded-full border border-white/12 bg-[#060911] px-3 py-1.5 text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8]/40"
                >
                  <RefreshCw className="h-3 w-3" />
                  Replenish +150
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mutual Aid Logistics */}
      <div className="rounded-2xl border border-white/10 bg-[#0D131F] p-5 lg:col-span-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F8FAFC]">
              Inter-Agency Mutual Aid
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Request & track external agency deliveries
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onRequestMutualAid(
                "Adjacent District SDRF",
                "Trauma & IV Medicine Kits",
                60
              )
            }
            className="rounded-full bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            + Request Aid
          </button>
        </div>

        <div className="space-y-2.5">
          {mutualAid.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-white/10 bg-[#060911] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F8FAFC]">{m.item}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    m.status === "Delivered"
                      ? "bg-[#10B981]/15 text-[#10B981]"
                      : m.status === "In Transit"
                        ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                        : "bg-[#F59E0B]/15 text-[#F59E0B]"
                  }`}
                >
                  {m.status}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#94A3B8]">
                {m.agency} · Qty {m.quantity} · ETA {m.etaMinutes}m
              </div>
              {m.status !== "Delivered" && (
                <button
                  type="button"
                  onClick={() => onAdvanceMutualAid(m.id)}
                  className="mt-2.5 flex items-center gap-1 rounded-full border border-white/12 bg-[#0D131F] px-3 py-1 text-[11px] font-medium text-[#10B981] hover:border-[#10B981]/40"
                >
                  {m.status === "Requested" ? (
                    <>
                      <Truck className="h-3 w-3" /> Mark In Transit
                    </>
                  ) : (
                    <>
                      <PackageCheck className="h-3 w-3" /> Confirm Delivery
                    </>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

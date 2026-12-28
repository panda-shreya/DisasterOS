"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Bot,
  CloudRain,
  Compass,
  Download,
  Layers,
  Map as MapIcon,
  Radio,
  ShieldCheck,
  Thermometer,
  Truck,
  Wind,
} from "lucide-react";
import {
  INITIAL_INCIDENTS,
  INITIAL_RESOURCES,
  INITIAL_SHELTERS,
} from "@/lib/seed-data";
import { WeatherTelemetry } from "@/types/disaster";

export default function OverviewDashboard() {
  const [weather, setWeather] = useState<WeatherTelemetry | null>(null);

  useEffect(() => {
    fetch("/api/weather?lat=12.9716&lng=77.5946")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setWeather(data);
      })
      .catch(() => {});
  }, []);

  const activeIncidents = INITIAL_INCIDENTS.filter(
    (i) => i.status !== "Resolved"
  );
  const totalDeployed = INITIAL_RESOURCES.filter(
    (r) => r.category === "fleet"
  ).reduce((sum, r) => sum + r.deployed, 0);
  const totalAvailable = INITIAL_RESOURCES.filter(
    (r) => r.category === "fleet"
  ).reduce((sum, r) => sum + r.available, 0);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#000000] text-[#F8FAFC]">
      {/* Subtle atmospheric radial depth */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-white/[0.03] blur-[140px]" />
        <div className="absolute -right-40 top-20 h-[460px] w-[460px] rounded-full bg-[#F43F5E]/10 blur-[140px]" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#000000]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white shadow-[0_4px_14px_rgba(244,63,94,0.4)]">
              <Radio className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold text-[#F8FAFC]">
              Disaster<span className="text-[#F43F5E]">OS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 text-xs font-medium text-[#94A3B8] md:flex">
            <a href="#idea" className="smooth-transition hover:text-[#F8FAFC]">
              The Idea
            </a>
            <a
              href="#capabilities"
              className="smooth-transition hover:text-[#F8FAFC]"
            >
              Capabilities
            </a>
            <a
              href="#live-demo"
              className="smooth-transition hover:text-[#F8FAFC]"
            >
              Live Demo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981] sm:inline-flex">
              <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Systems Nominal
            </span>
            <Link
              href="/demo"
              className="smooth-transition rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_16px_rgba(244,63,94,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 hover:shadow-[0_6px_22px_rgba(244,63,94,0.48)]"
            >
              Open Command Center
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Hero Section */}
        <section className="grid gap-10 border-b border-white/10 py-16 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="animate-enter space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#38BDF8]/25 bg-[#0A0A0C]/80 px-3.5 py-1.5 text-xs text-[#38BDF8] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
              Keyless Leaflet Geospatial Engine + Open-Meteo Telemetry
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.08] text-[#F8FAFC] sm:text-5xl">
              Unified emergency command for real-time disaster response.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#94A3B8]">
              During floods, industrial fires, and structural collapses, response
              teams lose critical minutes switching between disconnected maps,
              spreadsheets, and radio logs. DisasterOS brings incident triage,
              live unit dispatch, shelter capacity, and weather telemetry into one
              operational surface.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/demo"
                className="smooth-transition rounded-full bg-[#F8FAFC] px-6 py-3 text-sm font-semibold text-[#000000] shadow-[0_8px_24px_rgba(248,250,252,0.18)] hover:-translate-y-0.5 hover:bg-white"
              >
                Launch Live Demo
              </Link>
              <a
                href="#capabilities"
                className="smooth-transition rounded-full border border-white/15 bg-[#0A0A0C]/80 px-6 py-3 text-sm font-medium text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:border-white/30 hover:bg-[#141418]"
              >
                Explore Functionalities
              </a>
            </div>
          </div>

          {/* Live Sector Snapshot Card */}
          <div className="animate-enter-delay-1 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0A0A0C]/90 shadow-[0_24px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                  <span className="relative flex h-4 w-4 items-center justify-center">
                    <span className="animate-radar absolute inset-0 rounded-full border border-dashed border-[#38BDF8]/60" />
                    <Activity className="h-3 w-3 text-[#10B981]" />
                  </span>
                  Live Sector Snapshot
                </div>
                <span className="font-mono-tabular rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-[#94A3B8]">
                  12.97°N, 77.59°E
                </span>
              </div>

              <div className="divide-y divide-white/10">
                {/* Weather Row */}
                <div className="flex items-center justify-between px-5 py-3.5 text-xs">
                  <div className="flex items-center gap-2 text-[#94A3B8]">
                    <Thermometer className="h-3.5 w-3.5 text-[#F59E0B]" />
                    <span>{weather ? weather.condition : "Syncing weather..."}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular text-[#F8FAFC]">
                    <span>{weather ? `${weather.temperatureC}°C` : "--"}</span>
                    <span className="flex items-center gap-1 text-[#94A3B8]">
                      <Wind className="h-3 w-3 text-[#38BDF8]" />
                      {weather ? `${weather.windSpeedKmh} km/h` : "--"}
                    </span>
                    <span className="flex items-center gap-1 text-[#94A3B8]">
                      <CloudRain className="h-3 w-3 text-[#38BDF8]" />
                      {weather ? `${weather.precipitationMm} mm` : "--"}
                    </span>
                  </div>
                </div>

                {/* Seeded Active Incidents Preview */}
                {activeIncidents.slice(0, 2).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between px-5 py-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-semibold text-[#F8FAFC]">
                          {inc.code}
                        </span>
                        <span className="text-[#F8FAFC]">{inc.type}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                        {inc.location}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        inc.severity === "Critical"
                          ? "bg-[#F43F5E]/15 text-[#F43F5E]"
                          : "bg-[#F59E0B]/15 text-[#F59E0B]"
                      }`}
                    >
                      {inc.severity}
                    </span>
                  </div>
                ))}

                {/* Fleet Summary */}
                <div className="grid grid-cols-3 divide-x divide-white/10 bg-[#000000]/60 text-center">
                  <div className="py-3.5">
                    <div className="font-mono-tabular text-lg font-bold text-[#F8FAFC]">
                      {activeIncidents.length}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">Open Incidents</div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-mono-tabular text-lg font-bold text-[#38BDF8]">
                      {totalDeployed}/{totalDeployed + totalAvailable}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">Units Deployed</div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-mono-tabular text-lg font-bold text-[#10B981]">
                      {INITIAL_SHELTERS.length}
                    </div>
                    <div className="text-[11px] text-[#94A3B8]">Active Shelters</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The Idea & Operational Flow */}
        <section id="idea" className="border-b border-white/10 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
              Built around the Incident Command System workflow
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
              Every action in DisasterOS updates downstream inventory, map
              perimeters, and situation reports automatically—with zero external
              API keys required to run.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="font-mono-tabular inline-block rounded-full bg-[#F43F5E]/15 px-3 py-1 text-[11px] font-semibold text-[#F43F5E]">
                01 / Intake & Triage
              </div>
              <h3 className="font-display mt-3.5 text-base font-semibold text-[#F8FAFC]">
                Pin coordinates & score severity
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                Operators log incidents via form or click directly on the Leaflet
                map. The ICS engine scores priority (0–10) from hazard type,
                affected population, and field keywords.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="font-mono-tabular inline-block rounded-full bg-[#38BDF8]/15 px-3 py-1 text-[11px] font-semibold text-[#38BDF8]">
                02 / Live Dispatch
              </div>
              <h3 className="font-display mt-3.5 text-base font-semibold text-[#F8FAFC]">
                Assign units from real reserves
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                Dispatching ambulances, fire engines, USAR squads, boats, or
                medevac helicopters deducts from available fleet pools in real
                time and logs every movement.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <div className="font-mono-tabular inline-block rounded-full bg-[#10B981]/15 px-3 py-1 text-[11px] font-semibold text-[#10B981]">
                03 / Containment & Return
              </div>
              <h3 className="font-display mt-3.5 text-base font-semibold text-[#F8FAFC]">
                Automatic fleet reclamation
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                Transitioning an incident to Resolved automatically returns
                assigned units to the reserve pool and updates exportable CSV
                and JSON Situation Reports.
              </p>
            </div>
          </div>
        </section>

        {/* Core Functionalities */}
        <section id="capabilities" className="border-b border-white/10 py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
              Core platform functionalities
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
              Four integrated modules share one synchronized operational state
              persisted locally in your browser.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="smooth-transition rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-white/25 hover:bg-[#141418]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F43F5E]/15 text-[#F43F5E]">
                  <MapIcon className="h-4 w-4" />
                </span>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Keyless Leaflet Tactical Map
                </h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Powered by Leaflet with OpenStreetMap tiles and dark tactical
                mode—no Mapbox or Google Maps API key required. Displays
                severity-coded markers, containment perimeter rings, shelter
                locations, and mobile unit patrol tracking.
              </p>
            </div>

            <div className="smooth-transition rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-white/25 hover:bg-[#141418]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
                  <Bot className="h-4 w-4" />
                </span>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  ICS Tactical Copilot
                </h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Evaluates active incidents, fleet reserve bottlenecks, and live
                weather advisories to compute evacuation radii, ETAs, and
                actionable step-by-step protocols with one-click unit dispatch.
              </p>
            </div>

            <div className="smooth-transition rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-white/25 hover:bg-[#141418]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
                  <Truck className="h-4 w-4" />
                </span>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Fleet, Supply & Shelter Matrix
                </h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Monitor readiness across 8 vehicle and supply categories plus 4
                emergency shelters with backup power and medical post status,
                with live occupancy and reserve controls.
              </p>
            </div>

            <div className="smooth-transition rounded-2xl border border-white/10 bg-[#0A0A0C]/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:border-white/25 hover:bg-[#141418]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
                  <Download className="h-4 w-4" />
                </span>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC]">
                  Live Weather & SitRep Exports
                </h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Streams live temperature, wind, and precipitation from Open-Meteo
                without API keys, and exports structured CSV and JSON Situation
                Reports from the incident ledger.
              </p>
            </div>
          </div>
        </section>

        {/* Live Demo Launchpad */}
        <section id="live-demo" className="py-16 lg:py-20">
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#0A0A0C] via-[#0E0E12] to-[#0A0A0C] shadow-[0_24px_80px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/25 bg-[#10B981]/10 px-3 py-1 text-xs font-medium text-[#10B981]">
                  <ShieldCheck className="h-4 w-4" />
                  Interactive Sandbox Ready — Zero Sign-In or API Keys
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
                  Experience the live DisasterOS Command Center
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[#94A3B8]">
                  Jump straight into the operational console pre-loaded with
                  active flood, fire, and landslide scenarios. Report new
                  incidents, dispatch units on the Leaflet map, test the ICS
                  Copilot, and export SitReps.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/demo"
                    className="smooth-transition rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(244,63,94,0.4),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(244,63,94,0.5)]"
                  >
                    Enter Live Command Center
                  </Link>
                  <Link
                    href="/demo?tab=copilot"
                    className="smooth-transition rounded-full border border-white/15 bg-[#000000]/80 px-5 py-3 text-sm font-medium text-[#F8FAFC] hover:border-white/30 hover:bg-[#141418]"
                  >
                    Try Triage Copilot
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                {[
                  {
                    href: "/demo?tab=map",
                    icon: MapIcon,
                    title: "Command Map",
                    desc: "Leaflet map, perimeters & pin mode",
                  },
                  {
                    href: "/demo?tab=incidents",
                    icon: Layers,
                    title: "Incident Ledger",
                    desc: "Filter, manage & export SitReps",
                  },
                  {
                    href: "/demo?tab=resources",
                    icon: Truck,
                    title: "Resources & Fleet",
                    desc: "Vehicles, kits & shelter capacity",
                  },
                  {
                    href: "/demo?tab=copilot",
                    icon: Compass,
                    title: "ICS Copilot",
                    desc: "Tactical briefs & unit dispatch",
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="smooth-transition rounded-2xl border border-white/10 bg-[#000000]/70 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:-translate-y-0.5 hover:border-[#38BDF8]/40 hover:bg-[#141418]"
                    >
                      <Icon className="h-4 w-4 text-[#38BDF8]" />
                      <div className="mt-2.5 text-xs font-semibold text-[#F8FAFC]">
                        {item.title}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#94A3B8]">
                        {item.desc}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#94A3B8] sm:px-8">
          <span>DisasterOS | Emergency Intelligence & Dispatch Platform</span>
          <span className="font-mono-tabular">
            Leaflet + OpenStreetMap · Open-Meteo Telemetry
          </span>
        </div>
      </footer>
    </div>
  );
}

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
    <div className="min-h-screen bg-[#090B0E] text-[#F0F4F8]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#1C222B] bg-[#090B0E]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FF453A] text-white">
              <Radio className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold text-[#F0F4F8]">
              Disaster<span className="text-[#FF453A]">OS</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-xs font-medium text-[#8B96A5] md:flex">
            <a href="#idea" className="smooth-transition hover:text-[#F0F4F8]">
              The Idea
            </a>
            <a
              href="#capabilities"
              className="smooth-transition hover:text-[#F0F4F8]"
            >
              Capabilities
            </a>
            <a
              href="#live-demo"
              className="smooth-transition hover:text-[#F0F4F8]"
            >
              Live Demo
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-xs text-[#30D158] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#30D158]" />
              Systems Nominal
            </span>
            <Link
              href="/demo"
              className="smooth-transition rounded-md bg-[#FF453A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff5a50]"
            >
              Open Command Center
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Hero Section */}
        <section className="grid gap-10 border-b border-[#1C222B] py-16 lg:grid-cols-12 lg:items-center lg:py-24">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1C222B] bg-[#10141A] px-3 py-1 text-xs text-[#8B96A5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0A84FF]" />
              Keyless Leaflet Geospatial Engine + Open-Meteo Telemetry
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.1] text-[#F0F4F8] sm:text-5xl">
              Unified emergency command for real-time disaster response.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#8B96A5]">
              During floods, industrial fires, and structural collapses, response
              teams lose critical minutes switching between disconnected maps,
              spreadsheets, and radio logs. DisasterOS brings incident triage,
              live unit dispatch, shelter capacity, and weather telemetry into one
              operational surface.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/demo"
                className="smooth-transition rounded-md bg-[#F0F4F8] px-5 py-2.5 text-sm font-semibold text-[#090B0E] hover:bg-white"
              >
                Launch Live Demo
              </Link>
              <a
                href="#capabilities"
                className="smooth-transition rounded-md border border-[#1C222B] bg-[#10141A] px-5 py-2.5 text-sm font-medium text-[#F0F4F8] hover:border-[#2A3340] hover:bg-[#161B23]"
              >
                Explore Functionalities
              </a>
            </div>
          </div>

          {/* Live Sector Snapshot Card */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-xl border border-[#1C222B] bg-[#10141A]">
              <div className="flex items-center justify-between border-b border-[#1C222B] px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#F0F4F8]">
                  <Activity className="h-3.5 w-3.5 text-[#30D158]" />
                  Live Sector Snapshot
                </div>
                <span className="font-mono-tabular text-[11px] text-[#8B96A5]">
                  12.97°N, 77.59°E
                </span>
              </div>

              <div className="divide-y divide-[#1C222B]">
                {/* Weather Row */}
                <div className="flex items-center justify-between px-4 py-3.5 text-xs">
                  <div className="flex items-center gap-2 text-[#8B96A5]">
                    <Thermometer className="h-3.5 w-3.5 text-[#FF9F0A]" />
                    <span>{weather ? weather.condition : "Syncing weather..."}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular text-[#F0F4F8]">
                    <span>{weather ? `${weather.temperatureC}°C` : "--"}</span>
                    <span className="flex items-center gap-1 text-[#8B96A5]">
                      <Wind className="h-3 w-3 text-[#0A84FF]" />
                      {weather ? `${weather.windSpeedKmh} km/h` : "--"}
                    </span>
                    <span className="flex items-center gap-1 text-[#8B96A5]">
                      <CloudRain className="h-3 w-3 text-[#0A84FF]" />
                      {weather ? `${weather.precipitationMm} mm` : "--"}
                    </span>
                  </div>
                </div>

                {/* Seeded Active Incidents Preview */}
                {activeIncidents.slice(0, 2).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between px-4 py-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-semibold text-[#F0F4F8]">
                          {inc.code}
                        </span>
                        <span className="text-[#F0F4F8]">{inc.type}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8B96A5]">
                        {inc.location}
                      </div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        inc.severity === "Critical"
                          ? "bg-[#FF453A]/15 text-[#FF453A]"
                          : "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                      }`}
                    >
                      {inc.severity}
                    </span>
                  </div>
                ))}

                {/* Fleet Summary */}
                <div className="grid grid-cols-3 divide-x divide-[#1C222B] bg-[#090B0E]/60 text-center">
                  <div className="py-3">
                    <div className="font-mono-tabular text-lg font-bold text-[#F0F4F8]">
                      {activeIncidents.length}
                    </div>
                    <div className="text-[11px] text-[#8B96A5]">Open Incidents</div>
                  </div>
                  <div className="py-3">
                    <div className="font-mono-tabular text-lg font-bold text-[#0A84FF]">
                      {totalDeployed}/{totalDeployed + totalAvailable}
                    </div>
                    <div className="text-[11px] text-[#8B96A5]">Units Deployed</div>
                  </div>
                  <div className="py-3">
                    <div className="font-mono-tabular text-lg font-bold text-[#30D158]">
                      {INITIAL_SHELTERS.length}
                    </div>
                    <div className="text-[11px] text-[#8B96A5]">Active Shelters</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The Idea & Operational Flow */}
        <section id="idea" className="border-b border-[#1C222B] py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#F0F4F8] sm:text-3xl">
              Built around the Incident Command System workflow
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#8B96A5]">
              Every action in DisasterOS updates downstream inventory, map
              perimeters, and situation reports automatically—with zero external
              API keys required to run.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-[#1C222B] bg-[#10141A] p-6">
              <div className="font-mono-tabular text-xs font-semibold text-[#FF453A]">
                01 / Intake & Triage
              </div>
              <h3 className="font-display mt-2 text-base font-semibold text-[#F0F4F8]">
                Pin coordinates & score severity
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#8B96A5]">
                Operators log incidents via form or click directly on the Leaflet
                map. The ICS engine scores priority (0–10) from hazard type,
                affected population, and field keywords.
              </p>
            </div>

            <div className="rounded-xl border border-[#1C222B] bg-[#10141A] p-6">
              <div className="font-mono-tabular text-xs font-semibold text-[#0A84FF]">
                02 / Live Dispatch
              </div>
              <h3 className="font-display mt-2 text-base font-semibold text-[#F0F4F8]">
                Assign units from real reserves
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#8B96A5]">
                Dispatching ambulances, fire engines, USAR squads, boats, or
                medevac helicopters deducts from available fleet pools in real
                time and logs every movement.
              </p>
            </div>

            <div className="rounded-xl border border-[#1C222B] bg-[#10141A] p-6">
              <div className="font-mono-tabular text-xs font-semibold text-[#30D158]">
                03 / Containment & Return
              </div>
              <h3 className="font-display mt-2 text-base font-semibold text-[#F0F4F8]">
                Automatic fleet reclamation
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#8B96A5]">
                Transitioning an incident to Resolved automatically returns
                assigned units to the reserve pool and updates exportable CSV
                and JSON Situation Reports.
              </p>
            </div>
          </div>
        </section>

        {/* Core Functionalities */}
        <section id="capabilities" className="border-b border-[#1C222B] py-16">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#F0F4F8] sm:text-3xl">
              Core platform functionalities
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#8B96A5]">
              Four integrated modules share one synchronized operational state
              persisted locally in your browser.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="smooth-transition rounded-xl border border-[#1C222B] bg-[#10141A] p-6 hover:border-[#2A3340]">
              <div className="flex items-center gap-2.5">
                <MapIcon className="h-4 w-4 text-[#FF453A]" />
                <h3 className="font-display text-base font-semibold text-[#F0F4F8]">
                  Keyless Leaflet Tactical Map
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#8B96A5]">
                Powered by Leaflet with dark CARTO / OpenStreetMap tiles—no
                Mapbox or Google Maps API key required. Displays severity-coded
                markers, containment perimeter rings, shelter locations, and
                mobile unit patrol tracking.
              </p>
            </div>

            <div className="smooth-transition rounded-xl border border-[#1C222B] bg-[#10141A] p-6 hover:border-[#2A3340]">
              <div className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-[#0A84FF]" />
                <h3 className="font-display text-base font-semibold text-[#F0F4F8]">
                  ICS Tactical Copilot
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#8B96A5]">
                Evaluates active incidents, fleet reserve bottlenecks, and live
                weather advisories to compute evacuation radii, ETAs, and
                actionable step-by-step protocols with one-click unit dispatch.
              </p>
            </div>

            <div className="smooth-transition rounded-xl border border-[#1C222B] bg-[#10141A] p-6 hover:border-[#2A3340]">
              <div className="flex items-center gap-2.5">
                <Truck className="h-4 w-4 text-[#FF9F0A]" />
                <h3 className="font-display text-base font-semibold text-[#F0F4F8]">
                  Fleet, Supply & Shelter Matrix
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#8B96A5]">
                Monitor readiness across 8 vehicle and supply categories plus 4
                emergency shelters with backup power and medical post status,
                with live occupancy and reserve controls.
              </p>
            </div>

            <div className="smooth-transition rounded-xl border border-[#1C222B] bg-[#10141A] p-6 hover:border-[#2A3340]">
              <div className="flex items-center gap-2.5">
                <Download className="h-4 w-4 text-[#30D158]" />
                <h3 className="font-display text-base font-semibold text-[#F0F4F8]">
                  Live Weather & SitRep Exports
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#8B96A5]">
                Streams live temperature, wind, and precipitation from Open-Meteo
                without API keys, and exports structured CSV and JSON Situation
                Reports from the incident ledger.
              </p>
            </div>
          </div>
        </section>

        {/* Live Demo Launchpad */}
        <section id="live-demo" className="py-16 lg:py-20">
          <div className="overflow-hidden rounded-2xl border border-[#2A3340] bg-[#10141A]">
            <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#30D158]">
                  <ShieldCheck className="h-4 w-4" />
                  Interactive Sandbox Ready — Zero Sign-In or API Keys
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F0F4F8] sm:text-3xl">
                  Experience the live DisasterOS Command Center
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-[#8B96A5]">
                  Jump straight into the operational console pre-loaded with
                  active flood, fire, and landslide scenarios. Report new
                  incidents, dispatch units on the Leaflet map, test the ICS
                  Copilot, and export SitReps.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/demo"
                    className="smooth-transition rounded-md bg-[#FF453A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#ff5a50]"
                  >
                    Enter Live Command Center
                  </Link>
                  <Link
                    href="/demo?tab=copilot"
                    className="smooth-transition rounded-md border border-[#1C222B] bg-[#090B0E] px-4 py-2.5 text-sm font-medium text-[#F0F4F8] hover:border-[#2A3340]"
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
                      className="smooth-transition rounded-lg border border-[#1C222B] bg-[#090B0E] p-4 hover:border-[#2A3340] hover:bg-[#161B23]"
                    >
                      <Icon className="h-4 w-4 text-[#0A84FF]" />
                      <div className="mt-2.5 text-xs font-semibold text-[#F0F4F8]">
                        {item.title}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#8B96A5]">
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

      <footer className="border-t border-[#1C222B] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-[#8B96A5] sm:px-8">
          <span>DisasterOS — Emergency Intelligence & Dispatch Platform</span>
          <span className="font-mono-tabular">
            Leaflet + OpenStreetMap / CARTO · Open-Meteo Telemetry
          </span>
        </div>
      </footer>
    </div>
  );
}

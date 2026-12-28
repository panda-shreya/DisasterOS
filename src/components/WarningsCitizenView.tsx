"use client";

import React, { useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Download,
  Globe2,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { CitizenReport, PublicWarningAlert } from "@/types/disaster";

interface WarningsCitizenViewProps {
  warnings: PublicWarningAlert[];
  citizenReports: CitizenReport[];
  onSendWarning: (warning: PublicWarningAlert, capXml: string) => void;
  onVerifyCitizenReport: (id: string) => void;
  onDismissCitizenReport: (id: string) => void;
  onSubmitCitizenReport: (payload: {
    category: CitizenReport["category"];
    location: string;
    description: string;
    reporterName: string;
  }) => void;
}

export default function WarningsCitizenView({
  warnings,
  citizenReports,
  onSendWarning,
  onVerifyCitizenReport,
  onDismissCitizenReport,
  onSubmitCitizenReport,
}: WarningsCitizenViewProps) {
  const [headline, setHeadline] = useState("Flash Flood Evacuation Advisory");
  const [sector, setSector] = useState("Sector 4B");
  const [radiusKm, setRadiusKm] = useState(2.5);
  const [language, setLanguage] =
    useState<PublicWarningAlert["language"]>("English");
  const [severity, setSeverity] =
    useState<PublicWarningAlert["severity"]>("Extreme");
  const [lastCapXml, setLastCapXml] = useState<string>("");
  const [sending, setSending] = useState(false);

  const [citCategory, setCitCategory] =
    useState<CitizenReport["category"]>("Flooded Road");
  const [citLoc, setCitLoc] = useState("");
  const [citDesc, setCitDesc] = useState("");
  const [citName, setCitName] = useState("");

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/warnings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline,
          sector,
          radiusKm,
          severity,
          language,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastCapXml(data.capXml);
        onSendWarning(
          {
            id: `warn-${Date.now()}`,
            capId: data.capId,
            headline,
            sector,
            radiusKm,
            severity,
            language,
            translatedMessage: data.translatedMessage,
            channels: ["SMS", "Push", "Email", "Cell Broadcast"],
            sentAt: data.sentAt,
            deliveredCount: Math.round(radiusKm * 5200),
            acknowledgedCount: Math.round(radiusKm * 3900),
          },
          data.capXml
        );
      }
    } finally {
      setSending(false);
    }
  };

  const downloadCapXml = () => {
    if (!lastCapXml) return;
    const blob = new Blob([lastCapXml], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `disasteros-cap-alert.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-enter grid gap-6 lg:grid-cols-12">
      {/* Geo-Targeted CAP Public Warning System */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0D131F] p-5 lg:col-span-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
              <BellRing className="h-4 w-4 text-[#F43F5E]" />
              Geo-Targeted CAP Public Warning System
            </h2>
            <p className="text-xs text-[#94A3B8]">
              OASIS Common Alerting Protocol (CAP v1.2) multilingual broadcast
            </p>
          </div>
          {lastCapXml && (
            <button
              type="button"
              onClick={downloadCapXml}
              className="flex items-center gap-1 rounded-full border border-white/12 bg-[#060911] px-3 py-1 text-[11px] font-medium text-[#38BDF8]"
            >
              <Download className="h-3 w-3" />
              CAP XML
            </button>
          )}
        </div>

        <form onSubmit={handleBroadcast} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-[#94A3B8]">
              Alert Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060911] px-3 py-2 text-xs text-[#F8FAFC]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs text-[#94A3B8]">Sector</label>
              <input
                type="text"
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060911] px-3 py-2 text-xs text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#94A3B8]">
                Radius (km)
              </label>
              <input
                type="number"
                step="0.5"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="font-mono-tabular w-full rounded-xl border border-white/10 bg-[#060911] px-3 py-2 text-xs text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#94A3B8]">
                Language
              </label>
              <select
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as PublicWarningAlert["language"])
                }
                className="w-full rounded-xl border border-white/10 bg-[#060911] px-2.5 py-2 text-xs text-[#F8FAFC]"
              >
                {["English", "Hindi", "Kannada", "Tamil", "Telugu"].map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <select
              value={severity}
              onChange={(e) =>
                setSeverity(e.target.value as PublicWarningAlert["severity"])
              }
              className="rounded-full border border-white/10 bg-[#060911] px-3 py-1.5 text-xs text-[#F8FAFC]"
            >
              <option value="Extreme">CAP Severity: Extreme</option>
              <option value="Severe">CAP Severity: Severe</option>
              <option value="Moderate">CAP Severity: Moderate</option>
            </select>

            <button
              type="submit"
              disabled={sending}
              className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F43F5E] to-[#E11D48] px-4 py-2 text-xs font-semibold text-white"
            >
              <Globe2 className="h-3.5 w-3.5" />
              {sending ? "Broadcasting..." : "Broadcast CAP Alert"}
            </button>
          </div>
        </form>

        <div className="space-y-2.5 pt-2">
          {warnings.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border border-white/10 bg-[#060911] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular text-[11px] font-semibold text-[#38BDF8]">
                  {w.capId} · {w.language}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#10B981]">
                  {w.acknowledgedCount.toLocaleString()} /{" "}
                  {w.deliveredCount.toLocaleString()} ack
                </span>
              </div>
              <div className="mt-1 font-medium text-[#F8FAFC]">
                {w.translatedMessage}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Citizen Crowdsourced Intelligence */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#0D131F] p-5 lg:col-span-6">
        <div className="border-b border-white/10 pb-3.5">
          <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <UserCheck className="h-4 w-4 text-[#38BDF8]" />
            Citizen Reporting & Verification Queue
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Crowdsourced hazard reports validated by geo-check & duplicate score
            before promotion
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!citLoc.trim()) return;
            onSubmitCitizenReport({
              category: citCategory,
              location: citLoc.trim(),
              description: citDesc.trim() || `${citCategory} reported by citizen`,
              reporterName: citName.trim() || "Citizen Volunteer",
            });
            setCitLoc("");
            setCitDesc("");
            setCitName("");
          }}
          className="grid grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-[#060911] p-3.5"
        >
          <select
            value={citCategory}
            onChange={(e) =>
              setCitCategory(e.target.value as CitizenReport["category"])
            }
            className="rounded-xl border border-white/10 bg-[#0D131F] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
          >
            <option>Flooded Road</option>
            <option>Trapped Person</option>
            <option>Fallen Tree / Infra</option>
            <option>Rescue / Medical</option>
          </select>
          <input
            type="text"
            placeholder="Location / Street"
            value={citLoc}
            onChange={(e) => setCitLoc(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0D131F] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
          />
          <input
            type="text"
            placeholder="Details..."
            value={citDesc}
            onChange={(e) => setCitDesc(e.target.value)}
            className="col-span-2 rounded-xl border border-white/10 bg-[#0D131F] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
          />
          <input
            type="text"
            placeholder="Your Name"
            value={citName}
            onChange={(e) => setCitName(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0D131F] px-2.5 py-1.5 text-xs text-[#F8FAFC]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Submit Citizen Report
          </button>
        </form>

        <div className="max-h-[320px] space-y-2.5 overflow-y-auto">
          {citizenReports.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-white/10 bg-[#060911] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#F8FAFC]">
                  {r.category} — {r.location}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    r.status === "Verified"
                      ? "bg-[#10B981]/15 text-[#10B981]"
                      : r.status === "Dismissed"
                        ? "bg-white/10 text-[#94A3B8]"
                        : "bg-[#F59E0B]/15 text-[#F59E0B]"
                  }`}
                >
                  {r.status}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#94A3B8]">{r.description}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono-tabular text-[#64748B]">
                  Geo: {r.geoValid ? "Valid" : "Check"} · Dup Score:{" "}
                  {r.duplicateScore}%
                </span>
                {r.status === "Pending Verification" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onVerifyCitizenReport(r.id)}
                      className="flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2.5 py-1 font-semibold text-[#10B981]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Verify & Promote
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissCitizenReport(r.id)}
                      className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-[#94A3B8]"
                    >
                      <XCircle className="h-3 w-3" />
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

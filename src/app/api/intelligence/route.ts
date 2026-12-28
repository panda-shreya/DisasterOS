import { NextRequest, NextResponse } from "next/server";
import { Incident, IncidentType } from "@/types/disaster";
import { haversineKm } from "@/lib/routing-engine";
import { triageIncidentInput } from "@/lib/tactical-engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body.text || "");
    const voiceTranscript = String(body.voiceTranscript || "");
    const imageName = String(body.imageName || "");
    const lat = Number(body.lat ?? 12.9716);
    const lng = Number(body.lng ?? 77.5946);
    const existingIncidents: Incident[] = Array.isArray(body.existingIncidents)
      ? body.existingIncidents
      : [];

    const combined = `${text} ${voiceTranscript} ${imageName}`.toLowerCase();

    let detectedType: IncidentType = "Flood";
    if (combined.includes("fire") || combined.includes("smoke") || combined.includes("burn")) {
      detectedType = "Fire";
    } else if (combined.includes("collapse") || combined.includes("debris")) {
      detectedType = "Building Collapse";
    } else if (combined.includes("chemical") || combined.includes("gas") || combined.includes("hazmat")) {
      detectedType = "Hazmat Spill";
    } else if (combined.includes("landslide") || combined.includes("mud")) {
      detectedType = "Landslide";
    } else if (combined.includes("quake") || combined.includes("tremor")) {
      detectedType = "Earthquake";
    } else if (combined.includes("cyclone") || combined.includes("gale")) {
      detectedType = "Cyclone";
    } else if (combined.includes("injur") || combined.includes("medical") || combined.includes("ambulance")) {
      detectedType = "Medical Mass Casualty";
    }

    const numMatch = combined.match(/(\d+)\s*(people|persons|trapped|injured|families|commuters)/);
    const extractedPeople = numMatch ? Number(numMatch[1]) : combined.includes("trapped") ? 25 : 15;

    const knownLocations = [
      "Bellandur",
      "Peenya",
      "Koramangala",
      "Indiranagar",
      "Hebbal",
      "Yeshwanthpur",
      "Whitefield",
      "Nandi",
    ];
    const matchedLoc = knownLocations.find((l) => combined.includes(l.toLowerCase()));
    const extractedLocation = matchedLoc
      ? `${matchedLoc} Sector Zone`
      : "Field Reported Coordinates";

    // Duplicate detection via geospatial proximity + type/token overlap
    let duplicateOf: { code: string; similarityPct: number } | null = null;
    for (const inc of existingIncidents) {
      if (inc.status === "Resolved") continue;
      const distKm = haversineKm(lat, lng, inc.lat, inc.lng);
      const sameType = inc.type === detectedType;
      const locMatch = combined.includes(inc.location.toLowerCase().split(" ")[0]);
      const score = Math.min(
        98,
        Math.round((sameType ? 42 : 10) + (distKm < 2.5 ? 38 : 8) + (locMatch ? 18 : 0))
      );
      if (score >= 70) {
        duplicateOf = { code: inc.code, similarityPct: score };
        break;
      }
    }

    const triage = triageIncidentInput({
      type: detectedType,
      location: extractedLocation,
      peopleAffected: extractedPeople,
      description: `${text} ${voiceTranscript}`,
    });

    return NextResponse.json({
      extractedType: detectedType,
      extractedLocation,
      extractedPeople,
      severity: triage.severity,
      priorityScore: triage.priorityScore,
      aiConfidence: triage.aiConfidence,
      modalitiesUsed: [
        text ? "Text NLP" : null,
        voiceTranscript ? "Voice Speech-to-Text" : null,
        imageName ? "Vision Attachment" : null,
      ].filter(Boolean),
      duplicateOf,
    });
  } catch {
    return NextResponse.json(
      { error: "Multimodal intelligence extraction failed" },
      { status: 400 }
    );
  }
}

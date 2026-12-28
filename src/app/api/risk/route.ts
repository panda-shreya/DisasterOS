import { NextRequest, NextResponse } from "next/server";
import { computePredictiveRiskZones } from "@/lib/risk-engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const weather = body.weather || null;
    const incidents = Array.isArray(body.incidents) ? body.incidents : [];
    const zones = computePredictiveRiskZones(weather, incidents);
    return NextResponse.json({ zones, generatedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json(
      { error: "Failed to compute predictive risk zones" },
      { status: 400 }
    );
  }
}

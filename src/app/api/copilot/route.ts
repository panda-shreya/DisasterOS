import { NextRequest, NextResponse } from "next/server";
import { generateCopilotBrief } from "@/lib/tactical-engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = String(body.query || "Provide tactical situation brief");
    const incidents = Array.isArray(body.incidents) ? body.incidents : [];
    const resources = Array.isArray(body.resources) ? body.resources : [];
    const weather = body.weather || null;

    const analysis = generateCopilotBrief({
      query,
      incidents,
      resources,
      weather,
    });

    return NextResponse.json(analysis);
  } catch {
    return NextResponse.json(
      { error: "Unable to process tactical copilot request" },
      { status: 400 }
    );
  }
}

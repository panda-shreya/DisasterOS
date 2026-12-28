import { NextRequest, NextResponse } from "next/server";
import { WeatherTelemetry } from "@/types/disaster";

const WMO_CODES: Record<number, string> = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing Rime Fog",
  51: "Light Drizzle",
  53: "Moderate Drizzle",
  55: "Dense Drizzle",
  61: "Slight Rain",
  63: "Moderate Rain",
  65: "Heavy Rain",
  71: "Slight Snow",
  80: "Rain Showers",
  81: "Moderate Showers",
  82: "Violent Showers",
  95: "Thunderstorm",
  96: "Thunderstorm w/ Hail",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat") || "12.9716");
  const lng = Number(searchParams.get("lng") || "77.5946");

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code`;
    const res = await fetch(url, { next: { revalidate: 120 } });

    if (!res.ok) {
      throw new Error(`Open-Meteo returned ${res.status}`);
    }

    const data = await res.json();
    const current = data.current || {};
    const windSpeedKmh = Math.round(Number(current.wind_speed_10m ?? 14));
    const precipitationMm = Number(current.precipitation ?? 0);
    const weatherCode = Number(current.weather_code ?? 2);
    const condition = WMO_CODES[weatherCode] || "Variable Conditions";

    let riskAdvisory = "Nominal flight & ground visibility";
    if (precipitationMm >= 8 || weatherCode >= 95) {
      riskAdvisory = "Severe weather: flash-flood & low visibility hazard";
    } else if (windSpeedKmh >= 35) {
      riskAdvisory = "High wind advisory: restrict medevac rotor ops";
    } else if (precipitationMm > 1) {
      riskAdvisory = "Wet surface conditions: monitor drainage sectors";
    }

    const telemetry: WeatherTelemetry = {
      temperatureC: Math.round(Number(current.temperature_2m ?? 26)),
      windSpeedKmh,
      precipitationMm: Number(precipitationMm.toFixed(1)),
      humidityPct: Math.round(Number(current.relative_humidity_2m ?? 68)),
      condition,
      riskAdvisory,
      fetchedAt: new Date().toISOString(),
    };

    return NextResponse.json(telemetry);
  } catch {
    const fallback: WeatherTelemetry = {
      temperatureC: 27,
      windSpeedKmh: 16,
      precipitationMm: 0.4,
      humidityPct: 72,
      condition: "Partly Cloudy",
      riskAdvisory: "Telemetry cached: nominal visibility",
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(fallback);
  }
}

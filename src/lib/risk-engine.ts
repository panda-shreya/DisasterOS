import { Incident, RiskZoneForecast, WeatherTelemetry } from "@/types/disaster";

const MONITORED_ZONES = [
  {
    id: "rz-bellandur",
    sector: "Sector 4B",
    name: "Bellandur Lakefront & ORR Basin",
    lat: 12.9352,
    lng: 77.6762,
    radiusMeters: 1500,
    elevationM: 878,
    drainageIndex: 0.34,
    historicalCount: 14,
  },
  {
    id: "rz-koramangala",
    sector: "Sector 4A",
    name: "Koramangala Ejipura Valley",
    lat: 12.9395,
    lng: 77.6265,
    radiusMeters: 1200,
    elevationM: 884,
    drainageIndex: 0.42,
    historicalCount: 11,
  },
  {
    id: "rz-peenya",
    sector: "Sector 1A",
    name: "Peenya Industrial Corridor",
    lat: 13.0285,
    lng: 77.5197,
    radiusMeters: 1300,
    elevationM: 912,
    drainageIndex: 0.56,
    historicalCount: 7,
  },
  {
    id: "rz-hebbal",
    sector: "Sector 6N",
    name: "Hebbal Flyover & Nagavara Basin",
    lat: 13.0358,
    lng: 77.597,
    radiusMeters: 1250,
    elevationM: 892,
    drainageIndex: 0.46,
    historicalCount: 9,
  },
  {
    id: "rz-nandi",
    sector: "Sector 7N",
    name: "Nandi Foothills Slope",
    lat: 13.124,
    lng: 77.612,
    radiusMeters: 1400,
    elevationM: 965,
    drainageIndex: 0.61,
    historicalCount: 5,
  },
];

export function computePredictiveRiskZones(
  weather: WeatherTelemetry | null,
  incidents: Incident[]
): RiskZoneForecast[] {
  const rainMm = weather?.precipitationMm ?? 1.2;
  const humidity = weather?.humidityPct ?? 70;
  const wind = weather?.windSpeedKmh ?? 16;

  return MONITORED_ZONES.map((z) => {
    const activeNearby = incidents.filter(
      (i) =>
        i.status !== "Resolved" &&
        Math.hypot(i.lat - z.lat, i.lng - z.lng) < 0.04
    ).length;

    // Normalized feature weights (0-100)
    const rainFactor = Math.min(35, rainMm * 4.5 + (humidity > 80 ? 8 : 2));
    const elevationFactor = Math.max(5, Math.min(25, (925 - z.elevationM) * 0.55));
    const drainageFactor = (1 - z.drainageIndex) * 28;
    const historyFactor = Math.min(20, z.historicalCount * 1.1 + activeNearby * 5);

    const baseScore = Math.round(
      Math.min(98, Math.max(18, rainFactor + elevationFactor + drainageFactor + historyFactor))
    );

    const h1 = Math.min(99, Math.round(baseScore + (rainMm > 3 ? 4 : 1)));
    const h3 = Math.min(99, Math.round(baseScore + (rainMm > 2 ? 9 : 3)));
    const h6 = Math.min(99, Math.round(baseScore + (humidity > 75 ? 12 : 5)));
    const h12 = Math.min(
      99,
      Math.round(baseScore + (wind > 25 || rainMm > 4 ? 14 : 2))
    );

    const factors = [
      { label: "Low Drainage Capacity", val: drainageFactor },
      { label: "Active Rainfall Accumulation", val: rainFactor },
      { label: "Low Terrain Elevation", val: elevationFactor },
      { label: "Historical Incident Density", val: historyFactor },
    ].sort((a, b) => b.val - a.val);

    return {
      ...z,
      baseScore,
      horizons: {
        "1h": h1,
        "3h": h3,
        "6h": h6,
        "12h": h12,
      },
      dominantFactor: factors[0].label,
    };
  }).sort((a, b) => b.baseScore - a.baseScore);
}

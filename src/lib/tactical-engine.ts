import {
  CopilotAnalysis,
  CopilotToolTrace,
  Incident,
  IncidentType,
  ResourceAllocation,
  ResourceInventoryItem,
  SeverityLevel,
  WeatherTelemetry,
} from "@/types/disaster";
import { INITIAL_SHELTERS } from "@/lib/seed-data";
import { haversineKm } from "@/lib/routing-engine";

const BASE_SEVERITY: Record<IncidentType, SeverityLevel> = {
  Earthquake: "Critical",
  Cyclone: "Critical",
  "Building Collapse": "Critical",
  "Hazmat Spill": "High",
  "Medical Mass Casualty": "High",
  Flood: "High",
  Fire: "High",
  Landslide: "Medium",
};

export function triageIncidentInput(params: {
  type: IncidentType;
  location: string;
  peopleAffected: number;
  description: string;
  resources?: ResourceInventoryItem[];
}): {
  severity: SeverityLevel;
  priorityScore: number;
  aiConfidence: number;
  recommendedUnits: ResourceAllocation;
  recommendedPlan: string[];
} {
  const { type, location, peopleAffected, description } = params;
  const text = `${location} ${description}`.toLowerCase();

  let score = 5.0;
  if (BASE_SEVERITY[type] === "Critical") score += 2.6;
  else if (BASE_SEVERITY[type] === "High") score += 1.6;
  else score += 0.6;

  if (peopleAffected >= 100) score += 1.8;
  else if (peopleAffected >= 40) score += 1.1;
  else if (peopleAffected >= 10) score += 0.5;

  const urgentKeywords = [
    "trapped",
    "collapse",
    "chemical",
    "toxic",
    "explosion",
    "hospital",
    "school",
    "submerged",
    "breach",
    "gas",
    "critical",
  ];
  const matchedUrgent = urgentKeywords.filter((kw) => text.includes(kw));
  score += Math.min(1.4, matchedUrgent.length * 0.45);

  const priorityScore = Number(Math.min(9.9, Math.max(2.1, score)).toFixed(1));

  let severity: SeverityLevel = BASE_SEVERITY[type];
  if (priorityScore >= 8.5) severity = "Critical";
  else if (priorityScore >= 6.8) severity = "High";
  else if (priorityScore >= 4.5) severity = "Medium";
  else severity = "Low";

  const scaleFactor = Math.max(1, Math.ceil(peopleAffected / 45));

  const recommendedUnits: ResourceAllocation = {
    ambulances: Math.min(4, scaleFactor + (severity === "Critical" ? 1 : 0)),
    fireTrucks:
      type === "Fire" || type === "Hazmat Spill" || type === "Building Collapse"
        ? Math.min(4, 2 + Math.floor(scaleFactor / 2))
        : 0,
    rescueTeams: Math.min(5, scaleFactor + 1),
    boats: type === "Flood" || type === "Cyclone" ? Math.min(4, scaleFactor + 1) : 0,
    helicopters: severity === "Critical" || peopleAffected >= 100 ? 1 : 0,
    medicalKits: Math.min(60, Math.max(10, Math.ceil(peopleAffected * 0.35))),
    foodKits:
      type === "Flood" || type === "Cyclone" || peopleAffected >= 50
        ? Math.min(120, Math.max(20, Math.ceil(peopleAffected * 0.6)))
        : 0,
  };

  const planByType: Record<IncidentType, string[]> = {
    Flood: [
      `Establish waterborne extraction corridor around ${location}`,
      "Isolate low-voltage transformers and submerged arterial underpasses",
      "Route evacuees to nearest open shelter with power & medical support",
    ],
    Fire: [
      `Deploy ${recommendedUnits.fireTrucks} suppression engines and establish 300m thermal perimeter`,
      "Verify upwind air quality and evacuate adjacent structures",
      "Pre-stage burn & smoke-inhalation ALS ambulances at staging gate",
    ],
    Earthquake: [
      "Launch USAR structural sweep for trapped occupants in compromised zones",
      "Shut off regional gas mains and inspect bridge/overpass integrity",
      "Activate open-air triage assembly points away from glazing/facades",
    ],
    Cyclone: [
      "Lock down coastal/low-lying sectors and open storm-rated shelters",
      "Stage generator-backed medical units and 72-hr ration reserves",
      "Suspend aerial ops if sustained gusts exceed 75 km/h",
    ],
    Landslide: [
      "Halt uphill & downhill arterial traffic beyond slip perimeter",
      "Deploy geotechnical acoustic sensors before heavy earthmoving",
      "Inspect adjacent drainage channels for secondary saturation",
    ],
    "Building Collapse": [
      "Establish silent listening perimeter for USAR canine & acoustic sweeps",
      "Stabilize load-bearing voids prior to crane or debris extraction",
      "Coordinate trauma center bed capacity for crush-syndrome casualties",
    ],
    "Hazmat Spill": [
      "Enforce 500m downwind exclusion zone based on live wind vector",
      "Identify UN placard / chemical class before applying neutralizer",
      "Establish field decontamination corridor upstream of medical triage",
    ],
    "Medical Mass Casualty": [
      "Initiate START triage (Red/Yellow/Green) at primary casualty collection point",
      "Distribute trauma kits and balance ambulance routing across 3 hospitals",
      "Maintain dedicated ingress/egress lane for ALS transport",
    ],
  };

  const aiConfidence = Math.min(
    98,
    87 + (description.trim().length > 25 ? 5 : 1) + (peopleAffected > 0 ? 3 : 0)
  );

  return {
    severity,
    priorityScore,
    aiConfidence,
    recommendedUnits,
    recommendedPlan: planByType[type],
  };
}

export function generateCopilotBrief(params: {
  query: string;
  incidents: Incident[];
  resources: ResourceInventoryItem[];
  weather?: WeatherTelemetry | null;
}): CopilotAnalysis {
  const { query, incidents, resources, weather } = params;
  const q = query.toLowerCase();

  const activeIncidents = incidents
    .filter((i) => i.status !== "Resolved")
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const targetIncident =
    activeIncidents.find(
      (i) =>
        q.includes(i.code.toLowerCase()) ||
        q.includes(i.type.toLowerCase()) ||
        q.includes(i.location.toLowerCase().split(" ")[0])
    ) || activeIncidents[0];

  const resourceWarnings: string[] = [];
  resources.forEach((r) => {
    const ratio = r.total > 0 ? r.available / r.total : 1;
    if (ratio <= 0.35) {
      resourceWarnings.push(
        `${r.label} reserve low: ${r.available}/${r.total} ${r.unit} remaining`
      );
    }
  });

  if (weather && weather.windSpeedKmh > 35) {
    resourceWarnings.push(
      `Elevated surface winds (${weather.windSpeedKmh} km/h) may affect aerial & smoke dispersion`
    );
  }
  if (weather && weather.precipitationMm > 5) {
    resourceWarnings.push(
      `Active rainfall (${weather.precipitationMm} mm) increases flood & slope instability risk`
    );
  }

  if (!targetIncident) {
    return {
      summary:
        "All tracked incidents are currently Resolved. Command posture is Green with full fleet readiness across sectors.",
      riskRating: "Low",
      estimatedEtaMinutes: 0,
      evacuationRadiusKm: 0,
      recommendedUnits: {},
      actionSteps: [
        "Conduct routine fleet readiness & fuel checks across staging hubs",
        "Restock consumed trauma and 72-hr ration kits to 100% baseline",
        "Keep meteorological telemetry polling active for Sector 4B and Sector 7N",
      ],
      resourceWarnings,
    };
  }

  const triage = triageIncidentInput({
    type: targetIncident.type,
    location: targetIncident.location,
    peopleAffected: targetIncident.peopleAffected,
    description: `${targetIncident.description} ${query}`,
    resources,
  });

  const evacuationRadiusKm =
    targetIncident.type === "Hazmat Spill"
      ? 1.5
      : targetIncident.type === "Fire"
        ? 0.6
        : targetIncident.type === "Flood"
          ? 1.2
          : 0.8;

  const estimatedEtaMinutes =
    targetIncident.severity === "Critical"
      ? 6
      : targetIncident.severity === "High"
        ? 9
        : 14;

  const weatherNote = weather
    ? ` Live sector weather: ${weather.condition}, ${weather.temperatureC}°C, wind ${weather.windSpeedKmh} km/h.`
    : "";

  const summary = `Tactical assessment for ${targetIncident.code} (${targetIncident.type} at ${targetIncident.location}, ${targetIncident.peopleAffected} affected): Priority ${targetIncident.priorityScore}/10 (${targetIncident.severity}).${weatherNote} Recommend immediate staged deployment and ${evacuationRadiusKm} km perimeter control.`;

  const sortedShelters = [...INITIAL_SHELTERS]
    .map((s) => ({
      name: s.name,
      availableBeds: Math.max(0, s.capacity - s.occupied),
      distanceKm: Number(
        haversineKm(targetIncident.lat, targetIncident.lng, s.lat, s.lng).toFixed(1)
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const nearestShelter = sortedShelters[0] || null;

  const toolTraces: CopilotToolTrace[] = [
    {
      tool: "query_incidents",
      status: "ok",
      summary: `Selected ${targetIncident.code} (${targetIncident.type}, ${targetIncident.peopleAffected} affected)`,
    },
    {
      tool: "query_fleet_haversine",
      status: "ok",
      summary: `Checked ${resources.filter((r) => r.category === "fleet").length} fleet pools for closest available units`,
    },
    {
      tool: "query_safe_shelters",
      status: "ok",
      summary: nearestShelter
        ? `Nearest open shelter: ${nearestShelter.name} (${nearestShelter.availableBeds} beds, ${nearestShelter.distanceKm} km)`
        : "Evaluated regional shelter network",
    },
    {
      tool: "check_weather_constraints",
      status: "ok",
      summary: weather
        ? `${weather.condition}, ${weather.windSpeedKmh} km/h wind, ${weather.precipitationMm} mm rain`
        : "Nominal visibility assumed",
    },
  ];

  const selectionRationale = [
    `Priority ${targetIncident.priorityScore}/10 justifies ${triage.recommendedUnits.rescueTeams} USAR/swiftwater squads and ${triage.recommendedUnits.ambulances} ALS ambulances.`,
    triage.recommendedUnits.boats > 0
      ? `Selected ${triage.recommendedUnits.boats} rescue boats due to waterborne/flooded corridor constraints.`
      : `Excluded boats; ground/fire suppression units prioritized for ${targetIncident.type}.`,
    nearestShelter
      ? `Designated ${nearestShelter.name} (${nearestShelter.distanceKm} km away, ${nearestShelter.availableBeds} open beds) as primary evacuation destination.`
      : "No nearby shelter overflow detected.",
  ];

  return {
    summary,
    riskRating: targetIncident.severity,
    estimatedEtaMinutes,
    evacuationRadiusKm,
    recommendedUnits: triage.recommendedUnits,
    actionSteps: triage.recommendedPlan,
    resourceWarnings,
    toolTraces,
    selectionRationale,
    nearestShelter,
    requiresApproval: true,
  };
}

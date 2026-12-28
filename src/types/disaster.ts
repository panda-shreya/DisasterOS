export type IncidentType =
  | "Flood"
  | "Fire"
  | "Earthquake"
  | "Cyclone"
  | "Landslide"
  | "Building Collapse"
  | "Hazmat Spill"
  | "Medical Mass Casualty";

export type SeverityLevel = "Critical" | "High" | "Medium" | "Low";

export type IncidentStatus = "Active" | "Contained" | "Resolved";

export type ResourceKey =
  | "ambulances"
  | "fireTrucks"
  | "rescueTeams"
  | "boats"
  | "helicopters"
  | "medicalKits"
  | "foodKits"
  | "shelters";

export interface ResourceAllocation {
  ambulances: number;
  fireTrucks: number;
  rescueTeams: number;
  boats: number;
  helicopters: number;
  medicalKits: number;
  foodKits: number;
}

export interface Incident {
  id: string;
  code: string;
  type: IncidentType;
  location: string;
  sector: string;
  lat: number;
  lng: number;
  peopleAffected: number;
  severity: SeverityLevel;
  status: IncidentStatus;
  description: string;
  reportedAt: string;
  updatedAt: string;
  aiConfidence: number;
  priorityScore: number;
  assignedUnits: ResourceAllocation;
  recommendedPlan: string[];
}

export interface ResourceInventoryItem {
  key: ResourceKey;
  label: string;
  unit: string;
  total: number;
  available: number;
  deployed: number;
  category: "fleet" | "supplies" | "infrastructure";
  readinessPct: number;
}

export interface DispatchEvent {
  id: string;
  timestamp: string;
  incidentId?: string;
  incidentCode?: string;
  level: "critical" | "warning" | "info" | "success";
  message: string;
  actor: string;
}

export interface ShelterSite {
  id: string;
  name: string;
  sector: string;
  lat: number;
  lng: number;
  capacity: number;
  occupied: number;
  status: "Open" | "Near Capacity" | "Full";
  hasMedical: boolean;
  hasPower: boolean;
}

export interface WeatherTelemetry {
  temperatureC: number;
  windSpeedKmh: number;
  precipitationMm: number;
  humidityPct: number;
  condition: string;
  riskAdvisory: string;
  fetchedAt: string;
}

export interface CopilotAnalysis {
  summary: string;
  riskRating: SeverityLevel;
  estimatedEtaMinutes: number;
  evacuationRadiusKm: number;
  recommendedUnits: Partial<ResourceAllocation>;
  actionSteps: string[];
  resourceWarnings: string[];
}

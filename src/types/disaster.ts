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

export type AgencyRole =
  | "State SDRF"
  | "Fire Dept"
  | "EMS / Ambulance"
  | "Police"
  | "NGO / Volunteers";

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

export interface IncidentComment {
  id: string;
  author: string;
  agency: AgencyRole;
  text: string;
  timestamp: string;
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
  acknowledgedAt?: string;
  resolvedAt?: string;
  aiConfidence: number;
  priorityScore: number;
  assignedUnits: ResourceAllocation;
  assignedAgency?: AgencyRole;
  recommendedPlan: string[];
  comments?: IncidentComment[];
  source?: "Operator" | "Citizen" | "Multimodal AI";
  imageName?: string;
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
  lat?: number;
  lng?: number;
}

export interface SupplyChainItem {
  id: string;
  name: string;
  category: "Food" | "Medicine" | "Water" | "Fuel" | "Rescue Gear";
  unit: string;
  stock: number;
  burnRatePerHour: number;
  minThreshold: number;
  status: "Optimal" | "Low" | "Critical";
}

export interface MutualAidRequest {
  id: string;
  agency: string;
  item: string;
  quantity: number;
  status: "Requested" | "In Transit" | "Delivered";
  etaMinutes: number;
  createdAt: string;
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

export interface RiskZoneForecast {
  id: string;
  sector: string;
  name: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  elevationM: number;
  drainageIndex: number;
  historicalCount: number;
  baseScore: number;
  horizons: {
    "1h": number;
    "3h": number;
    "6h": number;
    "12h": number;
  };
  dominantFactor: string;
}

export interface OptimizedRoute {
  incidentId: string;
  incidentCode: string;
  unitType: string;
  originName: string;
  distanceKm: number;
  etaMinutes: number;
  detourApplied: boolean;
  waypoints: [number, number][];
}

export interface CopilotToolTrace {
  tool: string;
  status: "ok";
  summary: string;
}

export interface CopilotAnalysis {
  summary: string;
  riskRating: SeverityLevel;
  estimatedEtaMinutes: number;
  evacuationRadiusKm: number;
  recommendedUnits: Partial<ResourceAllocation>;
  actionSteps: string[];
  resourceWarnings: string[];
  toolTraces?: CopilotToolTrace[];
  selectionRationale?: string[];
  nearestShelter?: { name: string; availableBeds: number; distanceKm: number } | null;
  requiresApproval?: boolean;
}

export interface PublicWarningAlert {
  id: string;
  capId: string;
  headline: string;
  sector: string;
  radiusKm: number;
  severity: "Extreme" | "Severe" | "Moderate";
  language: "English" | "Hindi" | "Kannada" | "Tamil" | "Telugu";
  translatedMessage: string;
  channels: ("SMS" | "Push" | "Email" | "Cell Broadcast")[];
  sentAt: string;
  deliveredCount: number;
  acknowledgedCount: number;
}

export interface CitizenReport {
  id: string;
  category:
    | "Flooded Road"
    | "Trapped Person"
    | "Fallen Tree / Infra"
    | "Rescue / Medical";
  location: string;
  lat: number;
  lng: number;
  description: string;
  reporterName: string;
  submittedAt: string;
  imageName?: string;
  duplicateScore: number;
  geoValid: boolean;
  status: "Pending Verification" | "Verified" | "Dismissed";
}

export interface AuditEntry {
  id: string;
  seq: number;
  timestamp: string;
  actor: string;
  agency: AgencyRole;
  action: string;
  targetCode: string;
  beforeState: string;
  afterState: string;
  integrityHash: string;
}

export interface OfflineQueueItem {
  id: string;
  actionType: "LOG_INCIDENT" | "UPDATE_STATUS" | "ADD_COMMENT";
  payload: unknown;
  createdAt: string;
}

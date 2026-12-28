import { Incident, OptimizedRoute, ResourceInventoryItem } from "@/types/disaster";

interface RoadNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

const ROAD_NODES: RoadNode[] = [
  { id: "central", name: "Central Command Hub", lat: 12.9716, lng: 77.5946 },
  { id: "indiranagar", name: "Indiranagar 100ft", lat: 12.9784, lng: 77.6408 },
  { id: "koramangala", name: "Koramangala Hub", lat: 12.9345, lng: 77.6215 },
  { id: "bellandur", name: "Bellandur ORR", lat: 12.9352, lng: 77.6762 },
  { id: "peenya", name: "Peenya Phase II", lat: 13.0285, lng: 77.5197 },
  { id: "hebbal", name: "Hebbal Junction", lat: 13.0358, lng: 77.597 },
  { id: "yelahanka", name: "Yelahanka Airbase", lat: 13.1007, lng: 77.5963 },
  { id: "nandi", name: "Nandi Ridge", lat: 13.124, lng: 77.612 },
];

const EDGES: [string, string][] = [
  ["central", "indiranagar"],
  ["central", "koramangala"],
  ["central", "peenya"],
  ["central", "hebbal"],
  ["indiranagar", "bellandur"],
  ["koramangala", "bellandur"],
  ["peenya", "hebbal"],
  ["hebbal", "yelahanka"],
  ["yelahanka", "nandi"],
];

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestNode(lat: number, lng: number): RoadNode {
  let best = ROAD_NODES[0];
  let minD = Infinity;
  for (const n of ROAD_NODES) {
    const d = haversineKm(lat, lng, n.lat, n.lng);
    if (d < minD) {
      minD = d;
      best = n;
    }
  }
  return best;
}

export function computeOptimalRoute(params: {
  incident: Incident;
  resources: ResourceInventoryItem[];
  allIncidents: Incident[];
}): OptimizedRoute {
  const { incident, resources, allIncidents } = params;

  const suitableKey =
    incident.type === "Flood"
      ? "boats"
      : incident.type === "Fire"
        ? "fireTrucks"
        : "rescueTeams";

  const unit =
    resources.find((r) => r.key === suitableKey && r.available > 0) ||
    resources.find((r) => r.category === "fleet" && r.available > 0) ||
    resources[0];

  const originLat = unit?.lat ?? 12.9716;
  const originLng = unit?.lng ?? 77.5946;
  const startNode = nearestNode(originLat, originLng);
  const endNode = nearestNode(incident.lat, incident.lng);

  // Dijkstra with hazard penalty on flooded/critical edges
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set(ROAD_NODES.map((n) => n.id));
  let detourApplied = false;

  for (const n of ROAD_NODES) {
    dist[n.id] = Infinity;
    prev[n.id] = null;
  }
  dist[startNode.id] = 0;

  while (unvisited.size > 0) {
    let u: string | null = null;
    for (const id of unvisited) {
      if (u === null || dist[id] < dist[u]) u = id;
    }
    if (!u || dist[u] === Infinity || u === endNode.id) break;
    unvisited.delete(u);

    const uNode = ROAD_NODES.find((n) => n.id === u)!;
    for (const [a, b] of EDGES) {
      const v = a === u ? b : b === u ? a : null;
      if (!v || !unvisited.has(v)) continue;
      const vNode = ROAD_NODES.find((n) => n.id === v)!;

      let w = haversineKm(uNode.lat, uNode.lng, vNode.lat, vNode.lng);
      // Penalize intermediate nodes near other active critical incidents
      const hazardOverlap = allIncidents.some(
        (inc) =>
          inc.id !== incident.id &&
          inc.status === "Active" &&
          inc.severity === "Critical" &&
          haversineKm(vNode.lat, vNode.lng, inc.lat, inc.lng) < 1.2
      );
      if (hazardOverlap && v !== endNode.id) {
        w *= 2.4;
        detourApplied = true;
      }

      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
      }
    }
  }

  const pathNodes: RoadNode[] = [];
  let curr: string | null = endNode.id;
  while (curr) {
    const node = ROAD_NODES.find((n) => n.id === curr);
    if (node) pathNodes.unshift(node);
    curr = prev[curr];
  }

  const waypoints: [number, number][] = [
    [originLat, originLng],
    ...pathNodes.map((n) => [n.lat, n.lng] as [number, number]),
    [incident.lat, incident.lng],
  ];

  const totalKm = Math.max(
    1.2,
    Number(
      (
        dist[endNode.id] +
        haversineKm(endNode.lat, endNode.lng, incident.lat, incident.lng)
      ).toFixed(1)
    )
  );
  const etaMinutes = Math.max(4, Math.round((totalKm / 38) * 60));

  return {
    incidentId: incident.id,
    incidentCode: incident.code,
    unitType: unit?.label || "Swiftwater & USAR Teams",
    originName: startNode.name,
    distanceKm: totalKm,
    etaMinutes,
    detourApplied,
    waypoints,
  };
}

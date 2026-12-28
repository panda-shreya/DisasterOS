export type SimulationStrategy =
  | "Baseline (No Intervention)"
  | "Early Evacuation + Pre-Position Boats"
  | "Dike Reinforcement + Traffic Lock"
  | "Mutual Aid Surge + Shelter Expansion";

export interface SimulationStep {
  hour: number;
  floodRadiusKm: number;
  roadsClosed: number;
  shelterOverflowCount: number;
  unmetUnits: number;
  estimatedEvacuated: number;
  actualProgressionPct: number;
  predictedRiskPct: number;
}

export function runDigitalTwinSimulation(params: {
  rainfallMmHr: number;
  strategy: SimulationStrategy;
}): {
  steps: SimulationStep[];
  summary: string;
  peakOverflow: number;
  roadsImpacted: number;
} {
  const { rainfallMmHr, strategy } = params;
  const rainFactor = Math.max(0.5, rainfallMmHr / 12);

  let spreadMult = 1.0;
  let shelterBonus = 0;
  let unitBonus = 0;
  let evacRate = 0.45;

  if (strategy === "Early Evacuation + Pre-Position Boats") {
    spreadMult = 0.9;
    evacRate = 0.85;
    unitBonus = 2;
  } else if (strategy === "Dike Reinforcement + Traffic Lock") {
    spreadMult = 0.68;
    evacRate = 0.65;
  } else if (strategy === "Mutual Aid Surge + Shelter Expansion") {
    spreadMult = 0.82;
    shelterBonus = 180;
    unitBonus = 5;
    evacRate = 0.78;
  }

  const steps: SimulationStep[] = [];
  for (let h = 0; h <= 12; h += 2) {
    const floodRadiusKm = Number(
      (0.8 + h * 0.24 * rainFactor * spreadMult).toFixed(2)
    );
    const roadsClosed = Math.min(18, Math.round(floodRadiusKm * 3.1));
    const totalDisplaced = Math.round(85 + h * 34 * rainFactor * spreadMult);
    const shelterCapacity = 420 + shelterBonus;
    const shelterOverflowCount = Math.max(0, totalDisplaced - shelterCapacity);
    const unmetUnits = Math.max(
      0,
      Math.round(h * 0.65 * rainFactor - unitBonus)
    );
    const estimatedEvacuated = Math.round(totalDisplaced * evacRate);
    const predictedRiskPct = Math.min(
      98,
      Math.round(38 + h * 4.5 * rainFactor * spreadMult)
    );
    const actualProgressionPct = Math.min(
      95,
      Math.round(36 + h * 4.1 * rainFactor * (spreadMult + 0.05))
    );

    steps.push({
      hour: h,
      floodRadiusKm,
      roadsClosed,
      shelterOverflowCount,
      unmetUnits,
      estimatedEvacuated,
      actualProgressionPct,
      predictedRiskPct,
    });
  }

  const peakOverflow = Math.max(...steps.map((s) => s.shelterOverflowCount));
  const roadsImpacted = Math.max(...steps.map((s) => s.roadsClosed));

  const summary = `At ${rainfallMmHr} mm/hr under "${strategy}", peak flood radius reaches ${
    steps[steps.length - 1].floodRadiusKm
  } km by T+12h, impacting ${roadsImpacted} road segments with ${peakOverflow} shelter overflow cases.`;

  return { steps, summary, peakOverflow, roadsImpacted };
}

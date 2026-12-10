/** Simulim lëvizjeje (pa GPS) — pikë përafërsisht në zonën Skenderaj / Mitrovicë. */

export const COURIER_SIM_ORIGIN = { latitude: 42.7467, longitude: 20.7897 };
export const COURIER_SIM_DESTINATION = { latitude: 42.737, longitude: 20.777 };

const STEPS = 12;

export function courierSimulationWaypoints(): { latitude: number; longitude: number }[] {
  const points: { latitude: number; longitude: number }[] = [];
  for (let i = 0; i <= STEPS; i += 1) {
    const t = i / STEPS;
    points.push({
      latitude:
        COURIER_SIM_ORIGIN.latitude +
        (COURIER_SIM_DESTINATION.latitude - COURIER_SIM_ORIGIN.latitude) * t,
      longitude:
        COURIER_SIM_ORIGIN.longitude +
        (COURIER_SIM_DESTINATION.longitude - COURIER_SIM_ORIGIN.longitude) * t,
    });
  }
  return points;
}
import { pidArmMeta } from "./pid-arm/meta";
import type { SimulationEntry } from "./types";

/**
 * Every simulation the site knows about. To add one:
 *   1. create src/simulations/<slug>/ with a meta.ts and a default-exported client component
 *   2. add an entry here
 * The catalog, landing page and /simulations/<slug> route pick it up automatically.
 */
export const SIMULATIONS: SimulationEntry[] = [
  { ...pidArmMeta, load: () => import("./pid-arm/Simulator") },
];

export function getSimulation(slug: string): SimulationEntry | undefined {
  return SIMULATIONS.find((s) => s.slug === slug);
}

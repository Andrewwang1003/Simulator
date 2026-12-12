import type { ComponentType } from "react";

/**
 * Everything the site needs to list, describe and route to a simulation.
 * Metadata only, so the landing page and catalog never load simulation code.
 */
export interface SimulationMeta {
  /** URL segment: /simulations/<slug> */
  slug: string;
  title: string;
  /** One line shown on cards. */
  tagline: string;
  /** Two or three sentences shown above the simulator. */
  description: string;
  category: string;
  /** Concepts the simulation teaches, shown as chips. */
  concepts: string[];
  /** Short labels for the preview tiles on the catalog card. */
  highlights: string[];
}

/** Numeric inputs or outcomes of a run, e.g. { kp: 12, ki: 10 } or { overshoot: 4.2 }. null = not measured. */
export type RunValues = Record<string, number | null>;

/** A run a logged-in user saved. Simulation-agnostic: each simulation decides its own keys. */
export interface SavedRun {
  id: number;
  slug: string;
  name: string;
  params: RunValues;
  results: RunValues;
  /** ISO timestamp. */
  createdAt: string;
}

/** The logged-in user as exposed to client components (no id, no hash). */
export interface Viewer {
  email: string;
}

/** Props every simulation component receives from /simulations/[slug]. */
export interface SimulationProps {
  /** null when browsing without an account; the simulation must still be fully usable. */
  viewer: Viewer | null;
  /** This user's saved runs for this simulation, newest first. */
  savedRuns: SavedRun[];
  /** A run to start from, when opened via /simulations/<slug>?run=<id>. */
  initialRun: SavedRun | null;
}

export interface SimulationEntry extends SimulationMeta {
  /** Lazily loads the client component that renders the simulation. */
  load: () => Promise<{ default: ComponentType<SimulationProps> }>;
}

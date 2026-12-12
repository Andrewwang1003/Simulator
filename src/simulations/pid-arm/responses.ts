import { DEFAULT_ARM, DEFAULT_MOTOR } from "./config";
import { createSimulation, degToRad, radToDeg, setTarget, simulationStep, stepMetrics } from "./engine";
import type { ArmParams, PIDGains, StepMetrics } from "./types";

/**
 * Standard lift test used for saved runs: start hanging at -90°, step to the
 * target, run 8 s. Same inputs always give the same numbers, so saved runs are
 * comparable no matter what the live arm was doing when "Save" was pressed.
 */
export function measureStep(gains: PIDGains, arm: ArmParams, targetDeg: number, seconds = 8, dt = 0.01): StepMetrics {
  let sim = setTarget(createSimulation(degToRad(-90), degToRad(-90)), degToRad(targetDeg));
  while (sim.t < seconds) sim = simulationStep(sim, gains, arm, DEFAULT_MOTOR, dt);
  return stepMetrics(sim);
}

export interface ResponseCurve {
  /** Target angle in degrees. */
  target: number;
  /** [time s, angle deg] pairs. */
  points: [number, number][];
}

/**
 * Run a step response offline (no React). Used to draw static charts on the
 * server, so they show real simulation output without shipping any JS.
 */
export function stepResponse(
  gains: PIDGains,
  { from = -90, to = 30, seconds = 4, dt = 0.01, every = 0.04 } = {},
): ResponseCurve {
  let sim = setTarget(createSimulation(degToRad(from), degToRad(from)), degToRad(to));
  const points: [number, number][] = [[0, from]];
  let next = every;
  while (sim.t < seconds) {
    sim = simulationStep(sim, gains, DEFAULT_ARM, DEFAULT_MOTOR, dt);
    if (sim.t >= next) {
      points.push([sim.t, radToDeg(sim.arm.angle)]);
      next += every;
    }
  }
  return { target: to, points };
}

import type { PIDGains, SimulationState, StepMetrics } from "@/simulations/pid-arm/types";

export type InsightTone = "info" | "good" | "warn";

export interface Insight {
  tone: InsightTone;
  title: string;
  body: string;
}

/** Plain-language explanation of what the controller is doing right now. */
export function explain(sim: SimulationState, gains: PIDGains, m: StepMetrics): Insight {
  const still = Math.abs(sim.arm.angularVelocity) < 0.05;
  const sinceStep = sim.t - sim.step.startTime;
  const absErr = Math.abs(m.error);

  if (sim.torque.saturated && absErr > 5) {
    return {
      tone: "warn",
      title: "Motor is maxed out",
      body: "The gains are asking for more torque than the motor can give, so it can't move the arm any faster. Raising Kp further won't help here.",
    };
  }
  if (gains.ki === 0 && still && absErr > 1) {
    return {
      tone: "warn",
      title: `Stuck ${absErr.toFixed(1)}° from the target`,
      body: "With Ki = 0, the P term only makes torque while there's error, so gravity wins a little. Add some Ki: it keeps building torque until that leftover error is gone.",
    };
  }
  if (m.overshoot > 15) {
    return {
      tone: "warn",
      title: `Overshot by ${m.overshoot.toFixed(0)}°`,
      body: "Kp is pushing hard and there's not enough Kd to brake before the target. Raise Kd to add damping, or lower Kp / Ki.",
    };
  }
  if (m.settlingTime !== null) {
    return {
      tone: "good",
      title: `Settled in ${m.settlingTime.toFixed(2)}s`,
      body: "The arm is holding the target. Now the I term is doing most of the work against gravity. Try a kick to see how fast it recovers, or drag the target somewhere new.",
    };
  }
  if (m.riseTime === null && sinceStep > 2 && still) {
    return {
      tone: "warn",
      title: "Slow to respond",
      body: "The arm is creeping toward the target. Raise Kp for a stronger push, or lower Kd if it's braking too much.",
    };
  }
  return {
    tone: "info",
    title: "Moving toward the target",
    body: `P is pushing ${sim.torque.p.toFixed(2)} N·m toward the target, D is braking with ${sim.torque.d.toFixed(2)} N·m, and I has built up ${sim.torque.i.toFixed(2)} N·m.`,
  };
}

import type { SimulationMeta } from "../types";

export const pidArmMeta: SimulationMeta = {
  slug: "pid-arm",
  title: "PID arm",
  tagline: "Hold a motor-driven arm at any angle against gravity.",
  description:
    "A motor at the pivot lifts an arm toward a target angle. Tune Kp, Ki and Kd, drag the target, add payload or knock the arm, and watch how each gain trades speed for stability.",
  category: "Feedback control",
  concepts: ["Proportional", "Integral", "Derivative", "Saturation", "Disturbances"],
  highlights: ["Live arm", "Gain tuning", "Step response"],
};

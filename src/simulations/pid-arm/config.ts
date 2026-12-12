import type { ArmParams, MotorParams, PIDGains } from "@/simulations/pid-arm/types";

const num = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return value !== undefined && Number.isFinite(n) ? n : fallback;
};


export const DEFAULT_GAINS: PIDGains = {
  kp: num(process.env.NEXT_PUBLIC_DEFAULT_KP, 2.0),
  ki: num(process.env.NEXT_PUBLIC_DEFAULT_KI, 0.5),
  kd: num(process.env.NEXT_PUBLIC_DEFAULT_KD, 0.1),
};

/** Physics time step in seconds. */
export const SIM_DT = num(process.env.NEXT_PUBLIC_SIM_DT, 0.01);

export const DEFAULT_ARM: ArmParams = { mass: 0.5, payload: 0.2, length: 0.4, damping: 0.02 };
export const DEFAULT_MOTOR: MotorParams = { maxTorque: 3 };

/** The arm starts hanging straight down and is asked to lift to this angle. */
export const INITIAL_ANGLE_DEG = -90;
export const INITIAL_TARGET_DEG = 30;

export interface GainPreset {
  id: string;
  label: string;
  description: string;
  gains: PIDGains;
}

export const PRESETS: GainPreset[] = [
  {
    id: "starter",
    label: "Starter",
    description: "The defaults from .env: weak, under-damped, slow to fix droop.",
    gains: DEFAULT_GAINS,
  },
  {
    id: "p-only",
    label: "P only",
    description: "No integral, so gravity leaves the arm sitting below the target.",
    gains: { kp: 8, ki: 0, kd: 0.4 },
  },
  {
    id: "sluggish",
    label: "Sluggish",
    description: "Heavy damping and low Kp: no overshoot, but it crawls.",
    gains: { kp: 3, ki: 1, kd: 0.6 },
  },
  {
    id: "aggressive",
    label: "Aggressive",
    description: "High Kp and Ki with little damping: fast but rings badly.",
    gains: { kp: 20, ki: 10, kd: 0.15 },
  },
  {
    id: "tuned",
    label: "Well tuned",
    description: "Fast rise, small overshoot, settles quickly with no droop.",
    gains: { kp: 12, ki: 10, kd: 0.8 },
  },
];

export const GAIN_LIMITS = {
  kp: { min: 0, max: 25, step: 0.1 },
  ki: { min: 0, max: 15, step: 0.1 },
  kd: { min: 0, max: 1.5, step: 0.01 },
} as const;

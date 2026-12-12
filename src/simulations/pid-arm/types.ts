/**
 * Core type definitions for the PID arm simulator.
 *
 * Angles are in radians internally; the UI converts to degrees for display.
 * An angle of 0 is horizontal, +90° points straight up, -90° hangs straight down.
 */

/** Gains for a PID controller acting on the arm's angle error. */
export interface PIDGains {
  /**
   * Kp: proportional gain. Output scales with the current error
   * (setpoint - angle). Higher values react faster but can overshoot.
   */
  kp: number;
  /**
   * Ki: integral gain. Output scales with the accumulated error over time,
   * which removes steady-state error such as droop caused by gravity.
   */
  ki: number;
  /**
   * Kd: derivative gain. Output opposes how fast the arm is moving,
   * damping the motion and reducing overshoot and oscillation.
   */
  kd: number;
}

/** Internal memory the controller carries between time steps. */
export interface PIDState {
  /** Running sum of error * dt. */
  integral: number;
  /** Error from the previous step. */
  prevError: number;
}

/** Physical state of the arm. */
export interface ArmState {
  /** Angle in radians. */
  angle: number;
  /** Angular velocity in rad/s. */
  angularVelocity: number;
}

/** Motor that drives the arm. */
export interface MotorParams {
  /** Maximum torque the motor can deliver, in N·m (output is clamped to this). */
  maxTorque: number;
}

/** Physical properties of the arm. */
export interface ArmParams {
  /** Mass of the arm in kg (treated as a uniform rod). */
  mass: number;
  /** Extra payload at the tip of the arm in kg. */
  payload: number;
  /** Length from pivot to tip in m. */
  length: number;
  /** Viscous damping coefficient in N·m·s/rad. */
  damping: number;
}

/** How much each part of the controller (and gravity) contributes right now, in N·m. */
export interface TorqueBreakdown {
  p: number;
  i: number;
  d: number;
  /** Controller output after clamping to the motor's limit. */
  motor: number;
  /** True when the controller asked for more torque than the motor has. */
  saturated: boolean;
  /** Torque gravity applies to the arm (negative pulls it down). */
  gravity: number;
}

/** One recorded sample of the simulation, shaped for charting. */
export interface SimulationSample {
  /** Time in seconds. */
  t: number;
  /** Target angle in degrees. */
  setpoint: number;
  /** Actual arm angle in degrees. */
  angle: number;
  /** Controller output (motor torque command) in N·m. */
  output: number;
}

/** Quality of the response since the target last changed. */
export interface StepMetrics {
  /** Seconds to go from 10% to 90% of the way to the target, or null if not reached yet. */
  riseTime: number | null;
  /** Largest overshoot past the target, in degrees. */
  overshoot: number;
  /** Seconds until the arm stayed within the settle band, or null if still moving. */
  settlingTime: number | null;
  /** Current error in degrees (target - angle). */
  error: number;
}

/** Everything the simulation tracks between steps. */
export interface SimulationState {
  t: number;
  setpoint: number;
  arm: ArmState;
  pid: PIDState;
  torque: TorqueBreakdown;
  step: StepTracker;
}

/** Bookkeeping for StepMetrics. */
export interface StepTracker {
  startTime: number;
  startAngle: number;
  target: number;
  t10: number | null;
  t90: number | null;
  maxOvershoot: number;
  /** Last time the arm was outside the settle band. */
  lastOutsideBand: number;
}

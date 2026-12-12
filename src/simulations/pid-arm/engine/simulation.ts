/**
 * PID controller and arm physics. Pure functions with no React, so the same code
 * can run in the browser now and in tests or a server later.
 *
 * The arm is a rod that pivots at one end, driven by a motor at the pivot:
 *
 *   inertia * angularAcceleration = motorTorque - gravityTorque - damping * angularVelocity
 */
import type {
  ArmParams,
  ArmState,
  MotorParams,
  PIDGains,
  PIDState,
  SimulationState,
  StepMetrics,
  StepTracker,
  TorqueBreakdown,
} from "../types";

const G = 9.81;
/** The arm counts as "settled" once it stays within this many degrees of the target. */
export const SETTLE_BAND_DEG = 2;

export const degToRad = (deg: number) => (deg * Math.PI) / 180;
export const radToDeg = (rad: number) => (rad * 180) / Math.PI;

/** Rotational inertia about the pivot: uniform rod plus a point payload at the tip. */
export function inertia(arm: ArmParams): number {
  return (arm.mass * arm.length ** 2) / 3 + arm.payload * arm.length ** 2;
}

/** Torque gravity applies at a given angle. Strongest when horizontal, zero when vertical. */
export function gravityTorque(arm: ArmParams, angle: number): number {
  const leverMass = arm.mass * (arm.length / 2) + arm.payload * arm.length;
  return -leverMass * G * Math.cos(angle);
}

/**
 * One controller update. The derivative term uses the arm's velocity instead of
 * the change in error, so moving the target doesn't cause a sudden "kick".
 * The integral stops growing while the motor is maxed out (anti-windup).
 */
export function pidStep(
  gains: PIDGains,
  state: PIDState,
  setpoint: number,
  arm: ArmState,
  motor: MotorParams,
  dt: number,
): { state: PIDState; p: number; i: number; d: number; output: number; saturated: boolean } {
  const error = setpoint - arm.angle;
  const p = gains.kp * error;
  const d = -gains.kd * arm.angularVelocity;

  const candidateIntegral = state.integral + error * dt;
  const unclamped = p + gains.ki * candidateIntegral + d;
  const saturated = Math.abs(unclamped) > motor.maxTorque;
  // Only accept more integral if it doesn't push further into saturation.
  const integral =
    saturated && Math.sign(error) === Math.sign(unclamped) ? state.integral : candidateIntegral;

  const i = gains.ki * integral;
  const raw = p + i + d;
  const output = Math.max(-motor.maxTorque, Math.min(motor.maxTorque, raw));

  return { state: { integral, prevError: error }, p, i, d, output, saturated };
}

/** Advance the arm physics by dt (semi-implicit Euler). */
export function armStep(arm: ArmParams, state: ArmState, motorTorque: number, dt: number) {
  const gravity = gravityTorque(arm, state.angle);
  const accel = (motorTorque + gravity - arm.damping * state.angularVelocity) / inertia(arm);
  let angularVelocity = state.angularVelocity + accel * dt;
  let angle = state.angle + angularVelocity * dt;

  // Hard stops at straight down / straight up, like a real arm's limits.
  const limit = Math.PI / 2;
  if (angle > limit || angle < -limit) {
    angle = Math.max(-limit, Math.min(limit, angle));
    angularVelocity = 0;
  }
  return { state: { angle, angularVelocity }, gravity };
}

function newTracker(t: number, angle: number, target: number): StepTracker {
  return {
    startTime: t,
    startAngle: angle,
    target,
    t10: null,
    t90: null,
    maxOvershoot: 0,
    lastOutsideBand: t,
  };
}

function updateTracker(tr: StepTracker, t: number, angle: number): StepTracker {
  const span = tr.target - tr.startAngle;
  const next = { ...tr };
  if (Math.abs(span) > 1e-6) {
    const progress = (angle - tr.startAngle) / span;
    if (next.t10 === null && progress >= 0.1) next.t10 = t;
    if (next.t90 === null && progress >= 0.9) next.t90 = t;
    // Overshoot = how far past the target, in the direction of travel.
    next.maxOvershoot = Math.max(next.maxOvershoot, (angle - tr.target) * Math.sign(span));
  }
  if (Math.abs(radToDeg(tr.target - angle)) > SETTLE_BAND_DEG) next.lastOutsideBand = t;
  return next;
}

export function createSimulation(initialAngle: number, setpoint: number): SimulationState {
  return {
    t: 0,
    setpoint,
    arm: { angle: initialAngle, angularVelocity: 0 },
    pid: { integral: 0, prevError: setpoint - initialAngle },
    torque: { p: 0, i: 0, d: 0, motor: 0, saturated: false, gravity: 0 },
    step: newTracker(0, initialAngle, setpoint),
  };
}

/** Change the target and start measuring a new step response. */
export function setTarget(sim: SimulationState, setpoint: number): SimulationState {
  return { ...sim, setpoint, step: newTracker(sim.t, sim.arm.angle, setpoint) };
}

/** Kick the arm, e.g. something bumping into it. */
export function applyImpulse(sim: SimulationState, angularVelocity: number): SimulationState {
  return {
    ...sim,
    arm: { ...sim.arm, angularVelocity: sim.arm.angularVelocity + angularVelocity },
    step: newTracker(sim.t, sim.arm.angle, sim.setpoint),
  };
}

/** Advance the whole system (controller + physics) by one time step. */
export function simulationStep(
  sim: SimulationState,
  gains: PIDGains,
  arm: ArmParams,
  motor: MotorParams,
  dt: number,
): SimulationState {
  const ctrl = pidStep(gains, sim.pid, sim.setpoint, sim.arm, motor, dt);
  const phys = armStep(arm, sim.arm, ctrl.output, dt);
  const t = sim.t + dt;
  const torque: TorqueBreakdown = {
    p: ctrl.p,
    i: ctrl.i,
    d: ctrl.d,
    motor: ctrl.output,
    saturated: ctrl.saturated,
    gravity: phys.gravity,
  };
  return {
    t,
    setpoint: sim.setpoint,
    arm: phys.state,
    pid: ctrl.state,
    torque,
    step: updateTracker(sim.step, t, phys.state.angle),
  };
}

export function stepMetrics(sim: SimulationState): StepMetrics {
  const tr = sim.step;
  const settled = sim.t - tr.lastOutsideBand > 0.5;
  return {
    riseTime: tr.t10 !== null && tr.t90 !== null ? tr.t90 - tr.t10 : null,
    overshoot: radToDeg(tr.maxOvershoot),
    settlingTime: settled ? tr.lastOutsideBand - tr.startTime : null,
    error: radToDeg(sim.setpoint - sim.arm.angle),
  };
}

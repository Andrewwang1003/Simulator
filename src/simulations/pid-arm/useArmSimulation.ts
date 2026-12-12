"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyImpulse,
  createSimulation,
  degToRad,
  radToDeg,
  setTarget as setSimTarget,
  simulationStep,
} from "@/simulations/pid-arm/engine";
import type {
  ArmParams,
  MotorParams,
  PIDGains,
  SimulationSample,
  SimulationState,
} from "@/simulations/pid-arm/types";

/** How often (in simulated seconds) a point is added to the chart. */
const SAMPLE_INTERVAL = 0.05;
/** How many seconds of history the chart keeps. */
const HISTORY_WINDOW = 10;

interface Options {
  gains: PIDGains;
  arm: ArmParams;
  motor: MotorParams;
  dt: number;
  /** Playback speed multiplier (1 = real time). */
  speed: number;
  running: boolean;
  initialAngleDeg: number;
  initialTargetDeg: number;
}

function toSample(sim: SimulationState): SimulationSample {
  return {
    t: Number(sim.t.toFixed(3)),
    setpoint: radToDeg(sim.setpoint),
    angle: radToDeg(sim.arm.angle),
    output: sim.torque.motor,
  };
}

/**
 * Runs the PID + arm simulation in a requestAnimationFrame loop.
 * Returns the latest state every frame, a throttled history for the chart,
 * and actions to move the target, kick the arm, or reset.
 */
export function useArmSimulation(opts: Options) {
  const { dt, running, initialAngleDeg, initialTargetDeg } = opts;

  const [frame, setFrame] = useState<SimulationState>(() =>
    createSimulation(degToRad(initialAngleDeg), degToRad(initialTargetDeg)),
  );
  const [history, setHistory] = useState<SimulationSample[]>(() => [toSample(frame)]);

  const simRef = useRef(frame);
  // The loop pushes onto this array, so it must be its own copy: React freezes state in dev.
  const historyRef = useRef(history.slice());

  // The loop reads the latest gains/params from a ref, so slider changes take
  // effect immediately without restarting the loop.
  const paramsRef = useRef({ gains: opts.gains, arm: opts.arm, motor: opts.motor, speed: opts.speed });
  useEffect(() => {
    paramsRef.current = { gains: opts.gains, arm: opts.arm, motor: opts.motor, speed: opts.speed };
  }, [opts.gains, opts.arm, opts.motor, opts.speed]);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;

    const loop = (now: number) => {
      const { gains, arm, motor, speed } = paramsRef.current;
      // Cap the catch-up so switching tabs doesn't fast-forward the arm.
      acc += Math.min((now - last) / 1000, 0.1) * speed;
      last = now;

      let sim = simRef.current;
      let sampled = false;
      while (acc >= dt) {
        sim = simulationStep(sim, gains, arm, motor, dt);
        acc -= dt;
        const lastT = historyRef.current[historyRef.current.length - 1]?.t ?? -Infinity;
        if (sim.t - lastT >= SAMPLE_INTERVAL) {
          historyRef.current.push(toSample(sim));
          sampled = true;
        }
      }
      simRef.current = sim;
      setFrame(sim);

      if (sampled) {
        const cutoff = sim.t - HISTORY_WINDOW;
        const h = historyRef.current;
        let start = 0;
        while (start < h.length && h[start].t < cutoff) start++;
        historyRef.current = h.slice(start);
        setHistory(historyRef.current.slice());
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, dt]);

  const setTargetDeg = useCallback((deg: number) => {
    simRef.current = setSimTarget(simRef.current, degToRad(deg));
    setFrame(simRef.current);
  }, []);

  /** Bump the arm. Positive pushes it up, negative pushes it down. */
  const kick = useCallback((direction: 1 | -1) => {
    simRef.current = applyImpulse(simRef.current, direction * 4);
    setFrame(simRef.current);
  }, []);

  const reset = useCallback(() => {
    const sim = createSimulation(degToRad(initialAngleDeg), simRef.current.setpoint);
    simRef.current = sim;
    historyRef.current = [toSample(sim)];
    setFrame(sim);
    setHistory(historyRef.current.slice());
  }, [initialAngleDeg]);

  return { frame, history, setTargetDeg, kick, reset };
}

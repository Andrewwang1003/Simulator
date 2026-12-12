"use client";

import { useEffect } from "react";
import { DEFAULT_ARM, DEFAULT_MOTOR, PRESETS, SIM_DT } from "./config";
import { radToDeg } from "./engine";
import { useArmSimulation } from "./useArmSimulation";
import { COLORS } from "./components/colors";

const TUNED = PRESETS.find((p) => p.id === "tuned")!.gains;
const TARGETS = [30, -20, 60, 5];
const W = 360;
const H = 220;
const PX = 70;
const PY = 120;
const LEN = 110;

/**
 * Self-running miniature of the simulator for the landing page: the arm keeps
 * chasing a new target every few seconds using the well-tuned gains.
 */
export default function PidArmPreview() {
  const { frame, history, setTargetDeg } = useArmSimulation({
    gains: TUNED,
    arm: DEFAULT_ARM,
    motor: DEFAULT_MOTOR,
    dt: SIM_DT,
    speed: 1,
    running: true,
    initialAngleDeg: -90,
    initialTargetDeg: TARGETS[0],
  });

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1) % TARGETS.length;
      setTargetDeg(TARGETS[i]);
    }, 3200);
    return () => clearInterval(id);
  }, [setTargetDeg]);

  const angle = radToDeg(frame.arm.angle);
  const target = radToDeg(frame.setpoint);
  const pt = (deg: number, r: number) => ({
    x: PX + r * Math.cos((deg * Math.PI) / 180),
    y: PY - r * Math.sin((deg * Math.PI) / 180),
  });
  const tip = pt(angle, LEN);
  const ghost = pt(target, LEN);

  // Sparkline of the last 10 s.
  const t0 = history[0]?.t ?? 0;
  const t1 = Math.max(t0 + 1, history[history.length - 1]?.t ?? 1);
  const sx = (t: number) => ((t - t0) / (t1 - t0)) * 100;
  const sy = (d: number) => 30 - ((d + 90) / 180) * 30;
  const spark = history.map((s, i) => `${i ? "L" : "M"}${sx(s.t).toFixed(2)} ${sy(s.angle).toFixed(2)}`).join(" ");

  return (
    <div className="grid gap-0 sm:grid-cols-[1.3fr_1fr]">
      <div className="relative border-b border-line sm:border-r sm:border-b-0">
        <div className="absolute top-3 left-4 flex items-center gap-2 text-xs text-muted">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-target opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-target" />
          </span>
          Live
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
          <path
            d={`M ${pt(-90, 140).x} ${pt(-90, 140).y} A 140 140 0 0 0 ${pt(90, 140).x} ${pt(90, 140).y}`}
            fill="none"
            stroke="var(--color-line)"
          />
          <line x1={PX} y1={PY} x2={ghost.x} y2={ghost.y} stroke={COLORS.target} strokeWidth={2} strokeDasharray="5 4" />
          <circle cx={ghost.x} cy={ghost.y} r={5} fill="white" stroke={COLORS.target} strokeWidth={2} />
          <line x1={PX} y1={PY} x2={tip.x} y2={tip.y} stroke={COLORS.arm} strokeWidth={11} strokeLinecap="round" />
          <circle cx={tip.x} cy={tip.y} r={9} fill={COLORS.arm} />
          <rect x={PX - 46} y={PY - 50} width={10} height={100} rx={2} fill="var(--color-line-strong)" />
          <circle cx={PX} cy={PY} r={17} fill={COLORS.motor} />
          <circle cx={PX} cy={PY} r={5} fill="#e2e8f0" />
        </svg>
      </div>

      <div className="flex flex-col gap-4 p-4 text-sm">
        <div>
          <div className="text-xs text-muted">Arm angle</div>
          <div className="font-mono text-3xl font-light tracking-tight text-ink tabular-nums">{angle.toFixed(1)}°</div>
          <div className="font-mono text-xs text-target tabular-nums">target {target.toFixed(0)}°</div>
        </div>
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-12 w-full" aria-hidden>
          <path d={spark} fill="none" stroke={COLORS.arm} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="grid grid-cols-3 gap-2 font-mono text-xs">
          {(
            [
              ["Kp", TUNED.kp, COLORS.p],
              ["Ki", TUNED.ki, COLORS.i],
              ["Kd", TUNED.kd, COLORS.d],
            ] as const
          ).map(([k, v, c]) => (
            <div key={k} className="rounded-md bg-surface px-2 py-1.5 ring-1 ring-line">
              <div style={{ color: c }}>{k}</div>
              <div className="text-ink">{v}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

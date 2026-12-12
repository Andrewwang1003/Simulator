"use client";

import type { TorqueBreakdown } from "@/simulations/pid-arm/types";
import { COLORS } from "./colors";

interface Props {
  torque: TorqueBreakdown;
  maxTorque: number;
}

/** Diverging bars: right = pushes the arm up, left = pulls it down. */
export default function TorqueBars({ torque, maxTorque }: Props) {
  const rows = [
    { label: "P", value: torque.p, color: COLORS.p, note: "push toward target" },
    { label: "I", value: torque.i, color: COLORS.i, note: "built-up correction" },
    { label: "D", value: torque.d, color: COLORS.d, note: "brake on speed" },
    { label: "Motor", value: torque.motor, color: COLORS.motor, note: torque.saturated ? "at limit!" : "P + I + D, clamped" },
    { label: "Gravity", value: torque.gravity, color: COLORS.gravity, note: "pulls the arm down" },
  ];
  // Leave headroom so a saturated request is visibly bigger than the motor.
  const scale = maxTorque * 1.5;

  return (
    <div className="space-y-2">
      {rows.map((r) => {
        const frac = Math.max(-1, Math.min(1, r.value / scale));
        const width = Math.abs(frac) * 50;
        return (
          <div key={r.label} className="grid grid-cols-[4rem_1fr_4.5rem] items-center gap-3 text-xs">
            <span className="font-medium text-body">{r.label}</span>
            <div className="relative h-4 rounded bg-surface" title={r.note}>
              <div className="absolute inset-y-0 left-1/2 w-px bg-line-strong" />
              <div
                className="absolute inset-y-0.5 rounded-sm transition-[width,left] duration-75"
                style={{
                  backgroundColor: r.color,
                  width: `${width}%`,
                  left: frac >= 0 ? "50%" : `${50 - width}%`,
                  opacity: r.label === "Motor" && torque.saturated ? 0.6 : 0.9,
                }}
              />
            </div>
            <span className="text-right font-mono text-ink">{r.value.toFixed(2)}</span>
          </div>
        );
      })}
      <div className="flex justify-between pl-[4.75rem] pr-[5.25rem] text-[10px] uppercase tracking-wide text-faint">
        <span>← down</span>
        <span>N·m</span>
        <span>up →</span>
      </div>
    </div>
  );
}

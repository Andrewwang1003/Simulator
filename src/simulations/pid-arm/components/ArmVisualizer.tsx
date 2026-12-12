"use client";

import { useRef } from "react";
import type { TorqueBreakdown } from "@/simulations/pid-arm/types";
import { COLORS } from "./colors";

interface Props {
  /** Current arm angle in degrees. */
  angle: number;
  /** Target angle in degrees. */
  target: number;
  torque: TorqueBreakdown;
  maxTorque: number;
  payload: number;
  onTargetChange: (deg: number) => void;
}

const W = 400;
const H = 400;
const PX = 110; // pivot
const PY = 200;
const ARM_LEN = 150;
const SCALE_R = 168;

const rad = (deg: number) => (deg * Math.PI) / 180;
const polar = (r: number, deg: number) => ({
  x: PX + r * Math.cos(rad(deg)),
  y: PY - r * Math.sin(rad(deg)),
});

/** SVG arc path from angle a to angle b (degrees), counter-clockwise when b > a. */
function arcPath(r: number, a: number, b: number) {
  const p1 = polar(r, a);
  const p2 = polar(r, b);
  const large = Math.abs(b - a) > 180 ? 1 : 0;
  const sweep = b > a ? 0 : 1;
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${large} ${sweep} ${p2.x} ${p2.y}`;
}

export default function ArmVisualizer({
  angle,
  target,
  torque,
  maxTorque,
  payload,
  onTargetChange,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  const targetFromPointer = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const deg = (Math.atan2(PY - pt.y, pt.x - PX) * 180) / Math.PI;
    // Clicking behind the pivot snaps to straight up/down.
    const clamped = Math.max(-90, Math.min(90, Math.abs(deg) > 90 ? Math.sign(deg) * 90 : deg));
    onTargetChange(Math.round(clamped));
  };

  const tip = polar(ARM_LEN, angle);
  const ghost = polar(ARM_LEN, target);
  const errorDeg = target - angle;

  // Motor torque shown as an arc around the motor: longer = more torque.
  const torqueFrac = Math.max(-1, Math.min(1, torque.motor / maxTorque));
  const torqueSweep = torqueFrac * 150;
  const torqueEnd = polar(34, angle + torqueSweep);

  const ticks = [];
  for (let d = -90; d <= 90; d += 15) {
    const major = d % 45 === 0;
    const a = polar(SCALE_R, d);
    const b = polar(SCALE_R - (major ? 12 : 6), d);
    ticks.push(
      <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#94a3b8" strokeWidth={major ? 2 : 1} />,
    );
    if (major) {
      const l = polar(SCALE_R + 16, d);
      const vertical = Math.abs(d) === 90;
      ticks.push(
        <text
          key={`l${d}`}
          x={vertical ? l.x + 12 : l.x}
          y={vertical ? polar(SCALE_R, d).y : l.y}
          fontSize={11}
          fill="#64748b"
          textAnchor={vertical ? "start" : "middle"}
          dominantBaseline="middle"
        >
          {d}°
        </text>,
      );
    }
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full cursor-crosshair touch-none select-none"
      role="img"
      aria-label={`Arm at ${angle.toFixed(1)} degrees, target ${target.toFixed(0)} degrees`}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        targetFromPointer(e);
      }}
      onPointerMove={(e) => dragging.current && targetFromPointer(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {/* Protractor scale */}
      <path d={arcPath(SCALE_R, -90, 90)} fill="none" stroke="#cbd5e1" strokeWidth={1.5} />
      {ticks}
      <line x1={PX} y1={PY} x2={PX + SCALE_R} y2={PY} stroke="#e2e8f0" strokeDasharray="4 4" />

      {/* Wall mount */}
      <rect x={PX - 60} y={PY - 70} width={14} height={140} rx={3} fill="#cbd5e1" />
      <rect x={PX - 48} y={PY - 14} width={40} height={28} rx={4} fill="#94a3b8" />

      {/* Error arc between arm and target */}
      {Math.abs(errorDeg) > 0.5 && (
        <path d={arcPath(ARM_LEN * 0.55, angle, target)} fill="none" stroke={COLORS.error} strokeWidth={3} opacity={0.8} />
      )}

      {/* Target (ghost arm) */}
      <line x1={PX} y1={PY} x2={ghost.x} y2={ghost.y} stroke={COLORS.target} strokeWidth={3} strokeDasharray="6 5" />
      <circle cx={ghost.x} cy={ghost.y} r={7} fill="white" stroke={COLORS.target} strokeWidth={2.5} />

      {/* Actual arm */}
      <line x1={PX} y1={PY} x2={tip.x} y2={tip.y} stroke={COLORS.arm} strokeWidth={14} strokeLinecap="round" />
      <circle cx={tip.x} cy={tip.y} r={8 + payload * 12} fill={COLORS.arm} />

      {/* Gravity arrow on the payload */}
      <g stroke={COLORS.gravity} strokeWidth={2} opacity={0.7}>
        <line x1={tip.x} y1={tip.y + 14} x2={tip.x} y2={tip.y + 40} />
        <path d={`M ${tip.x - 5} ${tip.y + 34} L ${tip.x} ${tip.y + 41} L ${tip.x + 5} ${tip.y + 34}`} fill="none" />
      </g>

      {/* Motor + torque arc */}
      {Math.abs(torqueSweep) > 1 && (
        <>
          <path
            d={arcPath(34, angle, angle + torqueSweep)}
            fill="none"
            stroke={torque.saturated ? COLORS.gravity : COLORS.p}
            strokeWidth={5}
            strokeLinecap="round"
          />
          <circle cx={torqueEnd.x} cy={torqueEnd.y} r={5} fill={torque.saturated ? COLORS.gravity : COLORS.p} />
        </>
      )}
      <circle cx={PX} cy={PY} r={22} fill={COLORS.motor} />
      <circle cx={PX} cy={PY} r={6} fill="#e2e8f0" />

      {/* Readout */}
      <text x={W - 12} y={24} textAnchor="end" fontSize={28} fontWeight={600} fill={COLORS.arm}>
        {angle.toFixed(1)}°
      </text>
      <text x={W - 12} y={44} textAnchor="end" fontSize={12} fill={COLORS.target}>
        target {target.toFixed(0)}°
      </text>
      <text x={W - 12} y={H - 10} textAnchor="end" fontSize={11} fill="#94a3b8">
        Click or drag to move the target
      </text>
    </svg>
  );
}

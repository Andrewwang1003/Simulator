import type { ResponseCurve } from "../responses";

interface Props {
  curve: ResponseCurve;
  color: string;
  /** Optional faded comparison curve. */
  ghost?: ResponseCurve;
  label?: string;
  className?: string;
}

const W = 320;
const H = 140;
const PAD = 10;
const MIN_DEG = -95;
const MAX_DEG = 75;

/** Small static step-response chart. Server-renderable (no hooks, no Recharts). */
export default function MiniResponse({ curve, color, ghost, label, className = "" }: Props) {
  const tMax = curve.points[curve.points.length - 1][0];
  const x = (t: number) => PAD + (t / tMax) * (W - PAD * 2);
  const y = (deg: number) => PAD + ((MAX_DEG - deg) / (MAX_DEG - MIN_DEG)) * (H - PAD * 2);
  const path = (c: ResponseCurve) =>
    c.points.map(([t, d], i) => `${i ? "L" : "M"}${x(t).toFixed(1)} ${y(d).toFixed(1)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full ${className}`} role="img" aria-label={label}>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={PAD} x2={W - PAD} y1={PAD + f * (H - PAD * 2)} y2={PAD + f * (H - PAD * 2)} stroke="var(--color-line)" />
      ))}
      <line
        x1={PAD}
        x2={W - PAD}
        y1={y(curve.target)}
        y2={y(curve.target)}
        stroke="var(--color-target)"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      {ghost && <path d={path(ghost)} fill="none" stroke="var(--color-line-strong)" strokeWidth={2} />}
      <path d={path(curve)} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}

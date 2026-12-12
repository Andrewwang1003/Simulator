"use client";

import type { StepMetrics } from "@/simulations/pid-arm/types";

interface Props {
  metrics: StepMetrics;
}

type Tone = "good" | "ok" | "bad" | "idle";

const toneClass: Record<Tone, string> = {
  good: "text-emerald-600",
  ok: "text-amber-600",
  bad: "text-rose-600",
  idle: "text-faint",
};

function Metric({ label, value, tone, help }: { label: string; value: string; tone: Tone; help: string }) {
  return (
    <div className="rounded-lg bg-surface px-3 py-2.5 ring-1 ring-line" title={help}>
      <div className="text-[11px] uppercase tracking-wide text-muted">{label}</div>
      <div className={`font-mono text-lg font-semibold ${toneClass[tone]}`}>{value}</div>
    </div>
  );
}

export default function MetricsPanel({ metrics }: Props) {
  const { riseTime, overshoot, settlingTime, error } = metrics;
  const absErr = Math.abs(error);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <Metric
        label="Error"
        value={`${error.toFixed(1)}°`}
        tone={absErr < 1 ? "good" : absErr < 5 ? "ok" : "bad"}
        help="Target minus current angle"
      />
      <Metric
        label="Rise time"
        value={riseTime === null ? "–" : `${riseTime.toFixed(2)}s`}
        tone={riseTime === null ? "idle" : riseTime < 0.5 ? "good" : riseTime < 1.5 ? "ok" : "bad"}
        help="Time to go from 10% to 90% of the way to the target"
      />
      <Metric
        label="Overshoot"
        value={`${overshoot.toFixed(1)}°`}
        tone={overshoot < 3 ? "good" : overshoot < 10 ? "ok" : "bad"}
        help="How far the arm swung past the target"
      />
      <Metric
        label="Settled in"
        value={settlingTime === null ? "…" : `${settlingTime.toFixed(2)}s`}
        tone={settlingTime === null ? "idle" : settlingTime < 2 ? "good" : settlingTime < 4 ? "ok" : "bad"}
        help="Time until the arm stays within ±2° of the target"
      />
    </div>
  );
}

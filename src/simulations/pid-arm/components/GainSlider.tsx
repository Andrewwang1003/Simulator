"use client";

import { useId } from "react";

interface Props {
  symbol: string;
  name: string;
  hint: string;
  color: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Live torque this term is contributing, in N·m. */
  contribution: number;
  onChange: (v: number) => void;
}

export default function GainSlider({
  symbol,
  name,
  hint,
  color,
  value,
  min,
  max,
  step,
  contribution,
  onChange,
}: Props) {
  const id = useId();
  const pct = ((value - min) / (max - min)) * 100;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="flex items-baseline gap-2">
          <span className="font-mono text-lg font-semibold" style={{ color }}>
            {symbol}
          </span>
          <span className="text-sm font-medium text-ink">{name}</span>
        </label>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-faint" title="Torque this term is adding right now">
            {contribution >= 0 ? "+" : ""}
            {contribution.toFixed(2)} N·m
          </span>
          <input
            type="number"
            aria-label={`${symbol} value`}
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
            }}
            className="w-20 rounded-[var(--radius-control)] border border-line-strong px-2 py-1 text-right font-mono text-sm focus:border-accent focus:outline-none"
          />
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="gain-slider w-full"
        style={{
          accentColor: color,
          color,
          background: `linear-gradient(to right, ${color} ${pct}%, #e2e8f0 ${pct}%)`,
        }}
      />
      <p className="text-xs leading-relaxed text-muted">{hint}</p>
    </div>
  );
}

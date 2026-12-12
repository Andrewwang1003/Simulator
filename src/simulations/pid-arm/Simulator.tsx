"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useArmSimulation } from "./useArmSimulation";
import { radToDeg, stepMetrics } from "./engine";
import {
  DEFAULT_ARM,
  DEFAULT_GAINS,
  DEFAULT_MOTOR,
  GAIN_LIMITS,
  INITIAL_ANGLE_DEG,
  INITIAL_TARGET_DEG,
  PRESETS,
  SIM_DT,
} from "./config";
import type { PIDGains } from "./types";
import { measureStep } from "./responses";
import SavedRunsPanel from "@/components/runs/SavedRunsPanel";
import type { SavedRun, SimulationProps } from "@/simulations/types";
import ArmVisualizer from "./components/ArmVisualizer";
import { COLORS } from "./components/colors";
import GainSlider from "./components/GainSlider";
import { explain } from "./components/insight";
import MetricsPanel from "./components/MetricsPanel";
import ResponseChart from "./components/ResponseChart";
import TorqueBars from "./components/TorqueBars";

const SPEEDS = [0.25, 0.5, 1] as const;
const QUICK_TARGETS = [-45, 0, 30, 60, 90];

function Panel({
  title,
  children,
  right,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[var(--radius-card)] border border-line bg-white shadow-card ${className}`}>
      <div className="flex min-h-12 items-center justify-between gap-2 border-b border-line px-4 py-2 sm:px-5">
        <h2 className="text-sm font-medium text-ink">{title}</h2>
        {right}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-xs font-medium text-muted">{children}</span>;
}

/** Read a saved run back into this simulation's inputs, falling back to defaults for missing keys. */
function runInputs(run: SavedRun | null) {
  const p = run?.params ?? {};
  const n = (v: number | null | undefined, d: number) => (typeof v === "number" ? v : d);
  return {
    gains: { kp: n(p.kp, DEFAULT_GAINS.kp), ki: n(p.ki, DEFAULT_GAINS.ki), kd: n(p.kd, DEFAULT_GAINS.kd) },
    payload: n(p.payload, DEFAULT_ARM.payload),
    target: n(p.target, INITIAL_TARGET_DEG),
  };
}

function GainChips({ run }: { run: SavedRun }) {
  const { gains } = runInputs(run);
  return (
    <span className="flex gap-2 font-mono">
      <span style={{ color: COLORS.p }}>Kp {gains.kp}</span>
      <span style={{ color: COLORS.i }}>Ki {gains.ki}</span>
      <span style={{ color: COLORS.d }}>Kd {gains.kd}</span>
    </span>
  );
}

/** The PID arm simulator. Default export so the registry can lazy-load it. */
export default function PidArmSimulator({ viewer, savedRuns, initialRun }: SimulationProps) {
  const [initial] = useState(() => runInputs(initialRun));
  const [gains, setGains] = useState<PIDGains>(initial.gains);
  const [payload, setPayload] = useState(initial.payload);
  const [speed, setSpeed] = useState<number>(1);
  const [running, setRunning] = useState(true);

  const arm = useMemo(() => ({ ...DEFAULT_ARM, payload }), [payload]);
  const motor = DEFAULT_MOTOR;

  const { frame, history, setTargetDeg, kick, reset } = useArmSimulation({
    gains,
    arm,
    motor,
    dt: SIM_DT,
    speed,
    running,
    initialAngleDeg: INITIAL_ANGLE_DEG,
    initialTargetDeg: initial.target,
  });

  const metrics = stepMetrics(frame);
  const insight = explain(frame, gains, metrics);
  const angleDeg = radToDeg(frame.arm.angle);
  const targetDeg = radToDeg(frame.setpoint);
  const activePreset = PRESETS.find(
    (p) => p.gains.kp === gains.kp && p.gains.ki === gains.ki && p.gains.kd === gains.kd,
  );

  const setGain = (key: keyof PIDGains) => (v: number) => setGains((g) => ({ ...g, [key]: v }));

  /** Replay a saved run: apply its inputs and restart the arm from hanging down. */
  const loadRun = (run: SavedRun) => {
    const r = runInputs(run);
    setGains(r.gains);
    setPayload(r.payload);
    setTargetDeg(r.target);
    reset();
    setRunning(true);
  };

  const insightStyle = {
    info: { box: "border-[#bfdbfe] bg-[#eff6ff]", dot: "bg-term-p" },
    good: { box: "border-[#a7f3d0] bg-[#ecfdf5]", dot: "bg-target" },
    warn: { box: "border-[#fde68a] bg-[#fffbeb]", dot: "bg-term-d" },
  }[insight.tone];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* Left: the arm and its response */}
      <div className="space-y-5">
        <Panel
          title="Arm"
          right={
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setRunning((r) => !r)} aria-pressed={!running}>
                {running ? "Pause" : "Play"}
              </Button>
              <Button size="sm" variant="secondary" onClick={reset}>
                Reset
              </Button>
            </div>
          }
        >
          <ArmVisualizer
            angle={angleDeg}
            target={targetDeg}
            torque={frame.torque}
            maxTorque={motor.maxTorque}
            payload={payload}
            onTargetChange={setTargetDeg}
          />

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Label>Target</Label>
            {QUICK_TARGETS.map((d) => (
              <Button
                key={d}
                size="sm"
                variant={Math.round(targetDeg) === d ? "selected" : "secondary"}
                onClick={() => setTargetDeg(d)}
                className="min-w-11 font-mono"
              >
                {d}°
              </Button>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
            <Label>Disturb</Label>
            <Button size="sm" variant="secondary" onClick={() => kick(-1)} title="Knock the arm downward">
              ↓ Kick
            </Button>
            <Button size="sm" variant="secondary" onClick={() => kick(1)} title="Knock the arm upward">
              ↑ Kick
            </Button>
          </div>

          <div className="mt-5 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
            <label className="block">
              <div className="mb-2 flex justify-between">
                <Label>Payload at tip</Label>
                <span className="font-mono text-xs text-ink">{payload.toFixed(2)} kg</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={payload}
                onChange={(e) => setPayload(Number(e.target.value))}
                className="w-full"
                style={{ accentColor: COLORS.gravity }}
              />
              <span className="mt-1 block text-xs text-faint">Heavier load = more gravity for Ki to fight.</span>
            </label>
            <div>
              <div className="mb-2">
                <Label>Playback speed</Label>
              </div>
              <div className="inline-flex rounded-[var(--radius-control)] bg-surface p-0.5 ring-1 ring-line" role="group">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    aria-pressed={speed === s}
                    className={`rounded-[5px] px-3 py-1 font-mono text-xs transition-colors ${
                      speed === s ? "bg-white text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink"
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <span className="mt-1 block text-xs text-faint">Slow it down to watch each term work.</span>
            </div>
          </div>
        </Panel>

        <Panel title="Response" right={<span className="font-mono text-xs text-faint">last 10 s</span>}>
          <ResponseChart data={history} maxTorque={motor.maxTorque} />
        </Panel>
      </div>

      {/* Right: tuning and explanations */}
      <div className="space-y-5">
        <div className={`rounded-[var(--radius-card)] border p-4 sm:p-5 ${insightStyle.box}`} aria-live="polite">
          <div className="flex items-center gap-2 font-medium text-ink">
            <span className={`size-2 rounded-full ${insightStyle.dot}`} />
            {insight.title}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-body">{insight.body}</p>
        </div>

        <Panel title="Tune the controller">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={activePreset?.id === p.id ? "selected" : "secondary"}
                onClick={() => setGains(p.gains)}
                title={p.description}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <p className="mt-2 min-h-5 text-xs text-muted">{activePreset ? activePreset.description : "Custom gains"}</p>

          <div className="mt-5 space-y-6">
            <GainSlider
              symbol="Kp"
              name="Proportional"
              hint="Pushes harder the further the arm is from the target. More Kp = faster, but too much overshoots."
              color={COLORS.p}
              value={gains.kp}
              {...GAIN_LIMITS.kp}
              contribution={frame.torque.p}
              onChange={setGain("kp")}
            />
            <GainSlider
              symbol="Ki"
              name="Integral"
              hint="Adds up error over time and keeps pushing until it's zero. This is what beats gravity's steady pull."
              color={COLORS.i}
              value={gains.ki}
              {...GAIN_LIMITS.ki}
              contribution={frame.torque.i}
              onChange={setGain("ki")}
            />
            <GainSlider
              symbol="Kd"
              name="Derivative"
              hint="Brakes against how fast the arm is moving. More Kd = less overshoot and wobble, but too much feels sluggish."
              color={COLORS.d}
              value={gains.kd}
              {...GAIN_LIMITS.kd}
              contribution={frame.torque.d}
              onChange={setGain("kd")}
            />
          </div>
        </Panel>

        <Panel title="Torque right now" right={<span className="font-mono text-xs text-faint">N·m</span>}>
          <TorqueBars torque={frame.torque} maxTorque={motor.maxTorque} />
          <p className="mt-3 text-xs text-muted">
            Motor = P + I + D, limited to ±{motor.maxTorque} N·m. When the arm holds still, Motor exactly cancels Gravity.
          </p>
        </Panel>

        <Panel title="Step response">
          <MetricsPanel metrics={metrics} />
        </Panel>

        <Panel
          title="Saved runs"
          right={viewer && <span className="max-w-48 truncate text-xs text-faint">{viewer.email}</span>}
        >
          <SavedRunsPanel
            slug="pid-arm"
            viewer={viewer}
            initialRuns={savedRuns}
            snapshot={() => {
              const target = Math.round(targetDeg);
              const m = measureStep(gains, arm, target);
              return {
                params: { ...gains, payload, target },
                results: { riseTime: m.riseTime, overshoot: m.overshoot, settlingTime: m.settlingTime, error: m.error },
              };
            }}
            suggestName={() => activePreset?.label ?? `Kp ${gains.kp} · Ki ${gains.ki} · Kd ${gains.kd}`}
            onLoad={loadRun}
            renderSummary={(run) => <GainChips run={run} />}
          />
        </Panel>
      </div>
    </div>
  );
}

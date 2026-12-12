import { Eyebrow, Section, SplitHeading } from "@/components/ui/layout";
import { SIM_DT } from "@/simulations/pid-arm/config";

const POINTS = [
  {
    n: "01",
    title: "The problem",
    body: "An arm on a motor wants to fall. Gravity pulls hardest when the arm is level, and every bit of payload makes it pull harder.",
  },
  {
    n: "02",
    title: "The controller",
    body: "A PID controller measures the gap between where the arm is and where it should be, and turns that gap into motor torque, a hundred times a second.",
  },
  {
    n: "03",
    title: "What you do",
    body: "Change the three gains and watch how fast the arm rises, how far it overshoots, and how long it takes to settle. Then break it on purpose.",
  },
];

const STATS = [
  { value: `${Math.round(1 / SIM_DT)} Hz`, label: "physics update rate" },
  { value: "3", label: "gains to tune: Kp, Ki, Kd" },
  { value: "5", label: "presets from sluggish to unstable" },
  { value: "0", label: "installs or accounts needed" },
];

export default function ProjectBreakdown() {
  return (
    <Section id="about" className="border-t border-line">
      <div className="max-w-3xl">
        <Eyebrow>What this project is for</Eyebrow>
        <SplitHeading
          lead="Control theory is easier to feel than to read."
          rest="This project turns the equations behind a PID loop into something you can push, drag and break."
        />
      </div>

      <div className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line md:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.n} className="bg-white p-6 sm:p-8">
            <div className="font-mono text-xs text-accent">{p.n}</div>
            <h3 className="mt-3 text-lg font-medium tracking-tight">{p.title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-body">{p.body}</p>
          </div>
        ))}
      </div>

      <dl className="mt-14 grid grid-cols-2 gap-y-10 border-t border-line pt-10 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="border-l border-line pl-5">
            <dt className="sr-only">{s.label}</dt>
            <dd className="text-display text-4xl text-ink sm:text-5xl">{s.value}</dd>
            <dd className="mt-2 text-sm text-muted">{s.label}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

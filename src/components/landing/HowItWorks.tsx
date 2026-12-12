import { Card, Eyebrow, Section, SplitHeading } from "@/components/ui/layout";
import MiniResponse from "@/simulations/pid-arm/components/MiniResponse";
import { stepResponse } from "@/simulations/pid-arm/responses";

/** The control loop, left to right; the last node feeds back to the first. */
const LOOP = [
  { label: "Target", sub: "where you want it" },
  { label: "Error", sub: "target − angle" },
  { label: "PID", sub: "P + I + D", accent: true },
  { label: "Motor", sub: "torque, clamped" },
  { label: "Arm", sub: "gravity + inertia" },
];

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="shrink-0 rotate-90 text-faint md:rotate-0" aria-hidden>
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function LoopDiagram() {
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
        {LOOP.map((n, i) => (
          <div key={n.label} className="flex flex-col items-center gap-3 md:flex-1 md:flex-row">
            <div
              className={`w-full rounded-lg px-4 py-3 text-center ring-1 ${
                n.accent ? "bg-ink text-white ring-ink" : "bg-surface text-ink ring-line"
              }`}
            >
              <div className="text-sm font-medium">{n.label}</div>
              <div className={`font-mono text-[11px] ${n.accent ? "text-white/60" : "text-muted"}`}>{n.sub}</div>
            </div>
            {i < LOOP.length - 1 && <Chevron />}
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3 text-xs text-muted">
        <svg width="28" height="12" viewBox="0 0 28 12" aria-hidden>
          <path d="M26 2v4H3M6 3 3 6l3 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        The measured angle feeds back into the error every step, closing the loop.
      </div>
    </Card>
  );
}

export default function HowItWorks() {
  // Real simulation runs, computed on the server at build time.
  const pOnly = stepResponse({ kp: 8, ki: 0, kd: 0.4 });
  const pi = stepResponse({ kp: 12, ki: 10, kd: 0.08 });
  const pid = stepResponse({ kp: 12, ki: 10, kd: 0.8 });

  const terms = [
    {
      key: "P",
      name: "Proportional",
      color: "var(--color-term-p)",
      lead: "Push in proportion to the error.",
      body: "Alone, it stalls short of the target, because once the error is small the push is too weak to beat gravity.",
      curve: pOnly,
      caption: "P only: settles about 12° low",
    },
    {
      key: "I",
      name: "Integral",
      color: "var(--color-term-i)",
      lead: "Remember the error that's left over.",
      body: "It keeps adding torque while any error remains, which removes the droop but lets the arm swing past the target.",
      curve: pi,
      ghost: pOnly,
      caption: "P + I: reaches the target, overshoots ~40°",
    },
    {
      key: "D",
      name: "Derivative",
      color: "var(--color-term-d)",
      lead: "Brake against speed.",
      body: "It resists fast motion, damping the swing so the arm arrives quickly and stops where it should.",
      curve: pid,
      ghost: pi,
      caption: "P + I + D: fast, small overshoot, no droop",
    },
  ];

  return (
    <Section id="how-it-works" tone="surface">
      <div className="max-w-3xl">
        <Eyebrow>How it works</Eyebrow>
        <SplitHeading
          lead="One loop, three terms."
          rest="Each term fixes a problem the others leave behind. The charts below are real runs of the simulator."
        />
      </div>

      <div className="mt-12">
        <LoopDiagram />
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {terms.map((t) => (
          <Card key={t.key} className="flex flex-col overflow-hidden transition-shadow hover:shadow-float">
            <div className="p-6">
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold" style={{ color: t.color }}>
                  K{t.key.toLowerCase()}
                </span>
                <span className="text-sm text-muted">{t.name}</span>
              </div>
              <SplitHeading as="h3" size="card" lead={t.lead} className="mt-3" />
              <p className="mt-2 text-[15px] leading-relaxed text-body">{t.body}</p>
            </div>
            <div className="mt-auto border-t border-line bg-surface/60 px-4 pt-3 pb-4">
              <MiniResponse curve={t.curve} ghost={t.ghost} color={t.color} label={t.caption} />
              <div className="mt-1 font-mono text-[11px] text-muted">{t.caption}</div>
            </div>
          </Card>
        ))}
      </div>
    </Section>
  );
}

import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/layout";
import MiniResponse from "@/simulations/pid-arm/components/MiniResponse";
import { stepResponse } from "@/simulations/pid-arm/responses";
import { SIMULATIONS } from "@/simulations/registry";
import type { SimulationEntry } from "@/simulations/types";

function SimulationCard({ sim }: { sim: SimulationEntry }) {
  // Thumbnail: a real tuned step response. Swap per simulation when more exist.
  const curve = stepResponse({ kp: 12, ki: 10, kd: 0.8 });
  return (
    <Card className="group grid overflow-hidden transition-shadow hover:shadow-float md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col p-6 sm:p-8">
        <div className="text-xs font-medium uppercase tracking-wider text-accent">{sim.category}</div>
        <h3 className="text-title mt-3 text-2xl sm:text-[1.75rem]">{sim.title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-body">{sim.tagline}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {sim.concepts.map((c) => (
            <li key={c} className="rounded-full bg-surface px-2.5 py-1 text-xs text-body ring-1 ring-line">
              {c}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row md:mt-auto md:pt-8">
          <ButtonLink href={`/simulations/${sim.slug}`} size="lg" arrow className="w-full sm:w-auto">
            Run simulation
          </ButtonLink>
        </div>
      </div>
      <div className="wash relative flex items-center border-t border-line p-6 md:border-t-0 md:border-l">
        <div className="w-full rounded-lg bg-white/90 p-3 shadow-card ring-1 ring-line backdrop-blur transition-transform duration-300 group-hover:-translate-y-1">
          <div className="mb-1 flex gap-2 font-mono text-[10px] text-muted">
            {sim.highlights.map((h) => (
              <span key={h} className="rounded bg-surface px-1.5 py-0.5">
                {h}
              </span>
            ))}
          </div>
          <MiniResponse curve={curve} color="var(--color-ink)" label={`${sim.title} step response`} />
        </div>
      </div>
    </Card>
  );
}

/** Lists every registered simulation. New registry entries appear here automatically. */
export default function SimulationCatalog() {
  return (
    <div className="grid gap-6">
      {SIMULATIONS.map((sim) => (
        <SimulationCard key={sim.slug} sim={sim} />
      ))}
      <div className="rounded-[var(--radius-card)] border border-dashed border-line-strong p-6 text-center text-sm text-muted">
        More simulations are on the way.
      </div>
    </div>
  );
}

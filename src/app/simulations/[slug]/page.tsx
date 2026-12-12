import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/layout";
import { listRuns, getRun } from "@/server/runs";
import { getSessionUser } from "@/server/session";
import { getSimulation, SIMULATIONS } from "@/simulations/registry";

type Params = Promise<{ slug: string }>;

// Pre-render one page per registered simulation; anything else is a 404.
export function generateStaticParams() {
  return SIMULATIONS.map((s) => ({ slug: s.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const sim = getSimulation((await params).slug);
  return sim ? { title: sim.title, description: sim.tagline } : {};
}

export default async function SimulationPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ run?: string }>;
}) {
  const sim = getSimulation((await params).slug);
  if (!sim) notFound();
  const { default: Simulator } = await sim.load();

  // Saved runs only exist for logged-in users; everyone else gets an empty list.
  const user = await getSessionUser();
  const savedRuns = user ? await listRuns(user.id, sim.slug) : [];
  const runId = Number((await searchParams).run);
  const requested = user && Number.isInteger(runId) ? await getRun(user.id, runId) : null;
  const initialRun = requested?.slug === sim.slug ? requested : null;

  return (
    <>
      <div className="guides border-b border-line">
        <Container className="relative py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm text-muted">
            <Link href="/simulations" className="hover:text-ink">
              Simulations
            </Link>
            <span aria-hidden>/</span>
            <span className="text-ink">{sim.title}</span>
          </nav>
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              <div className="text-xs font-medium uppercase tracking-wider text-accent">{sim.category}</div>
              <h1 className="text-display mt-2 text-4xl sm:text-5xl">{sim.title}</h1>
              <p className="mt-4 text-[17px] leading-relaxed text-muted">{sim.description}</p>
            </div>
            <ul className="flex flex-wrap gap-2 lg:max-w-sm lg:justify-end">
              {sim.concepts.map((c) => (
                <li key={c} className="rounded-full bg-surface px-2.5 py-1 text-xs text-body ring-1 ring-line">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </div>
      <div className="guides bg-surface">
        <Container className="relative py-8 sm:py-10">
          <Simulator
            key={initialRun?.id ?? "default"}
            viewer={user ? { email: user.email } : null}
            savedRuns={savedRuns}
            initialRun={initialRun}
          />
        </Container>
      </div>
    </>
  );
}

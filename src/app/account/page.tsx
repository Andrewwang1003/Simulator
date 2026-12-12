import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import DeleteRunButton from "@/components/runs/DeleteRunButton";
import { ButtonLink } from "@/components/ui/Button";
import { Card, Container } from "@/components/ui/layout";
import { listRuns } from "@/server/runs";
import { getSessionUser } from "@/server/session";
import { getSimulation } from "@/simulations/registry";
import type { RunValues } from "@/simulations/types";

export const metadata: Metadata = { title: "My saved runs" };

const dateFmt = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

const LABELS: Record<string, string> = {
  kp: "Kp",
  ki: "Ki",
  kd: "Kd",
  payload: "Payload kg",
  target: "Target °",
  riseTime: "Rise s",
  overshoot: "Overshoot °",
  settlingTime: "Settle s",
  error: "Error °",
};

function Values({ values }: { values: RunValues }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs">
      {Object.entries(values).map(([k, v]) => (
        <span key={k}>
          <span className="text-faint">{LABELS[k] ?? k}</span>{" "}
          <span className="text-ink">{v === null ? "–" : Number(v.toFixed(2))}</span>
        </span>
      ))}
    </span>
  );
}

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");
  const runs = await listRuns(user.id);

  // Group by simulation so new simulations get their own section automatically.
  const groups = new Map<string, typeof runs>();
  for (const r of runs) groups.set(r.slug, [...(groups.get(r.slug) ?? []), r]);

  return (
    <div className="guides">
      <Container className="relative py-12 sm:py-16">
        <p className="mb-3 text-sm font-medium text-accent">{user.email}</p>
        <h1 className="text-display text-4xl sm:text-5xl">
          <span className="text-ink">My saved runs.</span>{" "}
          <span className="text-muted">Open one to replay it in the simulator.</span>
        </h1>

        {runs.length === 0 ? (
          <Card className="mt-10 p-8 text-center">
            <p className="text-body">You haven&apos;t saved any runs yet.</p>
            <ButtonLink href="/simulations/pid-arm" arrow className="mt-4">
              Run the simulation
            </ButtonLink>
          </Card>
        ) : (
          [...groups].map(([slug, items]) => {
            const sim = getSimulation(slug);
            return (
              <section key={slug} className="mt-10">
                <div className="mb-3 flex items-baseline justify-between">
                  <h2 className="text-title text-2xl">{sim?.title ?? slug}</h2>
                  <span className="text-sm text-muted">{items.length} saved</span>
                </div>
                <Card className="divide-y divide-line overflow-hidden">
                  {items.map((run) => (
                    <div key={run.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <span className="font-medium text-ink">{run.name}</span>
                          <span className="text-xs text-faint">{dateFmt.format(new Date(run.createdAt))}</span>
                        </div>
                        <div className="mt-2 space-y-1">
                          <Values values={run.params} />
                          <Values values={run.results} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {sim && (
                          <ButtonLink href={`/simulations/${slug}?run=${run.id}`} size="sm" arrow>
                            Open
                          </ButtonLink>
                        )}
                        <DeleteRunButton id={run.id} name={run.name} />
                      </div>
                    </div>
                  ))}
                </Card>
              </section>
            );
          })
        )}

        <p className="mt-10 text-sm text-muted">
          Passwords are stored as salted, peppered scrypt hashes, never in plain text.{" "}
          <Link href="/" className="text-accent hover:text-accent-strong">
            Back to home
          </Link>
        </p>
      </Container>
    </div>
  );
}

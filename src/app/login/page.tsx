import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/components/auth/AuthForm";
import { Card, Container } from "@/components/ui/layout";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Log in" };

function safeNext(value: string | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/simulations/pid-arm";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string }>;
}) {
  const { next: rawNext, mode } = await searchParams;
  const next = safeNext(rawNext);
  if (await getViewer()) redirect(next);

  return (
    <div className="guides relative overflow-hidden">
      <div className="wash pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <Container className="relative grid gap-12 py-16 sm:py-24 lg:grid-cols-[1fr_28rem] lg:items-center">
        <div className="max-w-lg">
          <p className="mb-4 text-sm font-medium text-accent">Your account</p>
          <h1 className="text-display text-4xl sm:text-5xl">
            <span className="text-ink">Keep your best tunes.</span>{" "}
            <span className="text-muted">Log in to save runs with their Kp, Ki and Kd, then reopen them any time.</span>
          </h1>
          <ul className="mt-8 space-y-3 text-[15px] text-body">
            {[
              "Save a run's gains, payload and target, plus how it performed",
              "Reload any saved run straight into the simulator",
              "No account needed to experiment; saving is optional",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <svg width="18" height="18" viewBox="0 0 18 18" className="mt-0.5 shrink-0 text-target" aria-hidden>
                  <path d="M4 9.5 7.5 13 14 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <Card className="p-6 shadow-float sm:p-8">
          <AuthForm next={next} initialMode={mode === "signup" ? "signup" : "login"} />
        </Card>
      </Container>
    </div>
  );
}

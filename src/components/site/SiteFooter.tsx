import Link from "next/link";
import { Container } from "@/components/ui/layout";
import { NAV_LINKS, SITE_NAME } from "@/lib/site";
import { SIMULATIONS } from "@/simulations/registry";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <Container className="grid gap-10 py-14 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <div className="text-[15px] font-semibold text-ink">{SITE_NAME}</div>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Interactive control-systems simulations that run entirely in your browser.
          </p>
        </div>
        <div>
          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-faint">Site</div>
          <ul className="space-y-2 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-body hover:text-ink">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-faint">Simulations</div>
          <ul className="space-y-2 text-sm">
            {SIMULATIONS.map((s) => (
              <li key={s.slug}>
                <Link href={`/simulations/${s.slug}`} className="text-body hover:text-ink">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}

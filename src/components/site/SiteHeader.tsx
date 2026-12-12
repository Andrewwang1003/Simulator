"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/layout";
import { NAV_LINKS, SITE_NAME } from "@/lib/site";
import { logout } from "@/server/actions/auth";
import type { Viewer } from "@/simulations/types";

/** Small mark: a pivot and an arm, drawn in the controller colours. */
function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <circle cx="6" cy="16" r="4" fill="var(--color-ink)" />
      <path d="M6 16 18 6" stroke="var(--color-term-p)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="18" cy="6" r="2.5" fill="var(--color-term-i)" />
    </svg>
  );
}

function AccountMenu({ viewer }: { viewer: Viewer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-10 items-center gap-2 rounded-[var(--radius-control)] border border-line px-2.5 text-sm text-ink hover:bg-surface"
      >
        <span className="grid size-6 place-items-center rounded-full bg-ink text-[11px] font-medium text-white uppercase">
          {viewer.email[0]}
        </span>
        <span className="max-w-40 truncate">{viewer.email}</span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 overflow-hidden rounded-[var(--radius-card)] border border-line bg-white py-1 text-sm shadow-float"
        >
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)} className="block px-4 py-2 text-ink hover:bg-surface">
            My saved runs
          </Link>
          <form action={logout}>
            <button role="menuitem" type="submit" className="block w-full px-4 py-2 text-left text-body hover:bg-surface">
              Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function SiteHeader({ viewer }: { viewer: Viewer | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/80 backdrop-blur-md">
      <Container className="flex h-16 items-center gap-8">
        <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ink">
          <Logo />
          {SITE_NAME}
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm transition-colors hover:text-ink ${pathname === l.href ? "text-ink" : "text-body"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {viewer ? (
            <AccountMenu viewer={viewer} />
          ) : (
            <ButtonLink href={`/login?next=${encodeURIComponent(pathname || "/")}`} variant="secondary" size="md">
              Log in
            </ButtonLink>
          )}
          <ButtonLink href="/simulations/pid-arm" size="md" arrow>
            Run simulation
          </ButtonLink>
        </div>

        <button
          type="button"
          className="ml-auto grid size-10 place-items-center rounded-[var(--radius-control)] border border-line text-ink md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            {open ? (
              <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            ) : (
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </Container>

      {open && (
        <div className="border-t border-line bg-white md:hidden">
          <Container className="flex flex-col py-3">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-line py-3 text-[15px] text-ink last:border-0"
              >
                {l.label}
              </Link>
            ))}
            {viewer ? (
              <>
                <Link href="/account" onClick={() => setOpen(false)} className="border-b border-line py-3 text-[15px] text-ink">
                  My saved runs
                </Link>
                <form action={logout} className="border-b border-line">
                  <button type="submit" className="w-full py-3 text-left text-[15px] text-body">
                    Log out <span className="text-faint">({viewer.email})</span>
                  </button>
                </form>
              </>
            ) : (
              <ButtonLink
                href={`/login?next=${encodeURIComponent(pathname || "/")}`}
                variant="secondary"
                size="lg"
                className="mt-3 w-full"
                onClick={() => setOpen(false)}
              >
                Log in
              </ButtonLink>
            )}
            <ButtonLink href="/simulations/pid-arm" size="lg" arrow className="mt-3 w-full" onClick={() => setOpen(false)}>
              Run simulation
            </ButtonLink>
          </Container>
        </div>
      )}
    </header>
  );
}

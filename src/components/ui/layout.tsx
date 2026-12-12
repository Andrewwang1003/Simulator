import type { ReactNode } from "react";

/** Content column: 1232px max, 16px gutters on mobile, 24px from sm up. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[77rem] px-4 sm:px-6 ${className}`}>{children}</div>;
}

/** Full-width band. Bands alternate white / surface and are separated by hairlines. */
export function Section({
  id,
  tone = "canvas",
  children,
  className = "",
}: {
  id?: string;
  tone?: "canvas" | "surface" | "ink";
  children: ReactNode;
  className?: string;
}) {
  const toneClass = {
    canvas: "bg-canvas",
    surface: "bg-surface border-y border-line",
    ink: "bg-ink text-white",
  }[tone];
  return (
    <section id={id} className={`${tone === "ink" ? "" : "guides"} scroll-mt-16 py-20 md:py-28 ${toneClass} ${className}`}>
      <Container className="relative">{children}</Container>
    </section>
  );
}

/** Small label above a heading. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`mb-4 inline-flex items-center gap-2 text-sm font-medium text-accent ${className}`}>{children}</p>
  );
}

/**
 * Two-tone heading: the lead sentence in ink, the continuation in muted grey,
 * at the same size, so one heading carries both the claim and the detail.
 */
export function SplitHeading({
  lead,
  rest,
  as: Tag = "h2",
  size = "section",
  className = "",
}: {
  lead: ReactNode;
  rest?: ReactNode;
  as?: "h1" | "h2" | "h3";
  size?: "hero" | "section" | "card";
  className?: string;
}) {
  const sizeClass = {
    hero: "text-display text-[2.5rem] sm:text-5xl lg:text-[3.5rem]",
    section: "text-title text-[1.75rem] sm:text-[2rem] lg:text-[2.25rem]",
    card: "text-title text-xl sm:text-[1.375rem]",
  }[size];
  return (
    <Tag className={`${sizeClass} ${className}`}>
      <span className="text-ink">{lead}</span>
      {rest && <span className="text-muted"> {rest}</span>}
    </Tag>
  );
}

/** Rounded white panel with a hairline border and soft shadow. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[var(--radius-card)] border border-line bg-white shadow-card ${className}`}>
      {children}
    </div>
  );
}

/** Fake window chrome (three dots + address pill) for presenting the product as a real app. */
export function BrowserFrame({
  url,
  children,
  className = "",
}: {
  url: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-float ${className}`}>
      <div className="flex items-center gap-3 border-b border-line bg-surface/80 px-3 py-2">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </div>
        <div className="mx-auto max-w-xs flex-1 truncate rounded-full bg-white px-3 py-0.5 text-center font-mono text-[11px] text-faint ring-1 ring-line">
          {url}
        </div>
        <div className="w-10" aria-hidden />
      </div>
      {children}
    </div>
  );
}

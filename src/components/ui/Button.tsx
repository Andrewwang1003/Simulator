import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "inverse" | "selected";
type Size = "sm" | "md" | "lg";

const base =
  "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] font-medium transition-[background-color,border-color,color,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-white hover:bg-[#1d3047] shadow-[0_1px_2px_rgb(0_0_0/0.12)]",
  secondary: "border border-line-strong bg-white text-ink hover:border-ink/40 hover:bg-surface",
  ghost: "text-accent hover:text-accent-strong",
  inverse: "bg-white text-ink hover:bg-white/90",
  selected: "border border-ink bg-ink text-white",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

/** Chevron that grows a stem on hover, turning into an arrow. */
export function HoverArrow() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="mt-px shrink-0 overflow-visible">
      <path
        d="M1 5h7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
      />
      <path
        d="M4 1.5 7.5 5 4 8.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-transform duration-150 group-hover:translate-x-[2px]"
      />
    </svg>
  );
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  /** Show the animated arrow after the label. */
  arrow?: boolean;
  className?: string;
  children: ReactNode;
}

export function buttonClass({ variant = "primary", size = "md", className = "" }: Omit<CommonProps, "children" | "arrow">) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

export function Button({
  variant,
  size,
  arrow,
  className,
  children,
  ...rest
}: CommonProps & Omit<ComponentProps<"button">, keyof CommonProps>) {
  return (
    <button type="button" className={buttonClass({ variant, size, className })} {...rest}>
      {children}
      {arrow && <HoverArrow />}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  arrow,
  className,
  children,
  ...rest
}: CommonProps & Omit<ComponentProps<typeof Link>, keyof CommonProps>) {
  return (
    <Link className={buttonClass({ variant, size, className })} {...rest}>
      {children}
      {arrow && <HoverArrow />}
    </Link>
  );
}

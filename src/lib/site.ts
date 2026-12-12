export const SITE_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "PID Arm Simulator";

export const NAV_LINKS = [
  { href: "/#about", label: "Overview" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/simulations", label: "Simulations" },
] as const;

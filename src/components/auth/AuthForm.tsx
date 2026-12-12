"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { buttonClass, HoverArrow } from "@/components/ui/Button";
import { authenticate } from "@/server/actions/auth";

type Mode = "login" | "signup";

const inputClass =
  "h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-[15px] text-ink shadow-[inset_0_1px_1px_rgb(16_24_40/0.04)] transition-colors placeholder:text-faint focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent-soft aria-[invalid=true]:border-gravity";

export default function AuthForm({ next, initialMode = "login" }: { next: string; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [state, action, pending] = useActionState(authenticate, undefined);
  const signup = mode === "signup";

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 rounded-[var(--radius-control)] bg-surface p-1 ring-1 ring-line" role="tablist">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-[5px] py-2 text-sm font-medium transition-colors ${
              mode === m ? "bg-white text-ink shadow-card ring-1 ring-line" : "text-muted hover:text-ink"
            }`}
          >
            {m === "login" ? "Log in" : "Create account"}
          </button>
        ))}
      </div>

      <form action={action} className="space-y-4" noValidate>
        <input type="hidden" name="mode" value={mode} />
        <input type="hidden" name="next" value={next} />

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state?.email}
            aria-invalid={!!state?.fieldErrors?.email}
            aria-describedby={state?.fieldErrors?.email ? "email-error" : undefined}
            className={inputClass}
          />
          {state?.fieldErrors?.email && (
            <p id="email-error" className="mt-1.5 text-xs text-gravity">
              {state.fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            // Lets password managers like Bitwarden autofill or generate a password.
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={signup ? 8 : undefined}
            aria-invalid={!!state?.fieldErrors?.password}
            aria-describedby="password-help"
            className={inputClass}
          />
          <p id="password-help" className={`mt-1.5 text-xs ${state?.fieldErrors?.password ? "text-gravity" : "text-faint"}`}>
            {state?.fieldErrors?.password ?? (signup ? "At least 8 characters. A password manager can generate one." : " ")}
          </p>
        </div>

        {state?.error && (
          <p role="alert" className="rounded-[var(--radius-control)] border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#9f1239]">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className={buttonClass({ size: "lg", className: "w-full" })}>
          {pending ? "Please wait…" : signup ? "Create account" : "Log in"}
          {!pending && <HoverArrow />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Just want to experiment?{" "}
        <Link href="/simulations/pid-arm" className="font-medium text-accent hover:text-accent-strong">
          Run the simulation without an account
        </Link>
      </p>
    </div>
  );
}

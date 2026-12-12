"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { buttonClass, HoverArrow } from "@/components/ui/Button";
import { authenticate } from "@/server/actions/auth";

type Mode = "login" | "signup";

const inputClass =
  "h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-white px-3 text-[15px] text-ink shadow-[inset_0_1px_1px_rgb(16_24_40/0.04)] transition-colors placeholder:text-faint focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent-soft aria-[invalid=true]:border-gravity";

export default function AuthForm({
  next,
  initialMode = "login",
  googleEnabled = false,
  googleError,
}: {
  next: string;
  initialMode?: Mode;
  /** Show "Continue with Google" (only when the server has a Google OAuth client). */
  googleEnabled?: boolean;
  /** Why the last Google sign-in failed, already phrased for the user. */
  googleError?: string;
}) {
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

      {googleEnabled && (
        <>
          {/* A plain link, not <Link>: this leaves the app for Google and must never be prefetched. */}
          <a
            href={`/auth/google?next=${encodeURIComponent(next)}`}
            className={buttonClass({ variant: "secondary", size: "lg", className: "w-full" })}
          >
            <GoogleMark />
            Continue with Google
          </a>
          {googleError && (
            <p role="alert" className="mt-3 rounded-[var(--radius-control)] border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#9f1239]">
              {googleError}
            </p>
          )}
          <div className="my-5 flex items-center gap-3 text-xs text-faint" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            or with email
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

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

/** Google's "G" mark, as its sign-in branding guidelines ask for on this button. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

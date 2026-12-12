import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import {
  finishGoogleLogin,
  GoogleLoginError,
  type GoogleLoginReason,
  OAUTH_COOKIE,
  OAUTH_COOKIE_PATH,
  parsePending,
} from "@/server/google";
import { createSession } from "@/server/session";
import { findOrCreateGoogleUser } from "@/server/users";

/** GET /auth/google/callback?code&state: Google sends the browser back here. */
export async function GET(request: NextRequest) {
  const store = await cookies();
  const pending = parsePending(store.get(OAUTH_COOKIE)?.value);
  // One use only, whatever happens next.
  store.delete({ name: OAUTH_COOKIE, path: OAUTH_COOKIE_PATH });
  const next = pending?.next ?? "/simulations/pid-arm";

  let failure: GoogleLoginReason | null = null;
  try {
    if (!pending) throw new GoogleLoginError("expired");
    const identity = await finishGoogleLogin(request.nextUrl.origin, pending, request.nextUrl.searchParams);
    await createSession(await findOrCreateGoogleUser(identity));
  } catch (err) {
    // Misconfiguration, Google or database trouble: log the details, show a calm message.
    if (!(err instanceof GoogleLoginError)) console.error("[google]", err);
    failure = err instanceof GoogleLoginError ? err.reason : "unavailable";
  }
  redirect(failure ? `/login?error=google-${failure}&next=${encodeURIComponent(next)}` : next);
}

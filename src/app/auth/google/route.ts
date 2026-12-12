import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { IS_PRODUCTION } from "@/server/env";
import { GoogleLoginError, OAUTH_COOKIE, OAUTH_COOKIE_PATH, OAUTH_TTL_S, startGoogleLogin } from "@/server/google";

/** Only allow redirects back into this site. */
function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/simulations/pid-arm";
}

/** GET /auth/google?next=/somewhere: send the browser to Google's account chooser. */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  let url: string | null = null;
  try {
    const started = startGoogleLogin(request.nextUrl.origin, next);
    (await cookies()).set(OAUTH_COOKIE, JSON.stringify(started.pending), {
      httpOnly: true,
      secure: IS_PRODUCTION,
      // Lax still sends it on Google's top-level redirect back to the callback.
      sameSite: "lax",
      path: OAUTH_COOKIE_PATH,
      maxAge: OAUTH_TTL_S,
    });
    url = started.url;
  } catch (err) {
    if (!(err instanceof GoogleLoginError)) console.error("[google]", err);
  }
  redirect(url ?? `/login?error=google-unavailable&next=${encodeURIComponent(next)}`);
}

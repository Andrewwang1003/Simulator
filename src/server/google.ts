import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getGoogleConfig } from "./env";

/**
 * "Sign in with Google" using the OAuth 2.0 authorization code flow with PKCE
 * (OpenID Connect). No library: two redirects and one HTTPS call.
 *
 * 1. startGoogleLogin(): random state, nonce and PKCE verifier, kept in a short-lived
 *    httpOnly cookie; the browser is sent to Google.
 * 2. Google redirects back to /auth/google/callback with ?code&state.
 * 3. finishGoogleLogin(): checks state, swaps the code (plus client secret and PKCE
 *    verifier) for an ID token directly with Google over TLS, and checks its claims.
 *
 * Because the ID token comes straight from Google's token endpoint over HTTPS,
 * authenticated with our client secret, its signature doesn't need separate
 * verification (Google's OpenID Connect docs say the same). Its claims are still
 * checked: issuer, audience, expiry, nonce and a verified email.
 */

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ISSUERS = new Set(["https://accounts.google.com", "accounts.google.com"]);

export const OAUTH_COOKIE = "pidsim_oauth";
export const OAUTH_COOKIE_PATH = "/auth/google";
export const OAUTH_TTL_S = 10 * 60;

/** What the oauth cookie holds between the two redirects. */
export interface OAuthPending {
  state: string;
  nonce: string;
  verifier: string;
  next: string;
}

export interface GoogleIdentity {
  sub: string;
  email: string;
}

/** Why a Google sign-in ended without logging in; the login page explains each one. */
export type GoogleLoginReason = "cancelled" | "expired" | "unverified" | "unavailable";

/** An expected failure, shown to the user as /login?error=google-<reason>. */
export class GoogleLoginError extends Error {
  constructor(readonly reason: GoogleLoginReason) {
    super(`Google sign-in: ${reason}`);
  }
}

const random = () => randomBytes(32).toString("base64url");

export function redirectUri(origin: string): string {
  return `${origin}/auth/google/callback`;
}

/** Builds Google's consent URL plus the values to remember in the oauth cookie. */
export function startGoogleLogin(origin: string, next: string): { url: string; pending: OAuthPending } {
  const config = getGoogleConfig();
  if (!config) throw new GoogleLoginError("unavailable");
  const pending: OAuthPending = { state: random(), nonce: random(), verifier: random(), next };
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: createHash("sha256").update(pending.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return { url: `${AUTH_URL}?${params}`, pending };
}

export function parsePending(raw: string | undefined): OAuthPending | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<OAuthPending>;
    if ([v.state, v.nonce, v.verifier, v.next].every((x) => typeof x === "string")) return v as OAuthPending;
  } catch {}
  return null;
}

/** Exchanges the code for an ID token and returns the verified Google identity. */
export async function finishGoogleLogin(
  origin: string,
  pending: OAuthPending,
  query: URLSearchParams,
): Promise<GoogleIdentity> {
  const config = getGoogleConfig();
  if (!config) throw new GoogleLoginError("unavailable");
  if (query.get("error")) throw new GoogleLoginError("cancelled");
  const code = query.get("code");
  if (!code || query.get("state") !== pending.state) {
    throw new GoogleLoginError("expired");
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: pending.verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google token exchange failed: ${res.status} ${await res.text()}`);
  const { id_token: idToken } = (await res.json()) as { id_token?: string };
  if (!idToken) throw new Error("Google token response had no id_token.");

  const claims = decodeJwtPayload(idToken);
  const now = Date.now() / 1000;
  if (!ISSUERS.has(String(claims.iss))) throw new Error("ID token has an unexpected issuer.");
  if (claims.aud !== config.clientId) throw new Error("ID token is for a different client.");
  if (typeof claims.exp !== "number" || claims.exp < now) throw new Error("ID token has expired.");
  if (claims.nonce !== pending.nonce) throw new Error("ID token nonce doesn't match.");
  if (typeof claims.sub !== "string" || typeof claims.email !== "string") {
    throw new Error("ID token is missing sub or email.");
  }
  if (claims.email_verified !== true) {
    throw new GoogleLoginError("unverified");
  }
  return { sub: claims.sub, email: claims.email.toLowerCase() };
}

function decodeJwtPayload(jwt: string): Record<string, unknown> {
  const part = jwt.split(".")[1];
  if (!part) throw new Error("Malformed ID token.");
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as Record<string, unknown>;
}

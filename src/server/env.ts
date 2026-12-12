import "server-only";
import path from "node:path";

/**
 * Server secrets come from the environment. In production they are injected by
 * Bitwarden Secrets Manager (`bws run -- next start`, see README), so they never
 * live in a file in this repo.
 */

const DEV_PEPPER = "dev-only-pepper--not-secret--replace-via-bitwarden";
let warned = false;

/**
 * The password "pepper": a server-wide secret mixed into every password hash.
 * The database stores only salted hashes; without the pepper (kept in Bitwarden,
 * never in the database) a stolen database can't be brute-forced offline.
 */
export function getPepper(): string {
  const value = process.env.PASSWORD_PEPPER;
  if (value) {
    if (value.length < 32) throw new Error("PASSWORD_PEPPER must be at least 32 characters.");
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "PASSWORD_PEPPER is not set. Store it in Bitwarden Secrets Manager and start the app with `npm run start:bws`.",
    );
  }
  if (!warned) {
    warned = true;
    console.warn(
      "[auth] PASSWORD_PEPPER is not set; using an insecure development pepper. " +
        "Run `npm run dev:bws` to load it from Bitwarden. Accounts created now will stop working once the real pepper is set.",
    );
  }
  return DEV_PEPPER;
}

/**
 * Google sign-in (OAuth client from Google Cloud console). Both values are needed;
 * when either is missing the "Continue with Google" button is hidden.
 * The client id is public, the secret is not: keep the master copy in Bitwarden.
 */
export function getGoogleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/**
 * Postgres connection string. On Vercel the Neon integration sets it (DATABASE_URL,
 * or POSTGRES_URL on some setups). When unset locally, PGlite is used instead.
 */
export const DATABASE_URL = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
/** True when running on Vercel, where PGlite can't work (read-only filesystem). */
export const ON_VERCEL = !!process.env.VERCEL;
/** Where the local PGlite database lives when DATABASE_URL is unset. */
export const PGLITE_DIR = process.env.PGLITE_DIR ?? path.join(process.cwd(), "data", "pglite");

export const IS_PRODUCTION = process.env.NODE_ENV === "production";

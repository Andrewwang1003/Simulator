import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDb, schema } from "./db";
import { IS_PRODUCTION } from "./env";

const { sessions, users } = schema;

const COOKIE = "pidsim_session";
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/** Only a hash of the token is stored, so a database leak can't be replayed as cookies. */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export interface SessionUser {
  id: number;
  email: string;
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  const db = await getDb();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });

  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // not readable from JavaScript
    secure: IS_PRODUCTION, // HTTPS only in production
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** The logged-in user for this request, or null. Memoised per request. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const db = await getDb();
    const [row] = await db
      .select({ id: users.id, email: users.email, expiresAt: sessions.expiresAt })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, hashToken(token)))
      .limit(1);
    if (!row || row.expiresAt < new Date()) return null;
    return { id: row.id, email: row.email };
  } catch (err) {
    // Database missing or down: treat as logged out so the simulator still works.
    console.error("[session]", err);
    return null;
  }
});

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await (await getDb()).delete(sessions).where(eq(sessions.id, hashToken(token)));
  store.delete(COOKIE);
}

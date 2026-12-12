import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import type { GoogleIdentity } from "./google";

const { sessions, users } = schema;

export async function findUserByEmail(email: string) {
  const db = await getDb();
  const [user] = await db
    .select({ id: users.id, email: users.email, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);
  return user;
}

export async function createUser(email: string, passwordHash: string): Promise<number> {
  const db = await getDb();
  const [row] = await db
    .insert(users)
    .values({ email: email.toLowerCase(), passwordHash })
    .returning({ id: users.id });
  return row.id;
}

/**
 * The account for a Google identity, created or linked if needed. Returns the user id.
 *
 * - Known Google account (matched by `sub`, which never changes): that user.
 * - Unknown, but an account with the same email exists: link Google to it. Google has
 *   verified that this person owns the email, which a password signup here never did.
 *   In case someone else registered the email first, every existing session of that
 *   account is ended.
 * - Otherwise: a new account with no password.
 */
export async function findOrCreateGoogleUser({ sub, email }: GoogleIdentity): Promise<number> {
  const db = await getDb();
  const [bySub] = await db.select({ id: users.id }).from(users).where(eq(users.googleSub, sub)).limit(1);
  if (bySub) return bySub.id;

  const existing = await findUserByEmail(email);
  if (existing) {
    await db.update(users).set({ googleSub: sub }).where(eq(users.id, existing.id));
    await db.delete(sessions).where(eq(sessions.userId, existing.id));
    return existing.id;
  }

  const [row] = await db.insert(users).values({ email, googleSub: sub }).returning({ id: users.id });
  return row.id;
}

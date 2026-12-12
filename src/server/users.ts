import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "./db";

const { users } = schema;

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

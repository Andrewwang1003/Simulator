import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import type { RunValues, SavedRun } from "@/simulations/types";
import { getDb, schema } from "./db";

const { simulationRuns: runs } = schema;

export const MAX_RUNS_PER_USER = 200;

type RunRow = typeof runs.$inferSelect;

function toRun(row: RunRow): SavedRun {
  return {
    id: row.id,
    slug: row.simulationSlug,
    name: row.name,
    params: row.params,
    results: row.results,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Every query is scoped to the user, so one account can never read another's runs. */
export async function listRuns(userId: number, slug?: string): Promise<SavedRun[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(runs)
    .where(slug ? and(eq(runs.userId, userId), eq(runs.simulationSlug, slug)) : eq(runs.userId, userId))
    .orderBy(desc(runs.createdAt), desc(runs.id));
  return rows.map(toRun);
}

export async function getRun(userId: number, id: number): Promise<SavedRun | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(runs)
    .where(and(eq(runs.userId, userId), eq(runs.id, id)))
    .limit(1);
  return row ? toRun(row) : null;
}

export async function countRuns(userId: number): Promise<number> {
  const db = await getDb();
  const [row] = await db.select({ n: count() }).from(runs).where(eq(runs.userId, userId));
  return row.n;
}

export async function insertRun(
  userId: number,
  run: { slug: string; name: string; params: RunValues; results: RunValues },
): Promise<SavedRun> {
  const db = await getDb();
  const [row] = await db
    .insert(runs)
    .values({ userId, simulationSlug: run.slug, name: run.name, params: run.params, results: run.results })
    .returning();
  return toRun(row);
}

/** Returns the deleted run's simulation slug, or null if it wasn't this user's. */
export async function deleteRun(userId: number, id: number): Promise<string | null> {
  const db = await getDb();
  const [row] = await db
    .delete(runs)
    .where(and(eq(runs.userId, userId), eq(runs.id, id)))
    .returning({ slug: runs.simulationSlug });
  return row?.slug ?? null;
}

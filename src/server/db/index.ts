import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { DATABASE_URL, ON_VERCEL, PGLITE_DIR } from "../env";
import * as schema from "./schema";

/**
 * PostgreSQL through Drizzle.
 * - DATABASE_URL set   -> a real Postgres server (node-postgres pool).
 * - DATABASE_URL unset -> PGlite: Postgres compiled to WASM, stored in data/pglite.
 *   No install needed, which keeps local development simple.
 * Both use the same schema and queries.
 *
 * Migrations: for Postgres they run once at build time (scripts/migrate.mjs via
 * `npm run build`, or `npm run db:migrate`). PGlite migrates itself on first use.
 */
export type Db = NodePgDatabase<typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");
const globalForDb = globalThis as unknown as { __pidSimDb?: Promise<Db> };

async function connect(): Promise<Db> {
  if (DATABASE_URL) {
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(DATABASE_URL, { schema });
  }
  if (ON_VERCEL) {
    throw new Error(
      "No database configured. In Vercel, open the project's Storage tab, connect a Neon Postgres database, then redeploy.",
    );
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  fs.mkdirSync(PGLITE_DIR, { recursive: true });
  const db = drizzle(new PGlite(PGLITE_DIR), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  // Same query-builder API as node-postgres; typed as one so callers don't branch.
  return db as unknown as Db;
}

/** Shared connection, created (and migrated) on first use. Cached across dev hot-reloads. */
export function getDb(): Promise<Db> {
  globalForDb.__pidSimDb ??= connect().catch((err) => {
    globalForDb.__pidSimDb = undefined;
    throw err;
  });
  return globalForDb.__pidSimDb;
}

export { schema };

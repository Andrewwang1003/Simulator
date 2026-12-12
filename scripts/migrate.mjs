// Applies the SQL migrations in /drizzle to the Postgres database.
// Runs automatically before `next build` (so every Vercel deploy migrates once),
// or by hand with `npm run db:migrate`.
//
// Prefers the direct (unpooled) connection that Neon provides, since schema
// changes are safer outside a connection pooler. With no database URL at all
// (local development on PGlite) it does nothing; PGlite migrates itself.
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

if (!url) {
  console.log("[migrate] no DATABASE_URL, skipping migrations (local PGlite migrates on first use).");
  process.exit(0);
}

const db = drizzle(url);
try {
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  console.log("[migrate] database is up to date.");
} finally {
  await db.$client.end();
}

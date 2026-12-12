import { defineConfig } from "drizzle-kit";

// `npm run db:generate` writes SQL migrations to /drizzle from the schema.
// The app applies them automatically on first connection.
// `npm run db:studio` needs DATABASE_URL (a real Postgres server).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});

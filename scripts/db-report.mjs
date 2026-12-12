// Prints which simulations were run, by whom, with which gains.
//   npm run db:report
// With DATABASE_URL set it reads that Postgres server; otherwise the local PGlite
// database in data/pglite. PGlite allows one process at a time, so stop
// `npm run dev` before running this against it.
import path from "node:path";

const SQL = `
  SELECT u.email                       AS "user",
         r.simulation_slug             AS simulation,
         r.name,
         r.params->>'kp'               AS kp,
         r.params->>'ki'               AS ki,
         r.params->>'kd'               AS kd,
         round((r.results->>'overshoot')::numeric, 1)    AS "overshoot°",
         round((r.results->>'settlingTime')::numeric, 2) AS "settle s",
         to_char(r.created_at, 'YYYY-MM-DD HH24:MI')     AS saved
    FROM simulation_runs r
    JOIN users u ON u.id = r.user_id
   ORDER BY r.created_at DESC`;

let rows;
if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client(process.env.DATABASE_URL);
  await client.connect();
  ({ rows } = await client.query(SQL));
  await client.end();
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(process.env.PGLITE_DIR ?? path.join(process.cwd(), "data", "pglite"));
  ({ rows } = await db.query(SQL));
  await db.close();
}

if (rows.length === 0) console.log("No saved runs yet.");
else console.table(rows);

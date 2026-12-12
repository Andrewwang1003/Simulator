/**
 * Database schema (PostgreSQL, via Drizzle ORM). This file is the source of truth:
 * `npm run db:generate` turns changes here into SQL migrations in /drizzle.
 *
 * Kept deliberately small: who has an account, who is logged in, and which
 * simulations each person ran with which settings.
 *
 * No "server-only" import here: drizzle-kit loads this file outside Next.js.
 */
import { index, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import type { RunValues } from "@/simulations/types";

export const users = pgTable("users", {
  id: serial().primaryKey(),
  /** Stored lower-cased. */
  email: text().notNull().unique(),
  /**
   * scrypt(HMAC(pepper, password), salt). Never the password itself.
   * Null for accounts created through Google that never set a password.
   */
  passwordHash: text("password_hash"),
  /** Google's stable account id (the ID token's `sub`), once this account has signed in with Google. */
  googleSub: text("google_sub").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the cookie token; the raw token is never stored. */
    id: text().primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** One row per saved run: who ran which simulation, with what inputs, and how it went. */
export const simulationRuns = pgTable(
  "simulation_runs",
  {
    id: serial().primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Registry slug, e.g. 'pid-arm'. */
    simulationSlug: text("simulation_slug").notNull(),
    name: text().notNull(),
    /** Inputs, e.g. { kp: 12, ki: 10, kd: 0.8, payload: 0.2, target: 30 }. */
    params: jsonb().$type<RunValues>().notNull(),
    /** Measured outcome, e.g. { riseTime: 0.23, overshoot: 4.2, ... }. */
    results: jsonb().$type<RunValues>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("simulation_runs_user_idx").on(t.userId, t.simulationSlug, t.createdAt.desc())],
);

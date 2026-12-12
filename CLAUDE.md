# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

A small site of interactive control-systems simulations. The first one is a motor-driven arm held at a target angle by a PID controller, and the site is built so more simulations can be added. It uses Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict), Tailwind CSS v4 and Recharts 3. The simulations run entirely in the browser. The only server-side code is optional accounts and saved runs (PostgreSQL through Drizzle ORM). The simulator must keep working without logging in.

## Commands

```bash
npm run dev         # dev server on http://localhost:3000
npm run build       # production build (also type-checks)
npm run typecheck   # tsc --noEmit
npm run lint        # eslint . (Next 16 removed `next lint`)
npm run db:generate # schema.ts changes -> new SQL migration in drizzle/ (commit it)
npm run db:report   # who ran which simulation with which gains (stop `dev` first when using PGlite)
npm run db:migrate  # apply drizzle/ migrations to DATABASE_URL (the build also does this)
```

There is no test runner yet. The simulation module can be run directly with Node 24's built-in TypeScript support, which is useful for checking gain presets or physics changes:

```ts
// scratch.ts, run with: node scratch.ts
import * as s from "/abs/path/to/src/simulations/pid-arm/engine/simulation.ts";
```

This only works because `simulation.ts` imports its types through a relative path and uses no `@/` aliases at runtime. Keep it that way.

## Architecture

### Routes and the simulation registry

- `/` is the landing page (`src/components/landing/*`): hero with a live preview, the project breakdown, the how-it-works explainer, the catalog and a call to action.
- `/simulations` lists every simulation.
- `/simulations/[slug]` looks the slug up in the registry, `await`s `entry.load()` to get the client component, and wraps it in the page header.
  - `generateStaticParams` plus `dynamicParams = false` pre-render one page per registered simulation; any other slug returns 404.
  - In Next 16, `params` is a Promise.
- **`src/simulations/registry.ts`** is the extension point. Each entry is a `SimulationMeta` (from `src/simulations/types.ts`) plus `load: () => import("./<slug>/Simulator")`.
  - The landing page, catalog, footer and route all read from this list.
  - Metadata lives in `<slug>/meta.ts` so that listing pages never import simulation code.
  - To add a simulation: create `src/simulations/<slug>/` with `meta.ts` and a default-exported `"use client"` component, then add one registry entry.
- Each simulation folder is self-contained. `pid-arm/` holds its types, engine, config, hook, components, the landing `Preview.tsx`, and `responses.ts`.
- `responses.ts` runs the engine offline. Server components such as `HowItWorks` and the catalog card call it at build time and draw the result with the hook-free `MiniResponse` SVG, so those charts show real simulation output without shipping any JavaScript.

### PID arm data flow

1. **`pid-arm/types.ts`**: shared types (`PIDGains`, `ArmParams`, `MotorParams`, `SimulationState`, `TorqueBreakdown`, `SimulationSample`, `StepMetrics`).
2. **`pid-arm/engine/simulation.ts`**: pure, React-free functions. `simulationStep(sim, gains, arm, motor, dt)` runs `pidStep` followed by `armStep` and returns a new immutable `SimulationState`. `setTarget` and `applyImpulse` also reset the step-response tracker that `stepMetrics` reads.
3. **`pid-arm/useArmSimulation.ts`**: runs a `requestAnimationFrame` loop with a fixed time step (`SIM_DT`) and a speed multiplier.
   - Gains and arm params are read from a ref, so slider changes apply without restarting the loop.
   - The hook exposes `frame`, updated every animation frame, and `history`, sampled every 0.05 s of simulated time over a 10 s window.
   - Both `Simulator.tsx` and `Preview.tsx` use it.
4. **`pid-arm/Simulator.tsx`**: the client-side root that owns UI state (gains, payload, speed, running) and wires the hook to the components in `pid-arm/components/`.

`pid-arm/config.ts` reads the `NEXT_PUBLIC_*` env defaults (see `.env.example`) and defines the arm and motor constants, the gain presets and the slider limits. The preset gains, and the explainer gains in `HowItWorks.tsx`, were chosen by running the simulation offline. If you change the physics constants, re-check them.

### Server: accounts and saved runs

- `src/server/` holds every server module. Each one imports `server-only`, except `db/schema.ts`, which drizzle-kit loads outside Next. Server actions are in `src/server/actions/`.
- **`db/index.ts`**: `getDb()` connects lazily, runs the migrations in `drizzle/`, and caches the connection on `globalThis`.
  - With `DATABASE_URL` (or `POSTGRES_URL`) it uses node-postgres. Without it, it uses PGlite (in-process Postgres stored in `data/pglite/`, gitignored, one process at a time).
  - On Vercel (`VERCEL` is set), PGlite is impossible because the filesystem is read-only, so a missing `DATABASE_URL` throws. `getSessionUser` catches database errors and returns null, so the site still works logged-out.
  - **Migrations:** for Postgres they run at build time, when `npm run build` runs `scripts/migrate.mjs`, preferring `DATABASE_URL_UNPOOLED`. Never at runtime. PGlite migrates itself on first use. After changing `schema.ts`, run `npm run db:generate` and commit the new `drizzle/` files.
  - The PGlite instance is cast to the node-postgres `Db` type so callers never branch. Use only the query-builder API, which both drivers share.
  - `@electric-sql/pglite` is in `serverExternalPackages` in `next.config.ts`.
- **Data access:** `users.ts`, `session.ts` and `runs.ts` are async. Every query in `runs.ts` is filtered by `user_id`.
  - Pages and actions get the user from `getSessionUser()`, which is memoised per request with React `cache`.
  - Client components get only `Viewer` (`{ email }`), from `viewer.ts`.
- **Passwords:** `password.ts` computes `scrypt(HMAC(pepper, pw), salt)`.
  - `PASSWORD_PEPPER` comes from Bitwarden Secrets Manager through `npm run dev:bws` / `start:bws` (`bws run -- …`).
  - Without it, development uses a built-in insecure pepper with a warning; production refuses, and `authenticate` shows a friendly "accounts unavailable" message.
  - Changing the pepper invalidates every existing hash.
- **Sessions:** the cookie `pidsim_session` holds a random token. The database stores only its SHA-256.
- **Google sign-in:** `google.ts` plus the route handlers `app/auth/google/route.ts` (start) and `app/auth/google/callback/route.ts`. It's the OAuth code flow with PKCE, written by hand with no auth library, and it ends in the same `createSession` as password login.
  - Needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Without both, the button is hidden. The redirect URI is `<origin>/auth/google/callback`, and each origin must be registered in Google Cloud, so Vercel preview URLs don't support Google sign-in.
  - Users are matched by `users.google_sub`. The first Google login for an email that already has a password account links to it and ends that account's other sessions. Accounts created through Google have `password_hash` null.
  - Failures redirect to `/login?error=google-<reason>`, and the login page maps each reason to a message.
- **Rendering:** the root layout reads the session to render the header, so every route is rendered per request.
- **Simulation contract:** registry components receive `SimulationProps { viewer, savedRuns, initialRun }` from `/simulations/[slug]`.
  - `?run=<id>` loads a saved run, scoped to its owner.
  - Runs are generic `{ slug, name, params, results }`, with JSON values of numbers or `null`. `cleanValues` in `actions/runs.ts` validates key names and finite numbers.
  - `components/runs/SavedRunsPanel.tsx` is simulation-agnostic. Each simulation supplies `snapshot`, `onLoad` and `renderSummary`.
  - The PID arm's saved `results` come from `measureStep()` in `pid-arm/responses.ts` (a standard lift test from −90° to the target), not from the live on-screen state, so runs are comparable.

### Design system

- **Tokens:** defined in `src/app/globals.css` under `@theme`, and used as utilities such as `text-ink`, `bg-surface`, `border-line`, `shadow-card`, `shadow-float` and `text-term-p`. Prefer the tokens over raw Tailwind palette classes.
  - Custom utilities: `text-display`/`text-title` (light weight, tight tracking), `guides` (hairlines framing the content column on screens 1280px and wider) and `wash` (a P/I/D-coloured gradient behind product previews).
- **Shared building blocks:**
  - `src/components/ui/layout.tsx`: `Container`, `Section`, `Eyebrow`, `SplitHeading` (lead in ink, continuation in muted grey), `Card` and `BrowserFrame`.
  - `src/components/ui/Button.tsx`: `Button`/`ButtonLink` with variants `primary`, `secondary`, `ghost`, `inverse` and `selected`, plus an `arrow` option whose chevron grows into an arrow on hover.
- **Fonts:** Geist and Geist Mono, loaded with `next/font` in `layout.tsx`.

## Conventions and gotchas

- **Units:** the simulation uses radians internally. `SimulationSample` (chart data), `StepMetrics` and all UI props use degrees. Convert with `degToRad`/`radToDeg` at the hook and dashboard boundary.
- **Angle convention:** 0 is horizontal, +90° is straight up and −90° hangs straight down. `armStep` has hard stops at ±90°. Gravity torque is negative and scales with `cos(angle)`.
- **Controller details:**
  - The D term is computed on the measurement (`-kd * angularVelocity`), not on the error, so moving the target causes no derivative kick.
  - The integral uses conditional anti-windup while the output is saturated at `maxTorque`.
- **Frozen state:** React 19 freezes state in development. Never mutate an array or object that was passed to `useState`. The hook keeps its own copy in `historyRef` for this reason, because pushing to the state array threw an error.
- **Chart redraws:** `ResponseChart` is wrapped in `memo` and only redraws when `history` changes. Keep `isAnimationActive={false}` on its lines.
- **Shared colors:** each concept (P, I, D, gravity, target and so on) has one color, defined in `pid-arm/components/colors.ts` and mirrored as `--color-term-*`, `--color-target` and `--color-gravity` in `globals.css`. Keep the two in sync.
- **Tailwind class conflicts:** don't combine conflicting utilities such as `bg-white` and `bg-slate-900` on one element. Pick one `Button` variant per element (for example `selected` vs `secondary`) rather than adding classes on top of one.
- **Plain-English hints:** the explanations in the hint box come from `explain()` in `pid-arm/components/insight.ts`, a priority-ordered list of rules.
- **Files in the project folder:** Tailwind v4 scans the project directory. Don't create browser profiles, sockets or other scratch files inside the repo, because a socket file there crashed Turbopack.
- **Secrets and `.env` files:** reading or editing `.env*` is denied in `.claude/settings.json`. Secrets (`PASSWORD_PEPPER`, `DATABASE_URL`) come from Bitwarden at runtime; don't add them to files.
- **Deployment:** Vercel, with GitHub and Neon (see the README). Secrets are set in Vercel's environment settings, with Bitwarden holding the master copy.

## Current status: Vercel deployment (temporary, remove when done)

Last updated 2026-12-11.

**Done:**
- The app is ready for Vercel:
  - `scripts/migrate.mjs` runs at build time.
  - On Vercel, a missing database falls back to "accounts unavailable".
  - `.gitignore` excludes every `.env*` file except `.env.example`.
  - The README has a "Deploy to Vercel" section.
- Typecheck, lint and build pass. The local end-to-end login test passes all 10 steps on PGlite, and the test user was deleted.
- First commit made and pushed to `git@github.com:Andrewwang1003/Simulator.git` (`main` tracks `origin/main`). SSH auth to GitHub already works on this Mac.
- Live at https://simulator-ten-lake.vercel.app (Vercel team `andrew-fda0`, project `simulator`, auto-deploys from GitHub `main`).
  - Neon database `simulator-db` connected to all environments (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`). The build log shows `[migrate] database is up to date.`
  - `PASSWORD_PEPPER` is a sensitive variable for Production and Preview only. Development deliberately has none (local uses PGlite and the dev pepper). **It has no master copy**: it was never saved to Bitwarden, and Vercel won't reveal it. The user chose (2026-12-11) not to rotate it. Recreating the Vercel project or moving hosts would invalidate every password, so rotate it first (Google accounts are unaffected).
  - Google sign-in: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (sensitive) are set for Production only. The secret's master copy is in the user's Bitwarden vault (a secure note). The OAuth client's redirect URIs are the production and `localhost:3000` callbacks.
  - curl checks pass: `/`, `/simulations`, `/simulations/pid-arm`, `/login` return 200; `/account` returns 307 to `/login?next=/account`; an unknown slug returns 404.
- Vercel CLI: the global install fails (npm prefix `/usr/local` needs root), so use `npx vercel@latest …`. This folder is linked (`.vercel/`, gitignored). Never `vercel env pull` into `.env.local`: it would point local dev at the production database.

**Vercel's agent setup guide** (https://vercel.com/get-started.md):
1. Install the CLI (`npm i -g vercel@latest`), then the user runs `vercel login`. Check with `vercel whoami`.
2. Optionally run `vercel setup plugin`.
3. Optionally connect MCP: `vercel mcp --clients "Claude Code"`, or `claude mcp add --transport http vercel --scope user https://mcp.vercel.com`, then authenticate through `/mcp`.

**Next steps:**
1. The user tries "Continue with Google" on the live site (a real Google sign-in is untested), then saves a run and checks that it appears under /account.
2. When that works, delete this section.

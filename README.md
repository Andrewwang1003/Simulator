# PID Arm Simulator

Interactive control-systems simulations, starting with a motor-driven arm held at a
target angle by a PID controller. Built with Next.js (App Router), React, TypeScript,
Tailwind CSS and Recharts, with optional accounts backed by PostgreSQL (Drizzle ORM).

Anyone can run the simulations without an account. Logging in only adds saving runs.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Then open http://localhost:3000. No database install is needed for local development
(see [Database](#database)).

## Scripts

| Script                | What it does                                                      |
| --------------------- | ----------------------------------------------------------------- |
| `npm run dev`         | Start the dev server                                              |
| `npm run dev:bws`     | Start the dev server with secrets injected by Bitwarden           |
| `npm run build`       | Apply database migrations (if `DATABASE_URL` is set), then build  |
| `npm run start`       | Serve the production build                                        |
| `npm run start:bws`   | Serve the production build with secrets injected by Bitwarden     |
| `npm run lint`        | Run ESLint                                                        |
| `npm run typecheck`   | Run the TypeScript checker                                        |
| `npm run db:migrate`  | Apply migrations in `drizzle/` to the `DATABASE_URL` database     |
| `npm run db:generate` | Turn schema changes into a new SQL migration in `drizzle/`        |
| `npm run db:studio`   | Browse the database in Drizzle Studio (needs `DATABASE_URL`)      |
| `npm run db:report`   | Print every saved run with its user, simulation and gains         |

## Database

PostgreSQL through [Drizzle ORM](https://orm.drizzle.team). The schema in
`src/server/db/schema.ts` has three tables:

| Table             | Holds                                                                      |
| ----------------- | -------------------------------------------------------------------------- |
| `users`           | email, password hash (never the password)                                  |
| `sessions`        | SHA-256 of each login cookie, owner, expiry                                |
| `simulation_runs` | who (`user_id`) ran which simulation (`simulation_slug`), with `params` (Kp, Ki, Kd, payload, target) and `results` (rise time, overshoot, settling time, error) as JSON |

- **Without `DATABASE_URL`** the app uses [PGlite](https://pglite.dev), which is real
  Postgres running in-process, stored in `data/pglite/` (gitignored). Nothing to install.
  PGlite allows one process at a time, so stop `npm run dev` before `npm run db:report`.
- **With `DATABASE_URL`** (e.g. `postgres://user:pass@host:5432/pid_sim`) it connects to
  that server instead. Same schema, same queries.
- **Migrations** live in `drizzle/`.
  - With Postgres they're applied by `npm run build`, so on every Vercel deploy, or by
    hand with `npm run db:migrate`.
  - PGlite applies them itself on first use.
  - After editing the schema, run `npm run db:generate` and commit the new migration.

To see what was run and by whom:

```bash
npm run db:report
```

## Accounts and Bitwarden

Passwords are **hashed, not encrypted**: there is no key that turns a stored value back
into a password. Each one is stored as `scrypt(HMAC-SHA256(pepper, password), salt)`:

- **salt**: random per user, stored with the hash.
- **pepper**: one server-wide secret that is **never stored in the database**. It lives in
  Bitwarden Secrets Manager, so a stolen database alone can't be brute-forced.

To set up Bitwarden Secrets Manager:

1. Install the Bitwarden Secrets Manager CLI (`bws`).
2. In Bitwarden Secrets Manager, create a project and add these secrets:
   - `PASSWORD_PEPPER`: a random value of at least 32 characters, for example from
     `openssl rand -base64 48`.
   - `DATABASE_URL` (optional): your Postgres connection string.
3. Create a machine account with access to that project and copy its access token.
4. Run with the token in your shell environment (not in a file):

   ```bash
   export BWS_ACCESS_TOKEN=...   # from step 3
   npm run dev:bws               # or: npm run build && npm run start:bws
   ```

   `bws run` injects each secret as an environment variable for that process only.

Without `PASSWORD_PEPPER`:
- **In development**, an insecure built-in pepper is used and a warning is logged.
- **In production**, sign-up and login are refused with a clear server error, and the
  simulator keeps working for everyone.

**Keep the pepper stable.** Changing it, or switching from the development pepper to the
real one, makes every existing password stop matching.

### Google sign-in (optional)

"Continue with Google" appears on the login page when `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` are both set. To get them:

1. In [Google Cloud console](https://console.cloud.google.com/), create a project, then
   open **Google Auth Platform**. Set up branding (app name, support email) and choose the
   **External** audience.
2. Under **Clients**, create an OAuth client of type **Web application** with these
   authorized redirect URIs:
   - `https://<your-app>.vercel.app/auth/google/callback`
   - `http://localhost:3000/auth/google/callback` (for local development)
3. Store the client secret in Bitwarden, and set both values in Vercel (Production) and in
   your Bitwarden project for `npm run dev:bws`.

Google only redirects to registered URIs, so it doesn't work on Vercel preview URLs.
Someone who signs in with Google using the email of an existing password account is
linked to that account; accounts made through Google have no password.

Other protections:
- Session cookies are `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- Repeated failed logins for one email are rate-limited.
- A wrong email and a wrong password take the same time and show the same message.

## Deploy to Vercel (free)

The app runs on Vercel's free Hobby plan, with a free Neon Postgres database.

1. **Push to GitHub.** Create an empty repository on GitHub (no README), then:

   ```bash
   git remote add origin https://github.com/<you>/<repo>.git
   git push -u origin main
   ```

2. **Import into Vercel.** At vercel.com, choose Add New, then Project, then pick the
   repository. Vercel detects Next.js; keep the default settings.
3. **Add the database.** In the Vercel project, open Storage, choose Create Database,
   then Neon. Connect it to all environments. This sets `DATABASE_URL` (and
   `DATABASE_URL_UNPOOLED`, which migrations use) for you.
4. **Add the password pepper.** Generate one on your machine with `openssl rand -base64 48`.
   - Save it in Bitwarden Secrets Manager as `PASSWORD_PEPPER`. That's the master copy.
   - Add the same value in Vercel under Settings, then Environment Variables, as
     `PASSWORD_PEPPER` for all environments.
   - Don't put it in any file in the repository.
5. **Redeploy.** Go to Deployments, open the latest one, and choose Redeploy. The build
   applies the database migrations, then the site is live.

After that, every push to `main` redeploys automatically.

If the database isn't connected yet, the site still works for everyone; only sign-up and
login show "Accounts are unavailable".

On Vercel, the failed-login limit is kept in memory per server instance, so it's weaker
than on a single server. It's fine for a small project, and a shared store such as
Redis can replace it later.

## Layout

```
src/
  app/                     routes: / (landing), /simulations, /simulations/[slug], /login, /account
  components/ui/           design-system pieces (Button, Section, Card, BrowserFrame...)
  components/landing/      landing page sections
  components/site/         header and footer
  components/auth/, runs/  login form, saved-runs panel
  server/                  server-only code: db (Drizzle schema + connection), auth, sessions, runs
  simulations/registry.ts  list of simulations; add an entry to add a simulation
  simulations/pid-arm/     the PID arm: engine, hook, config, UI components
drizzle/                   generated SQL migrations
scripts/db-report.mjs      "who ran what" report
```

The simulations run entirely in the browser. The server only handles accounts and saved runs.

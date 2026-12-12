# PID Arm Simulator

**Live site:** https://simulator-ten-lake.vercel.app

PID control is one of the most common ideas in engineering, and one of the hardest to
get a feel for from equations alone. This project lets you *play* with it. A motor holds
an arm up against gravity, and you tune the controller yourself: drag the target, add
weight, knock the arm, and watch how each setting changes the motion.

This is the **full version** of the project. On top of the simulator it has accounts, so
you can save the tunings you like and come back to them later.

> **Looking for the lightweight version?**
> [Simulation-Lab](https://github.com/Andrewwang1003/Simulation-Lab) has the same
> simulator with no accounts, no database and nothing to configure. It's a static
> showcase site: a home page that breaks each project down, then the simulation.
> Try it live at https://simulation-lab-seven.vercel.app

## What you can do

- **Tune a PID controller live.** Move the Kp, Ki and Kd sliders and watch the arm, the
  torque bars and the response chart react as it runs.
- **Start from presets.** Five presets range from sluggish to unstable, so you can see
  what "good" and "bad" tuning look like before trying your own.
- **Push the system.** Change the target angle, add payload at the tip, or kick the arm
  and see whether the controller recovers.
- **Read plain-English hints.** A hint box explains what is happening right now, for
  example why the arm overshoots or why it sags under load.
- **Save your runs** (optional). Make an account with email and password, or use
  **Continue with Google**, to save a tuning with its measured results (rise time,
  overshoot, settling time) and reopen it later.

You never need an account to use the simulator. Logging in only adds saving.

## How your account is protected

- Your password is never stored. Only a salted, peppered scrypt hash is kept, so even
  someone who stole the database couldn't read it.
- Google sign-in uses Google's standard secure login flow; this site never sees your
  Google password.
- Login cookies can't be read by page scripts, and repeated wrong passwords are
  rate-limited.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. You don't need to install a database: locally, the app
stores accounts in a small built-in Postgres (PGlite) under `data/`.

Locally, accounts use a built-in development pepper, which is fine for trying things out.
Google sign-in only appears when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.

| Command               | What it does                                                |
| --------------------- | ----------------------------------------------------------- |
| `npm run dev`         | Start the site on http://localhost:3000                     |
| `npm run dev:bws`     | Same, with real secrets loaded from Bitwarden               |
| `npm run build`       | Build for production (also updates the database)            |
| `npm run start`       | Serve the production build                                  |
| `npm run lint`        | Check the code style                                        |
| `npm run typecheck`   | Check the TypeScript types                                  |
| `npm run db:report`   | List every saved run: who ran it, with which gains          |
| `npm run db:generate` | After changing the database schema, create a new migration  |
| `npm run db:migrate`  | Apply migrations to the database in `DATABASE_URL`          |
| `npm run db:studio`   | Browse the database in your browser (needs `DATABASE_URL`)  |

## Put it online

The live site runs on Vercel's free plan, with a free Neon Postgres database.

1. **Import the repo into Vercel.** At vercel.com, choose Add New → Project and pick
   this repository. Keep the default settings.
2. **Add a database.** In the Vercel project, open Storage → Create Database → Neon, and
   connect it to all environments.
3. **Add the password pepper.** Generate one with `openssl rand -base64 48`, save it in
   your password manager, and add it in Vercel under Settings → Environment Variables as
   `PASSWORD_PEPPER`. Keep the same value forever: changing it stops every existing
   password from working.
4. **Optional: Google sign-in.** In [Google Cloud console](https://console.cloud.google.com/),
   open Google Auth Platform, set up branding with an External audience, and create a
   **Web application** client with these redirect URIs:
   - `https://<your-app>.vercel.app/auth/google/callback`
   - `http://localhost:3000/auth/google/callback`

   Add its Client ID and Client secret in Vercel as `GOOGLE_CLIENT_ID` and
   `GOOGLE_CLIENT_SECRET`. Google sign-in doesn't work on Vercel preview links, because
   Google only accepts the addresses you register.
5. **Redeploy** from the Deployments tab. From then on, every push to `main` deploys
   automatically.

If the database or pepper is missing, the simulator still works for everyone. Only
sign-up and login show "Accounts are unavailable".

## What's inside

```
src/
  app/                     pages: home, /simulations, /simulations/[slug], /login, /account
                           and the Google sign-in routes under /auth/google
  simulations/pid-arm/     the PID arm: physics engine, controller, settings, UI
  simulations/registry.ts  the list of simulations; add an entry to add a new one
  components/              home page sections, header and footer, login form, saved runs
  server/                  server-only code: database, accounts, sessions, saved runs
drizzle/                   database migrations
```

The simulation itself runs entirely in your browser. The server only handles accounts
and saved runs.

Built with Next.js, React, TypeScript, Tailwind CSS, Recharts and PostgreSQL (Drizzle ORM).

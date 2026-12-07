# TaskFlow

**A task manager PWA with built-in time tracking, built for the fundraising sites of a nonprofit.**

Next.js 16 (App Router, React 19) installable as a PWA. Task time is measured per status, with a per-task stopwatch for the working states.

> Published with the organization's authorization. Brand assets were removed from the git history.

## Highlights

- **Backend-for-frontend pattern:** the browser only talks to Next.js. The Next server forwards the same JWT, kept in an `httpOnly` cookie, to the API, so the token is never exposed to JavaScript and there is no credentialed CORS.
- **Demo mode (no backend):** `npm install && npm run dev` is enough. A simulated API (`src/lib/api/demo.ts`) answers with the same seed data and role rules as the real API. State lives in a compressed cookie, not in server memory, so each browser gets its own sandbox even on serverless hosting.
- **Task timing:** an estimate (set by admins) and four times per task. *To do* and *Done* are counted automatically; *In progress* and *In review* use a stopwatch that only runs with play on.
- **Roles** (admin and developers), installable PWA, push notifications (need the API's VAPID key).

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS · shadcn/ui · NestJS + Prisma + MySQL (API, kept outside this repository) · Vercel.

## Run

```bash
npm install
npm run dev        # demo mode is on by default
```

For a real API, set `NEXT_PUBLIC_DEMO_MODE=false`, `SESSION_SECRET` and `API_URL` (see `.env.example`).

## Contributors

Igor Cardoso and lscodesector.

## Author

Igor Cardoso, [github.com/igorcardos0](https://github.com/igorcardos0)

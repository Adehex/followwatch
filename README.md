# FollowWatch

**Know who follows. Know who leaves.**

FollowWatch connects to your X (Twitter) account through official OAuth 2.0
and periodically compares your follower list against previous snapshots, so
you can see who followed you, who unfollowed you, and how your audience has
grown over time — without ever scraping X or asking for your password.

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, React, Tailwind CSS |
| Charts | Recharts |
| Backend | Next.js Route Handlers, TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Auth | X OAuth 2.0 (PKCE), signed HTTP-only session cookies |
| Tests | Vitest |

---

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Fill in:

- `DATABASE_URL` — a Postgres connection string (see "Database hosting" below).
- `SESSION_SECRET` / `TOKEN_ENCRYPTION_KEY` — random secrets, e.g. `openssl rand -base64 32`.
- `X_PROVIDER` — `mock` for local development (no X credentials required, see below),
  or `official` once you have real X API credentials.
- `X_CLIENT_ID` / `X_CLIENT_SECRET` / `X_REDIRECT_URI` — only required when `X_PROVIDER=official`.

### 3. Set up the database

```bash
npm run db:generate
npm run db:migrate
```

### 4. Run the app

```bash
npm run dev
```

Visit `http://localhost:3000`. With `X_PROVIDER=mock`, clicking **Connect X
Account** signs you in as a deterministic demo account immediately — no
real X developer app needed. Use **Sync Now** on different days (or edit
your system clock) to see new followers and unfollowers appear, since the
mock provider's data shifts by day.

### 5. Run tests

```bash
npm test
```

---

## Connecting to the real X API

1. Create an app at [developer.x.com](https://developer.x.com) with **OAuth
   2.0** enabled, and note the Client ID/Secret.
2. Set the app's callback URL to match `X_REDIRECT_URI` in your `.env`
   (e.g. `https://yourdomain.com/api/auth/callback`).
3. Set `X_PROVIDER=official` and fill in `X_CLIENT_ID`, `X_CLIENT_SECRET`,
   and `X_REDIRECT_URI`.

### Known API limitation — please read

X API v2's follower/following list endpoints
(`GET /2/users/:id/followers`, `GET /2/users/:id/following`) require an
**elevated access tier** that isn't included in every plan. FollowWatch does
**not** attempt to work around this with scraping, browser automation, or
unofficial endpoints. If your app's access tier doesn't include these
endpoints, `OfficialXProvider` (in `lib/x/official-provider.ts`) surfaces a
typed `INSUFFICIENT_ACCESS` error, and the UI explains the limitation
honestly instead of failing silently or showing fabricated data. Check
X's current developer documentation for the access tier your use case
requires before relying on this in production.

---

## Architecture notes

### The X API abstraction layer (`lib/x/`)

Nothing outside `lib/x/` talks to X directly. Every provider (mock or
official) implements the same `XProvider` interface (`lib/x/types.ts`), so:

- If X changes an endpoint shape, only `official-provider.ts` needs to change.
- `getXProvider()` (`lib/x/client.ts`) is the single place that decides
  mock vs. official, gated so mock data **cannot** be selected when
  `NODE_ENV=production`, regardless of `X_PROVIDER` misconfiguration.

### Unfollow detection (`lib/sync/`)

The core algorithm is a pure, side-effect-free function
(`lib/sync/compare.ts`) that diffs two sets of follower ids:

```
newFollowers = current - previous
unfollowers  = previous - current
```

`lib/sync/engine.ts` wraps this with the actual data flow: fetch current
followers → upsert profiles → diff against the last snapshot → write
`FollowerEvent` rows → update the live relationship table. See
`tests/sync/compare.test.ts` for the exhaustive case coverage (no changes,
new only, unfollows only, both, empty-previous, empty-current, duplicate
ids, idempotency).

**Honesty guarantees baked into the engine:**
- The very first sync for a user only establishes a baseline snapshot — it
  does not manufacture "followed you" events for an existing audience we
  never actually watched appear.
- Events store the snapshot window (`firstSeenAt` / `lastSeenAt`) they were
  detected in, not a fabricated precise timestamp — the UI renders this as
  "Unfollowed between Aug 28 and Aug 29," never a false-precision instant.
- If the current follower set is identical to the last snapshot, no new
  snapshot or events are written at all — repeated syncs of an unchanged
  list are cheap and produce zero duplicate activity.
- `FollowerEvent` has a unique constraint on `(userId, followerId, type,
  lastSeenAt)` as a second line of defense against duplicate events even if
  a sync is retried.

### Authorization

Every query in `lib/queries/*.ts` filters by `userId` **inside** the Prisma
`where` clause, using the userId resolved from the verified session cookie
— never from a URL parameter or request body. There is no code path that
fetches a follower/snapshot/event by its own id without also constraining
by the owning user, which is what makes "change the ID in the URL to see
someone else's data" structurally impossible rather than merely checked.
See `tests/auth/authorization.test.ts`.

### Secrets and tokens

- X access/refresh tokens are encrypted (AES-256-GCM) before being written
  to Postgres — see `lib/auth/crypto.ts`. Losing `TOKEN_ENCRYPTION_KEY`
  makes stored tokens unrecoverable; rotating it requires users to
  reconnect.
- Session cookies are signed JWTs (`lib/auth/session.ts`) containing only
  the internal user id, set `httpOnly`, `sameSite=lax`, and `secure` in
  production. They never contain an X token.
- The OAuth flow uses PKCE (`lib/auth/pkce.ts`) plus a `state` parameter
  checked against an httpOnly cookie, protecting against authorization-code
  interception and CSRF on the callback.

### Rate limits & sync scheduling

`lib/rate-limit.ts` throttles the manual "Sync Now" button per user. The
sync engine itself paginates with a hard cap (`MAX_PAGES_PER_SYNC`) and,
on a rate-limited or failed response from X, backs off by scheduling
`nextSyncAt` further out rather than retrying in a tight loop (see the
`catch` block in `lib/sync/engine.ts`). This template does not include a
cron/queue runner — wire `runSyncForUser()` up to your platform's scheduled
jobs (e.g. Vercel Cron calling a protected API route, or a worker queue)
to actually run syncs on a schedule in production.

---

## Deployment

Designed to be host-agnostic:

- **App**: any Next.js host (Vercel, etc.) — no Vercel-specific APIs are used.
- **Database**: any managed Postgres (Neon, Supabase, Railway, RDS, ...).
  Run `npm run db:deploy` (`prisma migrate deploy`) against your production
  `DATABASE_URL` as part of your deploy step.
- Set all variables from `.env.example` in your host's environment
  variable settings — never commit real secrets.

---

## Project structure

```
app/
  page.tsx                 Landing page
  dashboard/                Dashboard
  unfollowers/               Unfollowers page
  followers/new/             New followers page
  relationships/             Relationships page
  analytics/                 Analytics page
  settings/                  Settings page
  api/
    auth/{login,callback,logout}/  OAuth flow
    sync/                    Manual "Sync Now"
    account/{disconnect,delete}/   Danger zone actions

components/
  dashboard/  charts/  followers/  layout/  ui/  settings/

lib/
  x/          X API abstraction layer (provider interface, official + mock)
  auth/       Sessions, PKCE, token encryption
  db/         Prisma client singleton
  sync/       Compare algorithm + sync engine
  queries/    User-scoped read queries for every page

prisma/
  schema.prisma

tests/
  sync/       Unfollow-detection algorithm tests
  auth/       Session, PKCE, encryption, and authorization-scoping tests
```

---

## What's intentionally out of scope for this template

- A production cron/queue runner for scheduled syncs (see "Rate limits &
  sync scheduling" above) — the sync logic is ready, the scheduler is a
  deploy-time choice.
- Legal copy for the Privacy Policy / Terms of Service pages linked in the
  footer — these are stubbed as routes for you to fill in with real text
  before launch.

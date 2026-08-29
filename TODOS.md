# TODOS

## Security / Auth

### Fix middleware fail-open on Supabase Auth timeout

**What:** `src/middleware.ts`'s `if (timedOut) return response` branch currently serves ANY page with zero auth check when Supabase Auth is slow or down — decide and implement correct behavior during an auth-service outage (e.g. fail closed to `/login`, or a maintenance page) instead of fail-open.

**Why:** This predates the role system (#1) but the new employee/admin role gate sits after this branch, so an auth outage bypasses both login AND role enforcement at once — an outage doesn't just degrade the app, it silently disables every access control this app has.

**Context:** The fail-open behavior was chosen deliberately after a real incident on 2026-08-24 (Supabase Postgres statement-timeout outage that caused full-panel hangs) — see the `supabase-db-statement-timeout-outage` learning. `getAuthenticatedUser()` in `src/middleware.ts` wraps `supabase.auth.getUser()` with a 4s timeout (`SUPABASE_AUTH_TIMEOUT_MS`) and on timeout returns `{ user: null, timedOut: true }`; the middleware then short-circuits with `return response` before any auth or role check runs. Fixing this well means picking a failure mode (fail-closed to `/login`, a maintenance page, or something else) that doesn't re-introduce the original hang — the timeout itself must stay bounded.

**Effort:** M
**Priority:** P2
**Depends on:** #1 (Roles y Permisos guards) shipping first — the role gate needs to exist before this TODO can also protect it.

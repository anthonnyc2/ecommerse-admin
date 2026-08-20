# admin-rb — Agent Instructions

## Quick start

```sh
pnpm install
cp .env.example .env.local     # fill Supabase credentials
pnpm dev                        # http://localhost:3000
pnpm build                      # production build (required pre-commit)
pnpm lint                       # ESLint (flat config + SonarJS)
pnpm typecheck                  # tsc --noEmit
pnpm test                       # unit tests only (vitest)
pnpm test:integration           # supabase db reset + integration tests (sequential)
pnpm test:cov                   # integration + coverage
pnpm release                    # interactive version bump + git push --follow-tags
```

Package manager is **pnpm**. Node version: **v24.13.1** (`.nvmrc`).

## Architecture (Clean Architecture)

| Layer          | Directory                                     | Role                                                 |
| -------------- | --------------------------------------------- | ---------------------------------------------------- |
| Domain         | `src/core/domain/entities/` + `repositories/` | Pure entities + repository interfaces                |
| Application    | `src/core/use-cases/`                         | Business logic orchestration                         |
| Infrastructure | `src/infrastructure/supabase/`                | Supabase repo implementations                        |
| Presentation   | `src/app/`                                    | Next.js App Router (RSC, Server Actions, API routes) |

- Business logic **must** live in use-cases, never in RSC, API handlers, or client components.
- React components and use-cases **must not** call Supabase directly — use repository interfaces from `src/core/domain/repositories/`.
- DB triggers (`process_sale_inventory`, `receive_purchase_order_trigger`, etc.) handle inventory mutations — do not replicate in Node.
- Path alias `@/` → `./src/`.

## Key commands & hooks

- Pre-commit (`lint-staged` → `typecheck` → `build`) — run these before committing if bypassing hooks.
- Pre-push (`audit` → `gitleaks detect` → `test` → `test:integration`).
- Integration tests need a running Supabase local instance (`supabase db reset`). They are excluded from `pnpm test` — only run via `test:integration`.
- `sentry.edge.config.ts` / `sentry.server.config.ts` — Sentry is wired through `next.config.ts`.

## Git commits

- Commit messages must contain **no trace of being authored by an AI model or tool** — no "Co-Authored-By: Claude"/similar trailers, no "Generated with Claude Code" text, no assistant attribution of any kind.

## Code conventions

- **No `any`** — use `unknown` or define types.
- **UI components** from `src/components/ui/` (`Button`, `Input`, `TextArea`) — no bare HTML form elements.
- **Currency display** must use `formatCurrency` from `src/lib/utils/currency.ts`.
- **SonarJS rules** at `eslint.config.mjs`: cognitive complexity ≤ 15, function length ≤ 50 lines, ≤ 3 params, ≤ 3 nesting levels.
- **Prettier** (from `.prettierrc`): double quotes, semicolons, trailing commas, 2-space indent, 100 print width.
- **TypeScript**: strict mode, `@/` path alias.

## Testing

- Unit: `vitest.config.ts`, globals via `@testing-library/jest-dom`, `jsdom` env.
- Integration: `vitest.config.integration.ts`, separate test files `*.integration.test.ts`, 20s timeout, loads `.env.test`.
- `src/test/setup.ts` provides `ResizeObserver` mock.

## Test fixtures

Supabase types live at `src/infrastructure/supabase/types.ts`.

## Routes

All admin routes under `src/app/(admin)/`: dashboard, products, sales, customers, inventory, finances, expenses, collections, catalog, attributes, tickets.
API routes under `src/app/api/`: products, categories, colors.

## Env files

- `.env.local` — dev (git-ignored)
- `.env.test` — integration tests (committed)
- `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321` for local dev
- Supabase local studio at `http://127.0.0.1:54323`

## Other instruction sources

- `.geminirules` — detailed Clean Architecture, DB schema, UI conventions, SonarJS rules
- `docs/CONTEXT.md` — full module breakdown, DB schema, triggers, business rules
- `docs/architecture_guide.md` — data flow, component boundaries

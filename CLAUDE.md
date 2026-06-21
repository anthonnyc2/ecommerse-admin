# CLAUDE.md — admin-rb

Admin panel for Raquel Boutique. Built with Next.js 16, React 19, Tailwind CSS v4, Supabase (PostgreSQL), and Vitest.

---

## Tech Stack

| Layer     | Technology                                        |
| --------- | ------------------------------------------------- |
| Framework | Next.js 16 (App Router)                           |
| UI        | React 19, Tailwind CSS v4, Headless UI, Heroicons |
| Backend   | Supabase (PostgreSQL + Auth + Storage)            |
| Testing   | Vitest + Testing Library                          |
| Language  | TypeScript 5                                      |
| Charts    | Recharts                                          |
| Dates     | date-fns / date-fns-tz                            |

## Key Scripts

```bash
pnpm dev             # Start dev server
pnpm build           # Production build
pnpm test            # Run unit tests
pnpm test:watch      # Watch mode
pnpm test:integration  # Reset DB + run integration tests
pnpm typecheck       # TypeScript check (no emit)
pnpm lint            # ESLint
```

---

## Architecture (Clean Architecture — STRICT)

```
src/
  core/
    domain/
      entities/       # Pure data shapes — source of truth
      repositories/   # Interfaces only (no Supabase here)
    use-cases/        # ALL business logic lives here
  infrastructure/
    supabase/         # Repository implementations + types.ts
  app/                # Next.js routes — NO business logic
```

**Rules:**

- Components and API routes NEVER query Supabase directly — use repository interfaces.
- Use cases NEVER import from `src/app` or `src/infrastructure`.
- DB triggers (e.g., `process_sale_inventory`) handle stock logic — do NOT replicate in JS.
- When in doubt about the schema, read `docs/CONTEXT.md` or `src/infrastructure/supabase/types.ts` first.

---

## Documentation & Maintenance

- `docs/CONTEXT.md` — primary source of truth. Update it after every significant change, new module, or architectural shift.
- `docs/openapi.yaml` + `docs/api_reference.md` — update when API routes change or are created.
- `ROADMAP.md` — mark tasks as completed when finalized.

---

## Database & Migrations

- Always include `GRANT` statements at the end of new migration files:
  ```sql
  GRANT ALL ON TABLE public.new_table TO authenticated, service_role, postgres;
  GRANT SELECT ON TABLE public.new_table TO anon;
  ```
- Never expose the service role key to the client. Use `@supabase/ssr` for server-side auth.
- Always use RLS.

---

## UI Conventions

- Design system: clean, minimalist, neutral (black/white/grays, subtle borders and shadows).
- Use existing UI patterns from `src/app/(admin)` when creating new views.
- **Do NOT modify existing text, input styles, or buttons unless explicitly requested.**
- Always use `formatCurrency` (`src/lib/utils/currency.ts`) for any money/amount display.

---

## Code Quality (SonarJS)

- **Cognitive Complexity (S3776)**: max **15**
- **Function length (S138)**: max **50 lines** — break into focused helpers
- **Parameter count (S107)**: max **3** — use options object for more
- **Nesting depth (S134)**: max **3 levels** (`if`/`for`/`switch`/`try`)
- No duplicate branches (S1871/S4144)
- Consistent return types (S3801)
- No magic numbers (S109) — use named constants
- Prefer `return x` over `const res = x; return res` (S3358)
- Prefer `if (!isReady)` over `if (isReady === false)` (S1125)
- No `switch` with fewer than 3 cases — use `if/else` (S1533)

---

## Formatting (Prettier)

- Double quotes `"` for strings
- Semicolons `;` always
- 2-space indentation
- Trailing commas in multiline lists/objects

---

## Coding Guidelines

### Next.js (App Router)

- Follow `.agents/skills/next-best-practices/SKILL.md` for file conventions, RSC boundaries, async patterns, error handling, and metadata.
- Follow `.agents/skills/next-cache-components/SKILL.md` for PPR, `use cache`, `cacheLife`, and `cacheTag`.
- Server Components by default. Add `"use client"` only when needed (interactivity, browser APIs, hooks).
- Never `await` inside loops — batch with `Promise.all`.

### React & Components

- Follow `.agents/skills/composition-patterns/SKILL.md` (compound components, avoid boolean props, explicit variants, no `forwardRef` in React 19).
- Lift state to the lowest common ancestor. Prefer children over render props.

### TypeScript

- Follow `.agents/skills/typescript-advanced-types/SKILL.md`.
- Use discriminated unions, not boolean flags.
- Avoid `any`. Use `unknown` + narrowing at boundaries.

### Tailwind CSS

- Follow `.agents/skills/tailwind-css-patterns/SKILL.md`.
- Use `tailwind-merge` (`cn()`) for conditional classes. Never string-concatenate class names.
- Responsive-first. Dark mode via `dark:` variant.

### Supabase / PostgreSQL

- Follow `.agents/skills/supabase-postgres-best-practices/SKILL.md`.
- Always use RLS. Never expose service role key to the client.
- Use `@supabase/ssr` for server-side auth. Batch queries, avoid N+1.

### Node.js / Backend

- Follow `.agents/skills/nodejs-backend-patterns/SKILL.md` and `.agents/skills/nodejs-best-practices/SKILL.md`.
- Layered architecture: route → service → repository.
- Validate all external input at system boundaries.

### Testing (Vitest)

- Follow `.agents/skills/vitest/SKILL.md`.
- Unit tests in `*.test.ts` alongside source files.
- Integration tests hit a real Supabase database (`supabase db reset` before running).
- Don't mock the database in integration tests.

### Accessibility

- Follow `.agents/skills/accessibility/SKILL.md` (WCAG 2.2).
- Semantic HTML, keyboard navigability, ARIA only when native HTML is insufficient.
- Minimum tap target: 48×48px.

### SEO

- Follow `.agents/skills/seo/SKILL.md`.
- Single `<h1>` per page, descriptive title tags (50–60 chars), meta descriptions (150–160 chars).
- JSON-LD structured data where applicable.

### Bash Scripts

- Follow `.agents/skills/bash-defensive-patterns/SKILL.md`.
- Always use `set -euo pipefail` and `trap` for cleanup.

---

## Project Conventions

- **No unused abstractions** — don't generalize for hypothetical future cases.
- **No backwards-compat hacks** — if something is removed, delete it.
- **No extra comments** — only where logic is non-obvious.
- **Commits via husky + lint-staged** — ESLint + Prettier run on staged files automatically.
- Releases managed via `scripts/release.sh`.

---

## Skills Reference

Detailed references live in `.agents/skills/`:

| Skill                  | Path                                               |
| ---------------------- | -------------------------------------------------- |
| Next.js best practices | `.agents/skills/next-best-practices/`              |
| Next.js cache/PPR      | `.agents/skills/next-cache-components/`            |
| React composition      | `.agents/skills/composition-patterns/`             |
| TypeScript             | `.agents/skills/typescript-advanced-types/`        |
| Tailwind CSS           | `.agents/skills/tailwind-css-patterns/`            |
| Supabase / Postgres    | `.agents/skills/supabase-postgres-best-practices/` |
| Node.js patterns       | `.agents/skills/nodejs-backend-patterns/`          |
| Node.js best practices | `.agents/skills/nodejs-best-practices/`            |
| Vitest                 | `.agents/skills/vitest/`                           |
| Accessibility          | `.agents/skills/accessibility/`                    |
| SEO                    | `.agents/skills/seo/`                              |
| Vite                   | `.agents/skills/vite/`                             |
| Bash                   | `.agents/skills/bash-defensive-patterns/`          |
| Frontend design        | `.agents/skills/frontend-design/`                  |

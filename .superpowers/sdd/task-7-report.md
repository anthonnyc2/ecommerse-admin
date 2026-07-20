# Task 7 report: regenerate Supabase TypeScript types

Status: completed with manual fallback patch.

## Command path

Attempted the requested generation commands in order:

1. `pnpm db:types` — failed because the installed pnpm 11 requires Node.js >= 22.13 and the environment has Node.js 20.19.2; pnpm then failed loading the `node:sqlite` built-in module.
2. `npx supabase gen types typescript --local` — failed because the npm Supabase package has no matching CLI binary for `darwin-arm64`.
3. `pnpm exec supabase gen types typescript --local` — failed with the same pnpm 11 / Node.js 20 `node:sqlite` incompatibility.

Because all generation paths were unavailable, `src/infrastructure/supabase/types.ts` was manually patched to match the schema migrations and existing project conventions.

## Changes

Added to `/Users/anthonnycrespo/Proyectos/Raquel-Boutique/admin-rb/src/infrastructure/supabase/types.ts`:

- `InventoryLotOrigin`: `ORDER | ADJUSTMENT | LEGACY`
- `InventoryLotAllocationType`: `SALE | ADJUSTMENT`
- `InventoryLotAllocationMethod`: `LIVE_FIFO | BACKFILL_FIFO | ADJUSTMENT_FIFO`
- `DbInventoryLot` with all `inventory_lots` columns
- `DbInventoryLotAllocation` with all `inventory_lot_allocations` columns
- `DbCollectionRoi` with the legacy ROI fields plus `total_recovered_exact_bs`, `total_recovered_estimated_bs`, and `attribution_health: Json`
- Recursive `Json` type used by `attribution_health`

## Verification

`grep`/inspection confirmed all new declarations and `attribution_health: Json`. `git diff --check` passed.

## Commit

Pending at report-generation time; the required commit is created immediately after this report.

## Concerns

The type file is not a raw Supabase CLI dump because the CLI could not run in this environment. It follows the repository's existing interface-based schema convention and the exact column/enumeration definitions from migrations `20260720000001_inventory_lots.sql` and `20260720000004_collection_roi_view.sql`.

# FIFO Recovery Attribution Design

**Date:** 2026-07-20  
**Status:** Approved design, not implemented

## Context

`/collections` currently calculates `total_recovered_bs` by finding every variant that appears in a received or partially received purchase order for a collection, then summing every non-cancelled sale line for those variants. Because sales are linked only to `variant_id`, the same sale can contribute to multiple collections when a variant is reused.

The inventory model also stores only aggregate stock per variant. It does not record which purchase order supplied each unit sold, so exact recovery by purchase order cannot be derived from the current schema.

## Goals

1. Attribute each sold unit to exactly one inventory lot using FIFO.
2. Link order-sourced lots to one purchase order item and therefore one collection.
3. Calculate recovered amount from cash collected, not merely invoiced sales.
4. Prorate partial payments, sale-level discounts, and lot splits deterministically.
5. Sum purchase-order attribution into collection totals without double counting.
6. Reconstruct historical allocation deterministically and label it as estimated.
7. Preserve aggregate inventory behavior and the existing POS interaction.
8. Keep stock and lot allocation atomic under concurrent sales.

## Non-goals

- Do not replace the entire sale registration flow with one large RPC.
- Do not add manual collection selection to the POS.
- Do not show a new recovered-per-order UI in this change. Recovery is calculated internally by order and aggregated for the existing collection UI.
- Do not implement partial merchandise returns. The schema must support future allocation reversal, but the existing roadmap item remains separate.
- Do not add a materialized view or cache before measurements justify it.
- Do not make historical attribution appear exact when the source relationship was never stored.

## Approved decisions

| Decision                   | Choice                                              |
| -------------------------- | --------------------------------------------------- |
| Stock consumption          | FIFO by lot                                         |
| Cross-lot sale line        | Split across as many lots as required               |
| Meaning of recovered       | Cash collected for merchandise                      |
| Partial payment allocation | Proportional by net merchandise value               |
| Historical data            | Deterministic FIFO backfill, marked estimated       |
| Delivery                   | Two phases                                          |
| Data model                 | Explicit lots plus explicit allocations             |
| Sale atomicity             | Extend the existing database trigger                |
| Payment attribution        | Derived dynamically from `sales.amount_paid`        |
| Collection query           | One public `collection_roi` view with internal CTEs |
| Backfill safety            | Brief locked maintenance transaction                |
| Concurrency                | Strict row locks; do not use `SKIP LOCKED`          |
| Tests                      | Full Vitest integration coverage against Supabase   |
| Migration validation       | Hard invariants; abort on unexplained mismatch      |

## Existing capabilities to reuse

- `purchase_order_items` already identifies variant, purchase order, received quantity, and historical unit cost.
- `inventory_movements` already records RESTOCK, SALE, RETURN, and ADJUSTMENT events.
- `process_purchase_order_restock()` already owns purchase receipt stock changes.
- `process_sale_inventory()` already owns sale stock changes.
- `cancel_sale_full()` already provides an atomic cancellation boundary.
- `sales.amount_paid` is already maintained by the payment flow and used as collected cash in financial analytics.
- `collection_roi` is already the repository's aggregate source.
- Vitest integration tests already exercise real Supabase sale, payment, cancellation, and purchase receipt flows.

## Data model

### `inventory_lots`

One row represents one inbound stock lot.

| Column                                    | Purpose                                           |
| ----------------------------------------- | ------------------------------------------------- |
| `id uuid PK`                              | Lot identity                                      |
| `variant_id uuid NOT NULL`                | Variant stocked                                   |
| `source_movement_id uuid NOT NULL UNIQUE` | Inbound audit event that created the lot          |
| `purchase_order_item_id uuid NULL`        | Order source; null for legacy or adjustment stock |
| `origin_type text NOT NULL`               | `ORDER`, `ADJUSTMENT`, or `LEGACY`                |
| `initial_quantity integer NOT NULL`       | Quantity introduced by the inbound event          |
| `remaining_quantity integer NOT NULL`     | Quantity still available                          |
| `unit_cost_bs numeric NOT NULL`           | Cost snapshot for this lot                        |
| `received_at timestamptz NOT NULL`        | FIFO ordering timestamp                           |
| `created_at timestamptz NOT NULL`         | Audit timestamp                                   |

Constraints:

- `initial_quantity > 0`
- `remaining_quantity BETWEEN 0 AND initial_quantity`
- Order-origin lots require `purchase_order_item_id`.
- Non-order lots must not claim a purchase order item.
- `purchase_order_item_id` is not unique so the model supports multiple receipt events for one order item in the future.
- Foreign keys use `RESTRICT` where deleting the source would destroy attribution history.

### `inventory_lot_allocations`

One row records an outbound quantity consumed from one lot.

| Column                            | Purpose                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `id uuid PK`                      | Allocation identity                                                                   |
| `inventory_lot_id uuid NOT NULL`  | Consumed lot                                                                          |
| `inventory_movement_id uuid NULL` | Outbound SALE or ADJUSTMENT event; may be null only for ambiguous historical backfill |
| `sale_item_id uuid NULL`          | Sale line when `allocation_type = SALE`                                               |
| `quantity integer NOT NULL`       | Units consumed from this lot                                                          |
| `allocation_type text NOT NULL`   | `SALE` or `ADJUSTMENT`                                                                |
| `allocation_method text NOT NULL` | `LIVE_FIFO`, `BACKFILL_FIFO`, or `ADJUSTMENT_FIFO`                                    |
| `reversed_at timestamptz NULL`    | Marks a cancellation/reversal without deleting history                                |
| `created_at timestamptz NOT NULL` | Audit timestamp                                                                       |

Constraints:

- `quantity > 0`
- SALE allocations require `sale_item_id`.
- ADJUSTMENT allocations do not use a sale item and require `inventory_movement_id`.
- `LIVE_FIFO` allocations require both the sale item and outbound movement.
- `BACKFILL_FIFO` may omit `inventory_movement_id` when historical movement rows cannot be matched uniquely to a sale item.
- Active duplicate allocation pairs are prevented with partial unique indexes.
- Only allocations with `reversed_at IS NULL` consume lot balance or contribute recovery.
- A `CONSTRAINT TRIGGER` enforces `SUM(quantity WHERE reversed_at IS NULL) = sale_item.quantity` per active sale item at COMMIT time. Any deviation aborts the transaction.

### Sale deletion guard

`deletePurchaseOrder` is restricted to orders whose status is `PENDING` or `CANCELLED`. The repository checks this before issuing the delete and raises a domain-mappable error when a `RECEIVED` or `PARTIAL` order is targeted.

### Sale rollback error propagation

`RegisterSale.handleRollback` rethrows the underlying error so that any rollback failure surfaces to the caller. The current `console.error` is retained as a debug breadcrumb, but the rejection now propagates so that a miscompensated sale becomes visible to the POS operator instead of being silently lost.

### Security

- Enable RLS on both tables.
- Grant authenticated users `SELECT` only on lots and allocations so reports can run with `security_invoker = true`.
- Revoke direct authenticated `INSERT`, `UPDATE`, and `DELETE`; ledger mutations occur only through the approved trigger/RPC functions.
- Define mutating functions as `SECURITY DEFINER` with `SET search_path = public` and explicit ownership/grants.
- Grant `service_role` and `postgres` full access for migrations and integration tests.
- Create `collection_roi` with `security_invoker = true`.
- End every migration with explicit grants required by project conventions.

## Inventory flows

### Purchase receipt

`process_purchase_order_restock()` remains the source of truth. The trigger is extended to insert the RESTOCK movement first, then the lot, then update aggregate inventory and variant fields. This order preserves the `inventory_lots.source_movement_id` UNIQUE FK and keeps the write atomic.

The guard against re-firing remains but is updated so that transitioning from `PARTIAL` back to `RECEIVED` with new received units creates an additional FIFO lot for the difference instead of being a no-op. The new lot uses the current `received_at` timestamp so FIFO ordering reflects the actual receipt event.

```text
purchase order becomes RECEIVED/PARTIAL
  -> insert RESTOCK inventory movement for received delta
  -> insert ORDER inventory lot linked to movement + order item
  -> update aggregate inventory for received delta
  -> calculate purchase-order-item cost
  -> UPDATE purchase_order_items cost snapshot
  -> UPDATE product_variants cost fields
```

The lot and aggregate inventory write occur in the same trigger transaction.

### Positive adjustment

The existing multi-statement repository path is replaced by an atomic database adjustment function for lot-aware adjustments.

```text
positive adjustment
  -> update aggregate inventory
  -> insert ADJUSTMENT movement
  -> insert ADJUSTMENT lot without collection
```

Adjustment stock can be sold, but its recovery remains unattributed unless a future explicit reconciliation assigns it to an order.

### Negative adjustment

```text
negative adjustment
  -> lock aggregate inventory row
  -> lock FIFO lots for the variant
  -> insert ADJUSTMENT allocations across those lots
  -> decrement lot balances
  -> decrement aggregate inventory
  -> insert ADJUSTMENT movement
```

### Sale

The existing sale-item trigger is extended rather than moving stock logic into TypeScript.

```text
sale_item INSERT
  -> lock inventory row for variant
  -> guarded stock check: stock >= requested quantity
  -> select positive-balance lots ORDER BY received_at, id FOR UPDATE
  -> consume one or more lots FIFO
  -> insert allocation rows
  -> decrement each lot remaining_quantity
  -> decrement aggregate inventory
  -> insert negative SALE movement
```

All sale items in the batch insert execute inside the statement transaction. Any insufficient stock or lot mismatch aborts the item insert and its allocations.

Locks must wait for the oldest lot. `SKIP LOCKED` is intentionally excluded because it can consume newer collection stock while the oldest lot is temporarily locked.

### Sale cancellation

`cancel_sale_and_return_inventory()` is extended:

```text
cancel sale
  -> SELECT FOR UPDATE on inventory row, all active allocations, and their lots
  -> restore quantity to the exact original lots
  -> mark allocations reversed_at
  -> restore aggregate inventory
  -> insert RETURN movements
  -> mark sale CANCELLED
```

A return does not create a new FIFO lot. The original lot regains the units and keeps its original order. If the lot cannot absorb its original quantity without exceeding `initial_quantity`, the whole cancellation transaction is aborted so that the CHECK constraint never trips.

## Recovery formula

For each active, non-cancelled sale:

```text
merchandise_subtotal = SUM(sale_item.price * sale_item.quantity)
net_merchandise = MAX(merchandise_subtotal - sale.discount, 0)
effective_paid = LEAST(MAX(sale.amount_paid, 0), sale.total)
paid_ratio = effective_paid / sale.total
```

For each sale item:

```text
merchandise_share =
  gross_line_value / NULLIF(merchandise_subtotal, 0)

net_line_value =
  ROUND(gross_line_value * NULLIF(net_merchandise, 0) / NULLIF(merchandise_subtotal, 0), 2)

collected_line_value =
  ROUND(net_line_value * paid_ratio, 2)
```

For each active lot allocation:

```text
collected_lot_value =
  ROUND(collected_line_value * allocation.quantity / sale_item.quantity, 2)
```

Rules:

- If `sale.total <= 0` or merchandise subtotal is zero, recovered merchandise is zero. `paid_ratio` is computed only when `sale.total > 0`.
- If `effective_paid <= 0`, recovered merchandise is zero for that sale.
- Shipping is a separate component of `sale.total`; proportional payment allocation excludes its share from collection recovery because `merchandise_subtotal` excludes shipping.
- Discounts reduce merchandise value proportionally across sale lines.
- Each `net_line_value` and `collected_line_value` is rounded to two decimals at line level. Aggregates may differ from product-level totals by a residual of less than one cent; that residual is reported as `recovery_rounding_residual_bs` in the diagnostic query.
- Cancelled sales contribute zero.
- Allocations to `LEGACY` or `ADJUSTMENT` lots have no collection and contribute only to attribution-health diagnostics, never to a collection.
- `BACKFILL_FIFO` allocations linked to order lots contribute to `total_recovered_estimated_bs`, not to `total_recovered_exact_bs`.

The total attributed across collections can never exceed collected merchandise cash. It can be lower when cash belongs to unattributed stock.

## `collection_roi` view

Keep one public view. Use named CTEs internally:

1. `sale_totals` computes merchandise subtotal, net merchandise, effective paid, and paid ratio once per sale.
2. `active_sale_allocations` joins non-reversed SALE allocations to sale items and lots.
3. `order_recovery` calculates recovered cash grouped by purchase order.
4. `order_investment` calculates invested cost grouped by purchase order.
5. The final SELECT aggregates order rows by collection and calculates ROI.

The final collection fields remain compatible:

- `total_invested_bs`
- `total_recovered_bs`
- `total_recovered_exact_bs` — recovery from `LIVE_FIFO` allocations on `LIVE_FIFO` rows.
- `total_recovered_estimated_bs` — recovery from `BACKFILL_FIFO` allocations on order lots.
- `roi_percent`
- `attribution_health` — JSON describing unattributed recovery and rounding residual for diagnostics. The current UI only displays the total; the diagnostic columns support migration validation and future disclosure without another formula change. Unattributed recovery has no collection row and is reported only by the migration validation query.

## Historical backfill

The backfill runs in a locked maintenance transaction.

1. Lock sale-item, inventory, movement, purchase-order-item, lot, and allocation writes in a consistent order.
2. Create ORDER lots from historical RESTOCK events that can be tied to purchase order items.
3. Compute opening quantity per variant from current stock and signed movement history.
4. Create synthetic LEGACY inbound movements and lots for positive opening residuals.
5. Create ADJUSTMENT lots for positive adjustments not tied to purchase orders.
6. Replay all outbound events for each variant in one deterministic order by `created_at`, event kind, and UUID: non-cancelled sale items create `BACKFILL_FIFO` allocations; negative adjustments create `ADJUSTMENT_FIFO` allocations.
7. Treat cancelled sale and matching return history as net-zero allocation history.
8. Classify stock that cannot be tied to an order as LEGACY/ADJUSTMENT, never as a guessed collection.
9. Abort unless every invariant passes.

Required invariants:

- `inventory.stock = SUM(inventory_lots.remaining_quantity)` for every variant.
- Every non-cancelled sale-item quantity is fully allocated.
- Every allocation quantity is positive and no lot has a negative balance.
- Active allocations for a sale item sum exactly to its quantity.
- No sale item contributes to more than the collections reached by its explicit lot allocations.
- Sum of collection recovered amounts is less than or equal to collected merchandise cash.
- `total_recovered_bs = total_recovered_exact_bs + total_recovered_estimated_bs` for every collection.
- Rounding residual per collection stays within one cent.

## Deployment

### Phase 1: foundation and shadow data

- Add lot/allocation schema, constraints, indexes, RLS, grants, and helper functions.
- Extend restock, sale, adjustment, and cancellation database flows.
- Run the historical backfill under a brief write lock.
- Add integration tests for the new ledger and invariants.
- Keep the existing `collection_roi` visible to users during validation.
- Compare old totals, new candidate totals, estimated totals, and unattributed cash.

### Phase 2: activate reporting

- Replace `collection_roi` with the approved CTE-based cash-recovery formula.
- Update authoritative Supabase types and collection repository mappings for the exact and estimated diagnostic columns.
- Remove the silent `.catch(() => [])` from `/collections`.
- Make sale stock prechecks parallel while preserving the database trigger as authority.
- Add directed cancellation when initial payment insertion fails.
- Update collection, sale, payment, and cancellation integration tests.
- Update `docs/CONTEXT.md` and `docs/features/restock_process.md`.
- Run typecheck, lint, unit tests, integration tests, build, and query benchmark.

Rollback strategy:

- Phase 1 does not change visible collection totals and can be diagnosed before Phase 2.
- Phase 2 view replacement is reversible without deleting lot/allocation history.
- Never roll back by deleting attribution rows; retain the audit data and switch the view definition if needed.

## Error handling

| Failure                                                        | Required behavior                                                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Aggregate stock is insufficient                                | Abort sale-item insert with a domain-mappable stock error                                                     |
| Aggregate stock exists but lots do not reconcile               | Abort; report inventory-ledger inconsistency                                                                  |
| Concurrent sale holds oldest lot                               | Wait, then re-read locked balances and continue/fail deterministically                                        |
| Initial payment insert fails                                   | Invoke directed full cancellation to restore stock and lots; rethrow any rollback failure to the POS operator |
| Backfill cannot balance a variant                              | Abort migration; do not activate new view                                                                     |
| Collection view query fails                                    | Propagate to the existing Next.js global error boundary                                                       |
| Purchase order with attributed lots is deleted                 | Repository rejects with a domain-mappable error unless status is PENDING/CANCELLED                            |
| Cancel operation fails while restoring lots                    | Roll back the entire cancellation transaction so the sale stays COMPLETED with stock intact                   |
| Sale-item allocation sum diverges from line quantity at COMMIT | Constraint trigger aborts the transaction; user sees a domain-mappable stock/ledger error                     |

## Test strategy

Extend existing Vitest integration suites against real Supabase.

Critical scenarios:

- Order receipt creates an exact lot with the correct quantity, cost, and source.
- Order receipt after a prior PARTIAL state creates a follow-up lot for the additional quantity.
- One sale item consumes one lot.
- One sale item crosses two lots and two collections in FIFO order.
- Reusing a variant across collections never duplicates the same sold unit.
- Two concurrent sales for the final unit yield exactly one success.
- Full and partial payments update recovered cash proportionally.
- Sale discounts are prorated and shipping is excluded.
- Shipping-only sales and zero-total sales produce zero recovery and do not raise division errors.
- Cancellation restores the exact source lots and removes recovered cash.
- Cancellation that races against a third concurrent sale aborts instead of over-credting the lot.
- Positive and negative adjustments preserve aggregate/lot invariants.
- Backfill distinguishes exact live allocations, estimated historical FIFO allocations, and unattributed legacy/adjustment lots.
- Backfill is idempotent under rerun.
- RLS permits authenticated administrative reads and blocks unauthorized INSERT/UPDATE/DELETE on the ledger.
- Payment insertion failure triggers directed cancellation that propagates any failure.
- `/collections` surfaces repository errors instead of rendering empty data.

The reusable QA artifact is:

`~/.gstack/projects/anthonnyc2-admin-panel/anthonnycrespo-main-eng-review-test-plan-20260720-095719.md`

## Performance

Required indexes:

- Partial FIFO index on `inventory_lots (variant_id, received_at, id) WHERE remaining_quantity > 0`.
- `inventory_lots (purchase_order_item_id)`.
- `inventory_lot_allocations (sale_item_id)` for active sale allocations.
- `inventory_lot_allocations (inventory_lot_id)` for balance/reversal joins.
- `inventory_lot_allocations (inventory_movement_id)` for audit joins.
- `sale_items (sale_id)` for per-sale aggregation.

Before Phase 2, run `EXPLAIN ANALYZE` on `collection_roi` with seeded multi-collection, multi-lot, and payment history. The plan must avoid preventable full scans on lot/allocation joins. Do not add caching or materialization unless measured performance fails the agreed baseline.

## Expected scope

This is a medium-to-large database-centered change, not a rewrite.

Expected touched areas:

- 2 focused database migrations, one per phase.
- Supabase authoritative types.
- Sale, payment, inventory, and cancellation repository/use-case error paths.
- Collection page error behavior.
- `deletePurchaseOrder` repository guard.
- Purchase-receipt trigger extension for follow-up lots.
- Existing integration test suites for collections, sales, payments, cancellation, and adjustments.
- Architecture/restock documentation.

Estimated effort:

- Human team: approximately 8–10 engineering days including backfill validation iterations.
- Claude Code: approximately 4–5 focused sessions including design review, schema iteration, backfill validation, and Phase 2 wiring.

The larger scope comes from the selected semantics, exact FIFO, actual cash, partial-payment proration, historical reconstruction, the `deletePurchaseOrder` guard, the `PARTIAL→RECEIVED` re-FIFO support, and the trigger that enforces sale-item allocation sums. A small `collection_id` snapshot would remove duplicate display but would not correctly attribute units that cross purchase orders.

## Success criteria

- A sold unit contributes to at most one purchase order and one collection.
- A sale line can split across lots without duplicated quantity or recovered cash.
- Collection recovery reflects collected merchandise cash, not unpaid invoiced value or shipping.
- Cancellation and adjustments preserve aggregate stock and lot balances.
- Historical estimates are distinguishable from exact post-cutover allocations.
- All ledger invariants pass before the new view is activated.
- The existing `/collections` interaction remains unchanged while its numbers become trustworthy.

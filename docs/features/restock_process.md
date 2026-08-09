# Restock Process Documentation

This document describes the re-stock (purchase order) process used to replenish inventory in Raquel Boutique. It covers the full lifecycle from collection creation to stock availability.

---

## Overview

Inventory is restocked through **collections**. A collection groups one or more purchase orders from the same buying season (e.g., "Summer 2026"). Each purchase order tracks items ordered from a supplier, their costs in EUR, and the quantities actually received. When an order is marked as received, a database trigger automatically updates inventory and records the corresponding movements.

---

## Data Model

```
collections
  └── purchase_orders          (1 collection → N orders)
        └── purchase_order_items  (1 order → N line items)
              └── product_variants
                    ├── inventory                  (aggregate stock cache)
                    ├── inventory_movements        (audit trail)
                    ├── inventory_lots             (FIFO lot ledger - new)
                    └── inventory_lot_allocations  (FIFO consumption ledger - new)
```

### Key Tables

| Table                       | Purpose                                                         |
| --------------------------- | --------------------------------------------------------------- |
| `collections`               | Groups purchase orders by season                                |
| `purchase_orders`           | A single order from a supplier                                  |
| `purchase_order_items`      | Line items: variant, qty ordered, qty received, cost            |
| `inventory`                 | Aggregate stock per variant (cache derived from movements)      |
| `inventory_movements`       | Audit trail of all stock changes                                |
| `inventory_lots`            | **(new)** Per-lot ledger of inbound stock with FIFO ordering    |
| `inventory_lot_allocations` | **(new)** Per-sale-item attribution linking lots to consumption |

### Purchase Order Statuses

| Status      | Description                                                             |
| ----------- | ----------------------------------------------------------------------- |
| `PENDING`   | Order registered, waiting for arrival                                   |
| `PARTIAL`   | Some items received (`qty_received < qty_ordered` on at least one item) |
| `RECEIVED`  | All items fully received                                                |
| `CANCELLED` | Order cancelled (only allowed from `PENDING`)                           |

---

## Process Flow

### 1. Create Collection

- Admin creates a collection with a name and optional season label (e.g., `2026-VERANO`).
- Status starts as `OPEN`.
- Multiple purchase orders can be added to the same collection.

### 2. Register Purchase Order → `PENDING`

- Admin creates a purchase order within the collection.
- Inputs: supplier, order date, exchange rate (EUR→BOB), and line items (variant + `quantity_ordered` + `cost_eur`).
- All items start with `quantity_received = 0` and `cost_price_bs = 0`.
- Optionally registers a financial expense transaction (deducted from account balance).

### 3. Receive Purchase Order → `PARTIAL` or `RECEIVED`

- Admin fills in the actual quantities received per item and the real shipping cost (EUR).
- The repository updates each item's `quantity_received` and recalculates the order status:
  - Any item with `qty_received < qty_ordered` → `PARTIAL`
  - All items fully received → `RECEIVED`
- **Database trigger `process_purchase_order_restock` fires automatically** (see below).

### 4. Stock Available for Sales

- After the trigger runs, variants are available in `inventory` with updated stock.
- Normal sales flow decrements stock via a separate trigger (`process_sale_inventory`).

### 5. Cancel Purchase Order → `CANCELLED`

- Only allowed when status is `PENDING`.
- Does **not** affect inventory (no stock was added yet).
- Optionally reverts linked financial transactions.

---

## Database Trigger: `process_purchase_order_restock`

**Event:** `BEFORE UPDATE` on `purchase_orders`

**Fires when:** Status transitions to `RECEIVED` or `PARTIAL` from any other state (transition guard `OLD.status NOT IN ('RECEIVED','PARTIAL')` prevents re-triggering).

**New ordering: movement → lot → aggregate inventory.** Per received item (`quantity_received > 0`), the trigger now executes four atomic steps in this exact order:

1. **Record RESTOCK movement first** (captures `v_movement_id`):

   ```sql
   INSERT INTO inventory_movements (variant_id, type, quantity, reference_id)
   VALUES (item.variant_id, 'RESTOCK', item.quantity_received, NEW.id)
   RETURNING id INTO v_movement_id;
   ```

2. **Calculate and store final unit cost in BOB** on the `purchase_order_items` row:

   ```
   cost_price_bs = (cost_eur + shipping_per_unit_eur) * exchange_rate
   shipping_per_unit_eur = total_shipping_eur / total_quantity_ordered
   ```

3. **Create a FIFO lot** linked to that movement:

   ```sql
   INSERT INTO inventory_lots (
       variant_id, source_movement_id, purchase_order_item_id,
       origin_type, initial_quantity, remaining_quantity,
       unit_cost_bs, received_at
   ) VALUES (
       item.variant_id, v_movement_id, item.purchase_order_item_id,
       'ORDER', item.quantity_received, item.quantity_received,
       (item.cost_eur + v_shipping_per_unit) * item.exchange_rate,
       COALESCE(NEW.received_date::timestamptz, now())
   );
   ```

   The lot's `origin_type = 'ORDER'` ties it to the purchase order item; the `source_movement_id` UNIQUE constraint prevents duplicate lots for the same movement.

4. **Increment aggregate inventory stock** (cache derived from movements):

   ```sql
   INSERT INTO inventory (variant_id, stock, updated_at)
   VALUES (item.variant_id, item.quantity_received, now())
   ON CONFLICT (variant_id)
   DO UPDATE SET stock = inventory.stock + EXCLUDED.stock, updated_at = now();
   ```

5. **Set `received_date`** on the purchase order if not already set.

> **Important:** The movement-first ordering is deliberate. Each `inventory_lots` row references its source `inventory_movements` row via `source_movement_id`; the trigger ensures that the lot ledger is always derivable from the movement audit trail. `inventory.stock` becomes a denormalized cache that is kept in sync by all four triggers.

> **Important:** If a received order somehow reverts to `PENDING`, the trigger does **not** automatically reverse the inventory. A manual `ADJUSTMENT` movement would be required.

---

## FIFO Lot Consumption on Sales: `process_sale_inventory`

When a sale item is inserted, the trigger `process_sale_inventory` consumes inventory_lots in **FIFO order** to produce exact per-collection ROI attribution. The flow is:

1. **Aggregate stock guard** — `SELECT stock FROM inventory WHERE variant_id = NEW.variant_id` must be `>= NEW.quantity`. If not, the trigger aborts with `Insufficient stock for variant %`.

2. **Lock and walk lots FIFO** — `SELECT … FROM inventory_lots WHERE variant_id = NEW.variant_id AND remaining_quantity > 0 ORDER BY received_at ASC, id ASC FOR UPDATE`. The `(variant_id, received_at, id)` partial index `inventory_lots_fifo_idx` makes this an index-only range scan.

3. **Allocate per lot** — for each lot, take `LEAST(lot.remaining_quantity, v_remaining)` and write one row to `inventory_lot_allocations` with `allocation_type = 'SALE'` and `allocation_method = 'LIVE_FIFO'`. The `inventory_movement_id` is intentionally left NULL at this point.

4. **Decrement lot balance** — `UPDATE inventory_lots SET remaining_quantity = remaining_quantity - v_take`.

5. **Exhaustion guard** — if `v_remaining > 0` after the loop (lot ledger is short even though aggregate stock looked OK), abort with `No lots available for variant % (short by %)`. This catches scenarios where the lot ledger drifts from `inventory.stock`.

6. **Decrement aggregate stock** — `UPDATE inventory SET stock = stock - NEW.quantity`.

7. **Record the SALE movement** — `INSERT INTO inventory_movements` and capture its `id`.

8. **Backfill the movement id on the allocations** — `UPDATE inventory_lot_allocations SET inventory_movement_id = v_movement_id WHERE sale_item_id = NEW.id AND allocation_method = 'LIVE_FIFO' AND inventory_movement_id IS NULL`.

### FIFO variants

- **`LIVE_FIFO`** — allocations produced by `process_sale_inventory` for sales **after** the migration lands. They count as `total_recovered_exact_bs` in the `collection_roi` view.
- **`BACKFILL_FIFO`** — allocations produced by migration `20260720000003_backfill_lots.sql` to attribute pre-existing sales to historical lots. They count as `total_recovered_estimated_bs`.
- **`ADJUSTMENT_FIFO`** — allocations produced by the `adjust_inventory_negative` RPC for manual stock corrections. They do not contribute to ROI recovery.

### Cancellation reversal: `cancel_sale_and_return_inventory`

When a sale is cancelled, the RPC walks every active allocation of that sale (`reversed_at IS NULL`), restores `inventory_lots.remaining_quantity`, marks `inventory_lot_allocations.reversed_at = now()`, decrements `inventory.stock` per variant, and inserts `RETURN` movements. The constraint trigger `trg_check_sale_item_allocation_sum` ensures the allocation sum stays consistent with each `sale_item.quantity` through the reversal.

### Stock invariant

A deferred constraint trigger (`trg_check_sale_item_allocation_sum`, `DEFERRABLE INITIALLY DEFERRED`) runs after every insert/update/delete on `inventory_lot_allocations`. It enforces that for each `sale_item`, `SUM(quantity) WHERE reversed_at IS NULL = sale_item.quantity`. If they diverge, the transaction is aborted — making the lot ledger self-validating across the whole sale lifecycle.

---

## ROI Tracking

The `collection_roi` SQL view calculates return on investment per collection in real time, attributed to specific purchase order items through the FIFO lot ledger:

| Metric                         | Formula                                                                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| `total_invested_bs`            | `Σ (cost_price_bs × quantity_received)` over all PO items in the collection                  |
| `total_recovered_exact_bs`     | `Σ allocation_value WHERE allocation_method = 'LIVE_FIFO'`                                   |
| `total_recovered_estimated_bs` | `Σ allocation_value WHERE allocation_method = 'BACKFILL_FIFO'`                               |
| `total_recovered_bs`           | `total_recovered_exact_bs + total_recovered_estimated_bs` (always)                           |
| `roi_percent`                  | `(total_recovered_bs / total_invested_bs) × 100` (0 if no investment)                        |
| `attribution_health`           | `jsonb` with `unattributed_recovered_bs` (lots without a PO item) and `rounding_residual_bs` |

The admin UI shows a color-coded ROI bar per collection:

- Red: ROI < 60%
- Amber: 60% – 99%
- Green: ≥ 100%

---

## Inventory Movement Types

All stock changes are recorded in `inventory_movements` for a full audit trail:

| Type         | Trigger                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| `RESTOCK`    | Purchase order received (this flow) — followed by lot + aggregate write                                       |
| `SALE`       | Sale item inserted — followed by FIFO lot allocation + aggregate write                                        |
| `RETURN`     | Sale cancelled — restores lots and aggregate stock                                                            |
| `ADJUSTMENT` | Manual stock correction (positive creates an `ADJUSTMENT` lot; negative consumes FIFO with `ADJUSTMENT_FIFO`) |

Every movement of type `RESTOCK`, `SALE`, and positive `ADJUSTMENT` is paired with a corresponding row in `inventory_lots` (the source) or `inventory_lot_allocations` (the consumer). Negative adjustments do not create lots but consume existing FIFO lots via `ADJUSTMENT_FIFO` allocations.

---

## Process Diagram

```mermaid
flowchart TD
    Start([Admin visits /collections]) --> CreateCol[Create Collection\nname + season]
    CreateCol --> ColOpen{Collection\nstatus: OPEN}

    ColOpen --> CreatePO[Register Purchase Order\nsupplier · items · cost_eur · exchange_rate]
    CreatePO --> POPending[Purchase Order\nstatus: PENDING\nqty_received = 0]

    POPending --> |Order arrives| ReceiveFlow[Admin fills received quantities\n+ actual shipping_eur]

    ReceiveFlow --> CheckQty{All items\nfully received?}
    CheckQty -- No --> POPartial[status: PARTIAL]
    CheckQty -- Yes --> POReceived[status: RECEIVED]

    POPartial --> Trigger
    POReceived --> Trigger

    Trigger["🔁 DB Trigger: process_purchase_order_restock\n———————————————————\n① INSERT inventory_movements type=RESTOCK\n② UPDATE purchase_order_items.cost_price_bs\n③ INSERT inventory_lots (ORDER lot)\n④ UPSERT inventory.stock\n⑤ SET received_date"]

    Trigger --> StockAvailable[Stock available\nfor sales]

    StockAvailable --> Sale[Sale registered\n→ trigger: process_sale_inventory\n→ FIFO lot consumption (LIVE_FIFO allocations)\n→ movement: SALE]
    StockAvailable --> ROI[collection_roi view\nupdates in real time\n(exact + estimated + attribution_health)]

    POPending --> |Cancel| POCancelled[status: CANCELLED\nno inventory impact]

    ColOpen --> |All done| ClosedCol[Collection status: CLOSED]
```

---

## Known Limitations

1. **No UI to receive remaining items on a `PARTIAL` order.** Once partial, a new purchase order must be created for the missing units.
2. **Cancellation only works from `PENDING`.** A received order cannot be cancelled — it can be _reversed_ instead (see below), which is a distinct, stricter operation.
3. ~~No stock reversion if an order regresses from `RECEIVED` to `PENDING`~~ — **resolved**: `ReversePurchaseOrder` (RPC `reverse_purchase_order_full`) reverses stock, deletes the order's FIFO lots, and moves the order to a new terminal status `REVERSED` (not back to `PENDING`). It's blocked entirely — no partial reversal — if any unit from the order was already sold or adjusted; see `docs/architecture/CONTEXT.md` §10.D.
4. **Deletion blocked for `RECEIVED` / `PARTIAL` orders.** The `DeletePurchaseOrder` use case throws `OrderDeletionForbiddenError` for any order in those statuses, because doing so would orphan attributed FIFO lots in `inventory_lots`. Operators must reverse the order first (or cancel it, if still `PENDING`) before retrying the delete — a `REVERSED` order has no lots left, so it isn't blocked by this guard.
5. **Lot ledger must remain consistent with `inventory.stock`.** The deferred constraint trigger `trg_check_sale_item_allocation_sum` aborts the transaction if any `sale_item.quantity` diverges from the sum of its active allocations, so any code path that mutates lots outside the FIFO triggers must go through `adjust_inventory_lot_aware` to stay consistent.

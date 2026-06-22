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
                    └── inventory
                    └── inventory_movements
```

### Key Tables

| Table                  | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `collections`          | Groups purchase orders by season                     |
| `purchase_orders`      | A single order from a supplier                       |
| `purchase_order_items` | Line items: variant, qty ordered, qty received, cost |
| `inventory`            | Current stock per variant (one row per variant)      |
| `inventory_movements`  | Audit trail of all stock changes                     |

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

**Fires when:** Status transitions to `RECEIVED` or `PARTIAL` from any other state (transition guard prevents re-triggering).

**Actions per received item (`quantity_received > 0`):**

1. **Increment inventory stock:**

   ```sql
   INSERT INTO inventory (variant_id, stock) VALUES (variant_id, qty_received)
   ON CONFLICT (variant_id) DO UPDATE SET stock = stock + qty_received
   ```

2. **Calculate and store final unit cost in BOB:**

   ```
   cost_price_bs = (cost_eur + shipping_per_unit_eur) * exchange_rate
   shipping_per_unit_eur = total_shipping_eur / total_quantity_ordered
   ```

3. **Record RESTOCK movement:**

   ```sql
   INSERT INTO inventory_movements (variant_id, type, quantity, reference_id)
   VALUES (variant_id, 'RESTOCK', quantity_received, purchase_order_id)
   ```

4. **Update variant cost fields** (`cost_eur`, `cost_price_bs`, `exchange_rate`).

5. **Set `received_date`** if not already set.

> **Important:** If a received order somehow reverts to `PENDING`, the trigger does **not** automatically reverse the inventory. A manual `ADJUSTMENT` movement would be required.

---

## ROI Tracking

The `collection_roi` SQL view calculates return on investment per collection in real time:

| Metric               | Formula                                               |
| -------------------- | ----------------------------------------------------- |
| `total_invested_bs`  | `Σ (cost_price_bs × quantity_received)`               |
| `total_recovered_bs` | `Σ sale_price × qty_sold` (excluding cancelled sales) |
| `roi_percent`        | `(total_recovered_bs / total_invested_bs) × 100`      |

The admin UI shows a color-coded ROI bar per collection:

- Red: ROI < 60%
- Amber: 60% – 99%
- Green: ≥ 100%

---

## Inventory Movement Types

All stock changes are recorded in `inventory_movements` for a full audit trail:

| Type         | Trigger                             |
| ------------ | ----------------------------------- |
| `RESTOCK`    | Purchase order received (this flow) |
| `SALE`       | Sale item inserted                  |
| `RETURN`     | Sale cancelled                      |
| `ADJUSTMENT` | Manual stock correction             |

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

    Trigger["🔁 DB Trigger: process_purchase_order_restock\n———————————————————\n① inventory.stock += quantity_received\n② cost_price_bs = cost_eur + shipping/unit × rate\n③ INSERT inventory_movements type=RESTOCK\n④ UPDATE product_variants cost fields\n⑤ SET received_date"]

    Trigger --> StockAvailable[Stock available\nfor sales]

    StockAvailable --> Sale[Sale registered\n→ trigger: stock decremented\n→ movement: SALE]
    StockAvailable --> ROI[collection_roi view\nupdates in real time]

    POPending --> |Cancel| POCancelled[status: CANCELLED\nno inventory impact]

    ColOpen --> |All done| ClosedCol[Collection status: CLOSED]
```

---

## Known Limitations

1. **No UI to receive remaining items on a `PARTIAL` order.** Once partial, a new purchase order must be created for the missing units.
2. **Cancellation only works from `PENDING`.** A received order cannot be "un-received" through the UI; stock corrections require a manual `ADJUSTMENT`.
3. **No stock reversion if an order regresses from `RECEIVED` to `PENDING`** — the trigger only fires on the forward transition.

# Codebase Review — admin-rb

Date: 2026-05-27
Scope: Full project analysis for planned improvements

---

## 🔴 High Priority

### 1. Pervasive `as unknown as` casts (71 instances)

Every Supabase repository bypasses TypeScript with `as unknown as DbType` — this defeats type safety from `supabase-js`.

**Files and examples:**

- `src/infrastructure/supabase/SupabaseSaleRepository.ts` — lines 68, 99, 139, 196, 317
- `src/infrastructure/supabase/SupabaseProductRepository.ts` — lines 137, 227, 301, 339, 361, 369, 449, 488, 645
- `src/infrastructure/supabase/SupabaseInventoryRepository.ts` — lines 59, 159, 197

**Fix:** Use `supabase gen types --linked` to generate proper types, or validate responses with `zod` instead of casting.

---

### 2. `CancelPurchaseOrder` — non-atomic rollback

**File:** `src/core/use-cases/CancelPurchaseOrder.ts`

Calls `cancelPurchaseOrder` then `deleteTransactionByReference` separately. If the second fails, the PO is cancelled but the ledger mutation is orphaned.

This is the same anti-pattern that `CancelSale` already fixed by using a SQL RPC (`cancel_sale_and_return_inventory`).

**Fix:** Create a DB-level RPC function for cancelling POs atomically.

---

### 3. `recalculateRunningBalances` — N+1 query anti-pattern

**File:** `src/infrastructure/supabase/SupabaseFinancialRepository.ts:357-384`

Fetches all transactions, then issues individual `UPDATE` queries in a `for` loop. Called from 5 places (`createTransaction`, `deleteTransactionByReference`, `updateTransaction`, `deleteTransaction`, `upsertExpenseTransaction`).

**Fix:** Rewrite as a single `UPDATE ... FROM` batched query or use a temp table.

---

### 4. `mapSale` duplicated inline in `getSaleById`

**File:** `src/infrastructure/supabase/SupabaseSaleRepository.ts`

- Lines 142-175: `private mapSale(item)` method
- Lines 198-230: Same mapping logic duplicated inline in `getSaleById()`

**Fix:** Call `this.mapSale(typedData)` in `getSaleById` instead of duplicating.

---

## 🟡 Medium Priority

### 5. `eslint-config-next` version mismatch

**File:** `package.json:56`

| Package              | Version   |
| -------------------- | --------- |
| `next`               | `^16.2.1` |
| `eslint-config-next` | `16.1.6`  |

**Fix:** Align to `16.2.1`.

---

### 6. Mixed Spanish/English error messages

Use-cases inconsistently mix languages. A centralized message store exists at `src/lib/messages.ts` but is barely referenced.

**English examples:**

- `RegisterSale.ts:68` — `"A sale must contain at least one item"`
- `CreateProduct.ts:16` — `"Product name is required"`

**Spanish examples:**

- `RegisterSale.ts:75` — `"El descuento no puede ser mayor al subtotal de los artículos"`
- `RegisterExpense.ts:19` — `"El monto del gasto debe ser mayor a cero."`
- `ImportPurchaseOrderCsv.ts` — all messages in Spanish

**Also:** `UpdatePurchaseOrder.ts:31` hardcodes `"Debes agregar al menos un producto al pedido."` when `MESSAGES.ERRORS.PO_REQUIRED_ITEMS` already has the same string.

**Fix:** Either consolidate all messages in `lib/messages.ts` and reference them, or pick one language.

---

### 7. Missing unit tests for use-cases

| Use Case                 | File                                           |
| ------------------------ | ---------------------------------------------- |
| `GetCatalogProducts`     | `src/core/use-cases/GetCatalogProducts.ts`     |
| `GetProductDetails`      | `src/core/use-cases/GetProductDetails.ts`      |
| `GetPublicProductBySlug` | `src/core/use-cases/GetPublicProductBySlug.ts` |
| `GetAllStock`            | `src/core/use-cases/GetAllStock.ts`            |
| `DeletePurchaseOrder`    | `src/core/use-cases/DeletePurchaseOrder.ts`    |
| `GetCustomerBalance`     | `src/core/use-cases/GetCustomerBalance.ts`     |

---

### 8. No tests for core UI components

| Component     | File                             |
| ------------- | -------------------------------- |
| `Button`      | `src/components/ui/Button.tsx`   |
| `Input`       | `src/components/ui/Input.tsx`    |
| `TextArea`    | `src/components/ui/TextArea.tsx` |
| `Pagination`  | `src/components/Pagination.tsx`  |
| `ImageUpload` | `src/components/ImageUpload.tsx` |

---

### 9. `ImportPurchaseOrderCsv` — excessive complexity

**File:** `src/core/use-cases/ImportPurchaseOrderCsv.ts`

- 357 lines across 14 methods
- Handles CSV parsing, product creation, variant matching, SKU generation, brand checks, duplicate detection, financial rollback
- Cognitive complexity well above the SonarJS limit of 15

**Fix:** Break into smaller use-cases or a dedicated import service.

---

### 10. `@ts-expect-error` in production code

**File:** `src/app/(admin)/expenses/stats/StatsClient.tsx`

- Line 172: `// @ts-expect-error - Recharts type mismatch`
- Line 217: `// @ts-expect-error - Recharts type mismatch`

**Fix:** Use properly typed Recharts components or wrapper interfaces.

---

## 🔵 Low Priority

### 11. `Customer` entity misplaced

**File:** `src/core/domain/entities/Sale.ts:1-9`

The `Customer` interface is defined inside `Sale.ts` instead of its own `Customer.ts` file.

---

### 12. `PaymentMethod` import direction violates Clean Architecture

**File:** `src/core/domain/entities/Sale.ts:10`

```ts
import { PaymentMethod } from "@/lib/sales-constants";
```

Domain entities should not depend on `lib/` (utility layer). The type should be defined in the domain layer.

---

### 13. `console.log/error` in production code (22 instances)

The following files use `console.*` instead of `Sentry.captureException` (Sentry is already wired):

- `src/core/use-cases/RegisterSale.ts:176`
- `src/components/ImageUpload.tsx:49,55,67`
- `src/components/ColorSelect.tsx:63`
- `src/components/CategorySelect.tsx:55`
- `src/app/(admin)/tickets/actions.ts:36`
- `src/app/(admin)/finances/ledger/LedgerClient.tsx:59`
- `src/app/(admin)/finances/[accountId]/AccountDetailClient.tsx:133`
- `src/app/(admin)/expenses/page.tsx:47`
- `src/app/(admin)/collections/[id]/actions.ts:228`
- `src/lib/revalidate.ts:8,19`

---

### 14. Non-standard Supabase env var name

Standard Supabase convention uses `NEXT_PUBLIC_SUPABASE_ANON_KEY`. This project uses `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` across:

- `src/infrastructure/supabase/server.ts:9`
- `src/infrastructure/supabase/client.ts:6`
- `src/middleware.ts:50`
- `.env.example:2`

---

### 15. README says Next.js 15, actual is Next.js 16

**File:** `README.md:39` — says "Next.js 15" but `package.json` has `next ^16.2.1`.

---

### 16. `.storybook/` is an empty skeleton

Directory exists but contains zero files. No `@storybook/*` dependencies in `package.json`. No story files anywhere.

**Decision needed:** Either delete the directory or set up Storybook properly.

---

### 17. `DbSalesMetricRow` — duplicate union branches

**File:** `src/infrastructure/supabase/SupabaseSaleRepository.ts:8-39`

Lines 17-27 and 28-38 are identical union branches — a copy-paste artifact.

---

### 18. `createClient` name collision

Both `src/infrastructure/supabase/server.ts` and `src/infrastructure/supabase/client.ts` export a function named `createClient`. While the contexts don't overlap, this can cause import confusion.

**Fix:** Rename to `createServerClient` / `createBrowserClient` respectively.

---

### 19. `formatCurrency` uses mixed locale formatting

**File:** `src/lib/utils/currency.ts`

- BOB uses `es-BO` locale (dot thousands separator: `Bs. 1.234,56`)
- USD uses `en-US` locale (comma thousands separator: `$1,234.56`)

Two different number formatting conventions in the same UI may confuse users.

---

### 20. `@types/node` version behind Node runtime

`package.json:49` has `@types/node ^20`, but `.nvmrc` specifies Node v24.13.1.

---

### 21. Missing integration tests

| Area                              | Missing             |
| --------------------------------- | ------------------- |
| `SupabaseExpenseRepository`       | No integration test |
| `SupabaseFinancialRepository`     | No integration test |
| `ConfirmPurchaseReceipt` use case | No integration test |
| `CancelPurchaseOrder` use case    | No integration test |
| `GetAllStock` use case            | No integration test |
| `DeletePurchaseOrder` use case    | No integration test |

---

### 22. Test descriptions in Spanish mixed with English assertions

All test files in `src/core/use-cases/` use Spanish `describe`/`it` blocks (e.g., `"debería lanzar un error..."`) while some assertion messages are in English. Makes test output inconsistent.

---

## Summary

| Priority  | Count | Key areas                                              |
| --------- | ----- | ------------------------------------------------------ |
| 🔴 High   | 4     | Type casts, atomicity, N+1 query, duplicated mapping   |
| 🟡 Medium | 6     | Config drift, i18n, test gaps, complexity, TS errors   |
| 🔵 Low    | 12    | Structure, naming, logging, docs, env vars, formatting |

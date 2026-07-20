# Performance Baseline - Phase 1

## Measurement Methodology

### Tools

- **Browser DevTools** → Network tab → TTFB and total load time
- **Supabase Dashboard** → Query Inspector → Number of queries per page
- **Next.js DevTools** → Server component timing

### Test Pages

1. `/sales/[id]` — Sale detail (most critical)
2. `/dashboard` — Dashboard
3. `/sales` — Sales list
4. `/products/[id]` — Product detail
5. `/customers/[id]/detail` — Customer detail

---

## BEFORE Phase 1 (Record these metrics)

### /sales/[id] (Sale Detail)

- **Queries:** \_\_\_ (expected: 4+ including getAllProducts + getAllCustomers)
- **Payload:** 9 KB
- **TTFB:** 122 ms
- **Total Load:** 3291 ms

### /dashboard

- **Queries:** \_\_\_ (expected: 6+ including duplicate getAllSales)
- **Payload:** 4 KB
- **TTFB:** 61 ms
- **Total Load:** 998 ms

### /products/[id]

- **Queries:** \_\_\_ (expected: 2x getProductById due to duplicate)
- **Payload:** 9 KB
- **TTFB:** 57 ms
- **Total Load:** 933 ms

### /customers/[id]/detail

- **Queries:** \_\_\_ (expected: 2x getCustomerById + getAllSales)
- **Payload:** 9 KB
- **TTFB:** 59 ms
- **Total Load:** 1620 ms

---

## AFTER Phase 1 (Expected improvements)

### /sales/[id]

- **Queries:** 2-3 (sale + payments + targeted variants)
- **Payload:** ~80% reduction
- **Expected improvement:** 50-70% faster

### /dashboard

- **Queries:** 3-4 (no duplicates, count instead of all customers)
- **Payload:** ~60% reduction
- **Expected improvement:** 40-50% faster

### /products/[id]

- **Queries:** 1 (deduplicated)
- **Expected improvement:** 50% faster (half the queries)

### /customers/[id]/detail

- **Queries:** 2 (deduplicated customer + sales)
- **Expected improvement:** 50% faster

---

## Database Indexes Added

| Index                                   | Table                  | Columns                     | Purpose                      |
| --------------------------------------- | ---------------------- | --------------------------- | ---------------------------- |
| idx_sales_created_at                    | sales                  | created_at DESC             | Date filtering/sorting       |
| idx_sales_status_created_at             | sales                  | status, created_at DESC     | Status filtering + date sort |
| idx_sale_items_sale_id                  | sale_items             | sale_id                     | Join optimization            |
| idx_products_category_id                | products               | category_id                 | Category filtering           |
| idx_products_created_at                 | products               | created_at DESC             | Date sorting                 |
| idx_product_variants_color_id           | product_variants       | color_id                    | Color filtering              |
| idx_product_images_color_id             | product_images         | color_id                    | Color filtering              |
| idx_financial_tx_account_created        | financial_transactions | account_id, created_at DESC | Account queries              |
| idx_inventory_movements_variant_created | inventory_movements    | variant_id, created_at DESC | Movement queries             |

---

## Code Changes Summary

### 1. Deduplicated Queries (React cache())

- [ ] SupabaseSaleRepository.getSaleById
- [ ] SupabaseSaleRepository.getCustomerById
- [ ] SupabaseProductRepository.getProductById
- [ ] SupabaseInventoryRepository.getVariantDetail

### 2. Sale Detail Page Optimization

- [ ] Replace getAllProducts() with getVariantsByIds()
- [ ] Remove getAllCustomers() (lazy load via modal)

### 3. Dashboard Optimization

- [ ] Add getCustomerCount() method
- [ ] Add getRecentSales(limit) method
- [ ] Deduplicate getAllSales() call
- [ ] Update GetFinancialAnalytics to accept pre-fetched sales

---

## Notes

- Test with realistic data volume (100+ sales, 50+ products, 20+ customers)
- Clear browser cache between tests
- Use incognito mode to avoid extensions affecting metrics
- Record metrics at same time of day to minimize network variance

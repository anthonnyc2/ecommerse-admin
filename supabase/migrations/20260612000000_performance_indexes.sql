-- Performance indexes for high-traffic query patterns
-- These indexes address the most critical bottlenecks identified in the application

-- Sales table: date filtering and sorting (getAllSales, getPaginatedSales, dashboard analytics)
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON public.sales(created_at DESC);

-- Sales table: composite for status filtering + date sort (getPaginatedSales with status filter)
CREATE INDEX IF NOT EXISTS idx_sales_status_created_at ON public.sales(status, created_at DESC);

-- Sale items: join optimization for sale detail pages (getSaleById joins sale_items via sale_id)
CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items(sale_id);

-- Products: category filtering (getAllCategories, product list filtering)
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);

-- Products: date sorting (getAllProducts, getCatalogProducts)
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);

-- Product variants: color filtering (catalog filters, variant queries)
CREATE INDEX IF NOT EXISTS idx_product_variants_color_id ON public.product_variants(color_id);

-- Product images: color filtering (deleteColor checks for associated images)
CREATE INDEX IF NOT EXISTS idx_product_images_color_id ON public.product_images(color_id);

-- Financial transactions: composite for account queries with date ordering
-- (getPaginatedTransactions, recalculateRunningBalances, getLatestRunningBalance)
CREATE INDEX IF NOT EXISTS idx_financial_tx_account_created
  ON public.financial_transactions(account_id, created_at DESC);

-- Inventory movements: composite for variant queries with date ordering
-- (getMovementsByVariant, product detail page movements fetch)
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_created
  ON public.inventory_movements(variant_id, created_at DESC);

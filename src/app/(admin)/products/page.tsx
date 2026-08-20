import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import Link from "next/link";
import ProductsClient from "./ProductsClient";
import { Button } from "@/components/ui/Button";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Listado de Productos",
};

const ITEMS_PER_PAGE = 10;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    color?: string;
    status?: string;
    stock?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const resolvedSearch = await searchParams;
  const search = resolvedSearch.q || "";
  const category = resolvedSearch.category || "";
  const color = resolvedSearch.color || "";
  const status = (resolvedSearch.status as "active" | "inactive") || undefined;
  const stock = (resolvedSearch.stock as "low" | "out") || undefined;
  const sortBy = (resolvedSearch.sort as "recent" | "name" | "price-asc" | "price-desc") || "name";
  const currentPage = Number(resolvedSearch.page) || 1;

  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const [paginatedResult, stockMap, allCategories, allColors] = await Promise.all([
    repository
      .getPaginatedProducts({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        search,
        category,
        color,
        status,
        stockLevel: stock,
        sortBy,
      })
      .catch(() => ({ products: [], total: 0 })),
    inventoryRepo.getStockMap().catch(() => new Map<string, number>()),
    repository.getAllCategories().catch(() => []),
    repository.getAllColors().catch(() => []),
  ]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="sm:flex sm:items-center sm:justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Listado de Productos
          </h1>
          <p className="text-muted mt-1">Gestiona tu inventario, variantes y presencia visual.</p>
        </div>
        <div className="mt-6 sm:mt-0 flex items-center gap-4">
          <Button variant="primary" className="px-6 py-3">
            <Link href="/products/new">Nuevo Producto</Link>
          </Button>
        </div>
      </div>

      <ProductsClient
        products={paginatedResult.products}
        total={paginatedResult.total}
        currentPage={currentPage}
        search={search}
        category={category}
        color={color}
        status={status}
        stock={stock}
        sortBy={sortBy}
        itemsPerPage={ITEMS_PER_PAGE}
        stockMap={stockMap}
        categories={allCategories.map((c) => c.name).sort((a, b) => a.localeCompare(b, "es"))}
        colors={allColors.map((c) => c.name).sort((a, b) => a.localeCompare(b, "es"))}
      />
    </div>
  );
}

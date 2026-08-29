import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import InventoryClient from "./InventoryClient";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export const revalidate = 15;

export const metadata: Metadata = {
  title: "Control de Stock",
};

const ITEMS_PER_PAGE = 10;

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; stockStatus?: string; page?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const search = resolvedSearch.q || "";
  const stockStatus = (resolvedSearch.stockStatus as "in-stock" | "out-of-stock") || undefined;
  const currentPage = Number(resolvedSearch.page) || 1;

  const supabase = await createClient();
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);
  const role = await getCurrentRole(supabase);

  const [paginatedResult, allProducts] = await Promise.all([
    inventoryRepo
      .getPaginatedStock({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        search,
        stockStatus,
      })
      .catch(() => ({ stock: [], total: 0 })),
    productRepo.getAllProducts().catch(() => []),
  ]);

  const availableVariants = allProducts
    .filter((p) => p.active)
    .flatMap((p) =>
      p.variants.map((v) => ({
        variantId: v.id,
        productId: p.id,
        name: p.name,
        sku: v.sku,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stock: 0,
        color: v.color,
        size: v.size,
        imageUrl: p.images[0]?.url || null,
      })),
    );

  return (
    <InventoryClient
      initialStock={paginatedResult.stock}
      total={paginatedResult.total}
      currentPage={currentPage}
      search={search}
      stockStatus={stockStatus}
      itemsPerPage={ITEMS_PER_PAGE}
      availableVariants={availableVariants}
      canManageStock={isAdmin(role)}
    />
  );
}

import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import InventoryClient from "./InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const inventoryRepo = new SupabaseInventoryRepository();
  const productRepo = new SupabaseProductRepository();

  const [stockItems, allProducts] = await Promise.all([
    inventoryRepo.getAllStock().catch(() => []),
    productRepo.getAllProducts().catch(() => []),
  ]);

  // Only show variants from ACTIVE products in the restock dropdown
  const availableVariants = allProducts
    .filter((p) => p.active)
    .flatMap((p) =>
      p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: `${p.name} ${v.color ? `(${v.color})` : ""} ${v.size ? `[${v.size}]` : ""}`.trim(),
        images: p.images,
      })),
    );

  return (
    <InventoryClient
      initialStock={stockItems}
      availableVariants={availableVariants}
    />
  );
}

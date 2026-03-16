import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import InventoryClient from "./InventoryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Control de Stock",
};

export default async function InventoryPage() {
  const supabase = await createClient();
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);

  const [stockItems, allProducts] = await Promise.all([
    inventoryRepo.getAllStock().catch(() => []),
    productRepo.getAllProducts().catch(() => []),
  ]);

  // Only show variants from ACTIVE products in the restock dropdown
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
        stock: stockItems.find((s) => s.variantId === v.id)?.stock || 0,
        color: v.color,
        size: v.size,
        imageUrl: p.images[0]?.url || null,
      })),
    );

  return (
    <InventoryClient
      initialStock={stockItems}
      availableVariants={availableVariants}
    />
  );
}

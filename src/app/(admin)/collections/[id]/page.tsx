import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { getAccountsWithBalancesAction } from "../../finances/actions";
import CollectionDetailClient from "./CollectionDetailClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Detalle de Colección",
};

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const repo = new SupabaseCollectionRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const [collection, products, stock, allAccounts] = await Promise.all([
    repo.getById(id).catch(() => null),
    productRepo.getAllProducts().catch(() => []),
    inventoryRepo.getAllStock().catch(() => []),
    getAccountsWithBalancesAction().catch(() => []),
  ]);

  if (!collection) notFound();

  // Build variant list for the ProductSearch (all variants, including 0 stock)
  const allVariants = products
    .filter((p) => p.active)
    .flatMap((p) =>
      p.variants.map((v) => {
        const variantStock = stock.find((s) => s.variantId === v.id)?.stock || 0;
        return {
          variantId: v.id,
          productId: p.id,
          name: p.name,
          sku: v.sku,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          size: v.size,
          color: v.color,
          stock: variantStock,
          imageUrl: p.images[0]?.url || null,
        };
      })
    );

  return (
    <CollectionDetailClient collection={collection} allVariants={allVariants} allAccounts={allAccounts} />
  );
}

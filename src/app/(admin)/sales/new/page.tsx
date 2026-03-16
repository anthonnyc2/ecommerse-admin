import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';
import { SupabaseInventoryRepository } from '@/infrastructure/supabase/SupabaseInventoryRepository';

export const metadata: Metadata = {
  title: "Terminal de Punto de Venta",
};
import PosClient from './PosClient';

export default async function NewSalePage() {
  const supabase = await createClient();
  const saleRepo = new SupabaseSaleRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const [customersData, products, stock] = await Promise.all([
    saleRepo.getAllCustomers().catch(() => []),
    productRepo.getAllProducts().catch(() => []),
    inventoryRepo.getAllStock().catch(() => [])
  ]);

  const customers = customersData.map(c => ({
    id: c.id,
    name: c.name,
    phone: c.phone
  }));

  // Only show variants from active products that still have stock
  const availableVariants = products
    .filter(p => p.active)
    .flatMap(p => 
      p.variants.map(v => {
        const variantStock = stock.find(s => s.variantId === v.id)?.stock || 0;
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
          imageUrl: p.images[0]?.url || null
        };
      })
    ).filter(v => v.stock > 0); // Omit variants with absolutely 0 stock from the selector

  return <PosClient customers={customers} availableVariants={availableVariants} />;
}

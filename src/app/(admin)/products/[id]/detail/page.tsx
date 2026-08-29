import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { notFound } from "next/navigation";
import ProductDetailClient from "./ProductDetailClient";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const product = await repository.getProductById(id).catch(() => null);

  return {
    title: product ? `Producto: ${product.name}` : "Producto no encontrado",
  };
}

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const role = await getCurrentRole(supabase);

  const product = await repository.getProductById(id);

  if (!product) {
    notFound();
  }

  // Fetch current stock for all variants
  const variantIds = product.variants.map((v) => v.id);
  const { data: stockData } = await supabase
    .from("inventory")
    .select("variant_id, stock")
    .in("variant_id", variantIds);

  const stockMap = new Map<string, number>();
  let totalStock = 0;
  if (stockData) {
    stockData.forEach((s) => {
      stockMap.set(s.variant_id, s.stock);
      totalStock += s.stock;
    });
  }

  // Calculate Inventory Value & Expected Profit
  let inventoryValue = 0;
  let expectedProfit = 0;

  product.variants.forEach((v) => {
    const stock = stockMap.get(v.id) || 0;
    const cost = v.costPriceBs || 0;
    const price = v.price || 0;

    inventoryValue += cost * stock;
    if (price > cost) {
      expectedProfit += (price - cost) * stock;
    }
  });

  // Fetch Inventory Movements (for sales history and log)
  const { data: movementsData } = await supabase
    .from("inventory_movements")
    .select("*")
    .in("variant_id", variantIds)
    .order("created_at", { ascending: false });

  let unitsSold = 0;
  const variantSalesCount = new Map<string, number>();

  const movementsInfo = (movementsData || []).map((m) => {
    return {
      id: m.id,
      variantId: m.variant_id,
      type: m.type,
      quantity: m.quantity,
      createdAt: m.created_at,
    };
  });

  if (movementsData) {
    for (const m of movementsData) {
      if (m.type === "SALE") {
        const soldQty = Math.abs(m.quantity);
        unitsSold += soldQty;
        const currentCount = variantSalesCount.get(m.variant_id) || 0;
        variantSalesCount.set(m.variant_id, currentCount + soldQty);
      }
    }
  }

  // Determine Best Selling Variant
  let bestSellingVariantId: string | null = null;
  let maxSales = 0;
  variantSalesCount.forEach((sales, vId) => {
    if (sales > maxSales) {
      maxSales = sales;
      bestSellingVariantId = vId;
    }
  });

  const bestSellingVariant = bestSellingVariantId
    ? product.variants.find((v) => v.id === bestSellingVariantId) || null
    : null;

  let bestSellingVariantName = "N/A";
  if (bestSellingVariant) {
    const { sku, color } = bestSellingVariant;
    bestSellingVariantName = color ? `${sku} (${color})` : sku;
  }

  return (
    <ProductDetailClient
      product={product}
      stockMap={stockMap}
      kpis={{
        totalStock,
        inventoryValue,
        expectedProfit,
        unitsSold,
        bestSellingVariantName,
      }}
      movements={movementsInfo.slice(0, 20)} // Pass only the 20 most recent
      showCost={isAdmin(role)}
    />
  );
}

"use server";

import { createClient } from "@/infrastructure/supabase/server";
import { revalidatePath } from "next/cache";
import { SupabaseCollectionRepository } from "@/infrastructure/supabase/SupabaseCollectionRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { ProductVariant } from "@/core/domain/entities/Product";
import { generateProductCode, formatSKU } from "@/lib/sku";

function getRepo(supabase: Awaited<ReturnType<typeof createClient>>) {
  return new SupabaseCollectionRepository(supabase);
}

function stripAccents(str: string) {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normalize(str: string) {
  return stripAccents(str.toLowerCase()).trim();
}

export async function createPurchaseOrderAction(collectionId: string, formData: FormData) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const supplier = (formData.get("supplier") as string) || null;
  const orderDate = formData.get("orderDate") as string;
  const exchangeRate = parseFloat(formData.get("exchangeRate") as string);
  const shippingEurStr = formData.get("shippingEur") as string;
  const shippingEur = shippingEurStr ? parseFloat(shippingEurStr) : null;
  const notes = (formData.get("notes") as string) || null;
  const itemsJson = formData.get("items") as string;
  const items = JSON.parse(itemsJson) as { variantId: string; quantityOrdered: number; costEur: number }[];

  if (!items || items.length === 0) {
    return { error: "Debes agregar al menos un producto al pedido." };
  }

  try {
    await repo.createPurchaseOrder({ collectionId, supplier, orderDate, exchangeRate, shippingEur, notes, items });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

export async function updatePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  formData: FormData
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const supplier = (formData.get("supplier") as string) || null;
  const orderDate = formData.get("orderDate") as string;
  const exchangeRate = parseFloat(formData.get("exchangeRate") as string);
  const shippingEurStr = formData.get("shippingEur") as string;
  const shippingEur = shippingEurStr ? parseFloat(shippingEurStr) : null;
  const notes = (formData.get("notes") as string) || null;
  const itemsJson = formData.get("items") as string;
  const items = JSON.parse(itemsJson) as { variantId: string; quantityOrdered: number; costEur: number }[];

  if (!items || items.length === 0) {
    return { error: "Debes agregar al menos un producto al pedido." };
  }

  try {
    await repo.updatePurchaseOrder(orderId, { collectionId, supplier, orderDate, exchangeRate, shippingEur, notes, items });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

export async function receivePurchaseOrderAction(
  orderId: string,
  collectionId: string,
  formData: FormData
) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  const shippingEur = parseFloat(formData.get("shippingEur") as string) || 0;
  const itemsJson = formData.get("receivedItems") as string;
  const receivedItems = JSON.parse(itemsJson) as { itemId: string; quantityReceived: number }[];

  try {
    await repo.receivePurchaseOrder(orderId, { shippingEur, receivedItems });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

export async function cancelPurchaseOrderAction(orderId: string, collectionId: string) {
  const supabase = await createClient();
  const repo = getRepo(supabase);

  try {
    await repo.cancelPurchaseOrder(orderId);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido" };
  }

  revalidatePath(`/collections/${collectionId}`);
  return { success: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV IMPORT
// ─────────────────────────────────────────────────────────────────────────────

export interface CsvImportRow {
  productName: string;
  category: string;
  brand: string;
  color: string;
  size: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  costEur: number;
  quantity: number;
}

export interface CsvImportPayload {
  collectionId: string;
  supplier: string;
  orderDate: string;
  exchangeRate: number;
  shippingEur: number | null;
  notes: string | null;
  rows: CsvImportRow[];
}

export async function importCsvAction(payload: CsvImportPayload) {
  const supabase = await createClient();
  const productRepo = new SupabaseProductRepository(supabase);
  const collectionRepo = getRepo(supabase);

  const { collectionId, supplier, orderDate, exchangeRate, shippingEur, notes, rows } = payload;

  if (!rows || rows.length === 0) {
    return { error: "El archivo CSV está vacío." };
  }

  try {
    // 1. Load categories and colors for ID resolution
    const [categories, colors] = await Promise.all([
      productRepo.getAllCategories(),
      productRepo.getAllColors(),
    ]);

    const categoryMap = new Map(categories.map((c) => [normalize(c.name), c]));
    const colorMap = new Map(colors.map((c) => [normalize(c.name), c]));

    // 2. Group rows by product name (case-insensitive) to reuse products
    const productGroups = new Map<string, CsvImportRow[]>();
    for (const row of rows) {
      const key = normalize(row.productName);
      if (!productGroups.has(key)) productGroups.set(key, []);
      productGroups.get(key)!.push(row);
    }

    // 3. Load existing products to avoid duplicates
    const existingProducts = await productRepo.getAllProducts();
    const existingProductMap = new Map(
      existingProducts.map((p) => [normalize(p.name), p])
    );

    // 4. Create/find products and build variant list
    const orderItems: { variantId: string; quantityOrdered: number; costEur: number }[] = [];
    const missingColors = new Set<string>();

    for (const [productKey, productRows] of productGroups) {
      const firstRow = productRows[0];
      const categoryEntry = categoryMap.get(normalize(firstRow.category));
      const categoryName = categoryEntry?.name ?? stripAccents(firstRow.category).toUpperCase();
      const categoryId = categoryEntry?.id ?? null;
      const catCode = categoryEntry?.code ?? stripAccents(categoryName).slice(0, 3).toUpperCase();
      
      const productCode = generateProductCode();

      let productId: string;
      if (existingProductMap.has(productKey)) {
        productId = existingProductMap.get(productKey)!.id;
      } else {
        const slug =
          firstRow.productName
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "") +
          "-" +
          Date.now();

        const newProduct = await productRepo.createProduct({
          name: firstRow.productName.trim(),
          slug,
          description: null,
          category: categoryName,
          categoryId,
          brand: firstRow.brand || null,
          active: true,
        });
        productId = newProduct.id;
        existingProductMap.set(productKey, { ...newProduct, variants: [], images: [] });
      }

      // 5. Process variants for this product
      const existingVariants = existingProductMap.get(productKey)?.variants || [];
      
      // We'll group rows that belong to the same variant (Color + Size)
      const variantsToCreateMap = new Map<string, {
        variant: Omit<ProductVariant, "id" | "createdAt" | "updatedAt">;
        rows: CsvImportRow[];
      }>();

      for (const row of productRows) {
        const colorEntry = colorMap.get(normalize(row.color));
        if (!colorEntry) {
          missingColors.add(stripAccents(row.color.trim()).toUpperCase());
        }
        const colorName = colorEntry?.name ?? stripAccents(row.color.trim()).toUpperCase();
        const size = row.size?.trim() || null;
        const variantKey = `${normalize(colorName)}|${normalize(size || "")}`;

        // A. Try to find in DB
        const existing = existingVariants.find(v => 
          (normalize(v.color || "") === normalize(colorName)) && 
          ((normalize(v.size || "")) === normalize(size || ""))
        );

        if (existing) {
          orderItems.push({
            variantId: existing.id,
            quantityOrdered: row.quantity,
            costEur: row.costEur,
          });
        } else {
          // B. Not in DB, check if already in our creation batch
          if (variantsToCreateMap.has(variantKey)) {
            variantsToCreateMap.get(variantKey)!.rows.push(row);
          } else {
            // Use standard SKU formatting identical to manual registration
            const sku =
              row.sku.trim() ||
              formatSKU(catCode, productCode, colorName, size || "");

            const costPriceBs = row.costEur * exchangeRate;

            variantsToCreateMap.set(variantKey, {
              variant: {
                productId,
                sku,
                price: row.price,
                compareAtPrice: row.compareAtPrice,
                color: colorName,
                colorId: colorEntry?.id ?? null,
                size: size,
                costEur: row.costEur,
                shippingEur: 0,
                exchangeRate,
                costPriceBs,
              },
              rows: [row]
            });
          }
        }
      }

      // 6. Create all pending variants in one go
      if (variantsToCreateMap.size > 0) {
        const batch = Array.from(variantsToCreateMap.values());
        const createdVariants = await productRepo.createProductVariants(batch.map(b => b.variant));
        
        for (let i = 0; i < createdVariants.length; i++) {
          const cv = createdVariants[i];
          const originalRows = batch[i].rows;
          // Add all rows that correspond to this new variant
          for (const r of originalRows) {
            orderItems.push({
              variantId: cv.id,
              quantityOrdered: r.quantity,
              costEur: r.costEur,
            });
          }
        }
      }
    }

    // 6. Create the PENDING purchase order — NO inventory changes
    await collectionRepo.createPurchaseOrder({
      collectionId,
      supplier: supplier || null,
      orderDate,
      exchangeRate,
      shippingEur: shippingEur ?? null,
      notes: notes || "Importado desde CSV",
      items: orderItems,
    });

    const missingColorsList = Array.from(missingColors);
    revalidatePath(`/collections/${collectionId}`);
    return { 
      success: true, 
      warnings: missingColorsList.length > 0 ? missingColorsList : undefined 
    };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Error desconocido al importar." };
  }
}

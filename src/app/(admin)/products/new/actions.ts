"use server";

import * as Sentry from "@sentry/nextjs";
import { createClient } from "@/infrastructure/supabase/server";
import { CreateProduct } from "@/core/use-cases/CreateProduct";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { revalidateCatalog } from "@/lib/revalidate";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export async function createProductAction(prevState: unknown, formData: FormData) {
  try {
    const supabase = await createClient();
    const role = await getCurrentRole(supabase);
    // Un employee no puede setear costo al crear un producto: se fuerza a 0
    // en vez de aceptar lo que haya llegado en el FormData.
    const isEmployee = !isAdmin(role);

    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    const category = formData.get("category") as string;
    const categoryId = formData.get("categoryId") as string;
    const brand = formData.get("brand") as string;
    const active = formData.get("active") === "true";

    if (!category) {
      throw new Error("La categoría es obligatoria");
    }

    // Parse dynamic variants
    const skus = formData.getAll("variant_sku") as string[];
    const prices = formData.getAll("variant_price") as string[];
    const compareAtPrices = formData.getAll("variant_compare_at_price") as string[];
    const sizes = formData.getAll("variant_size") as string[];
    const colors = formData.getAll("variant_color") as string[];
    const colorIds = formData.getAll("variant_color_id") as string[];
    const costEurs = formData.getAll("variant_cost_eur") as string[];
    const shippingEurs = formData.getAll("variant_shipping_eur") as string[];
    const exchangeRates = formData.getAll("variant_exchange_rate") as string[];
    const costPriceBss = formData.getAll("variant_cost_price_bs") as string[];

    const variants = skus.map((sku, index) => ({
      sku,
      price: Number(prices[index]),
      compareAtPrice: compareAtPrices[index] ? Number(compareAtPrices[index]) : null,
      size: sizes[index] || null,
      color: colors[index] || null,
      colorId: colorIds[index] || null,
      costEur: isEmployee ? 0 : Number(costEurs[index] || 0),
      shippingEur: isEmployee ? 0 : Number(shippingEurs[index] || 0),
      exchangeRate: isEmployee ? 0 : Number(exchangeRates[index] || 0),
      costPriceBs: isEmployee ? 0 : Number(costPriceBss[index] || 0),
    }));

    // Parse images from JSON
    const imagesJson = formData.get("images_json") as string;
    const imagesRaw = imagesJson ? JSON.parse(imagesJson) : [];
    const images = imagesRaw.map(
      (img: { url: string; position: number; color: string | null; colorId: string | null }) => ({
        url: img.url,
        position: img.position,
        color: img.color,
        colorId: img.colorId,
      }),
    );

    // Slug generation (basic example)
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const repository = new SupabaseProductRepository(supabase);
    const useCase = new CreateProduct(repository);

    await useCase.execute(
      {
        name,
        slug,
        description: description || null,
        category: category || null,
        categoryId: categoryId || null,
        brand: brand || null,
        active,
      },
      variants,
      images,
    );
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return { error: err.message };
  }

  revalidatePath("/products");
  revalidateCatalog();
  redirect("/products");
}

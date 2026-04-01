import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { GetCatalogProducts } from "@/core/use-cases/GetCatalogProducts";
import { CatalogFilters, CatalogSortBy } from "@/core/domain/repositories/IProductRepository";
import type { PublicProductWithDetails } from "@/core/domain/entities/Product";

export const revalidate = 86400;

/**
 * Interleaves products round-robin by category.
 * Example with 3 categories A, B, C:
 *   [A1, B1, C1, A2, B2, C2, A3, ...]
 * This gives a varied, mixed feel to the default catalog view.
 */
function interleaveByCategory(products: PublicProductWithDetails[]): PublicProductWithDetails[] {
  const buckets = new Map<string, PublicProductWithDetails[]>();

  for (const product of products) {
    const key = product.category ?? "other";
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(product);
  }

  const result: PublicProductWithDetails[] = [];
  const lists = [...buckets.values()];
  let hasMore = true;

  while (hasMore) {
    hasMore = false;
    for (const list of lists) {
      const item = list.shift();
      if (item) {
        result.push(item);
        if (list.length > 0) hasMore = true;
      }
    }
  }

  return result;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Parse filters
    const filters: CatalogFilters = {
      category: searchParams.get("category")?.split(",").filter(Boolean),
      colors: searchParams.get("colors")?.split(",").filter(Boolean),
      sizes: searchParams.get("sizes")?.split(",").filter(Boolean),
      minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
      maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : 12,
    };

    const sortBy = searchParams.get("sort") as CatalogSortBy | undefined;

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetCatalogProducts(repository);

    const result = await useCase.execute(filters, sortBy);

    // When no explicit sort is requested, interleave products by category
    // so the catalog shows a natural mix instead of newest-first grouping.
    if (!sortBy) {
      result.products = interleaveByCategory(result.products);
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

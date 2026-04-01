import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { GetCatalogProducts } from "@/core/use-cases/GetCatalogProducts";
import { CatalogFilters, CatalogSortBy } from "@/core/domain/repositories/IProductRepository";
import type { PublicProductWithDetails } from "@/core/domain/entities/Product";

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const requestedPage = searchParams.get("page") ? Number(searchParams.get("page")) : 1;
    const requestedLimit = searchParams.get("limit") ? Number(searchParams.get("limit")) : 12;
    const sortBy = searchParams.get("sort") as CatalogSortBy | undefined;

    const supabase = await createClient();
    const repository = new SupabaseProductRepository(supabase);
    const useCase = new GetCatalogProducts(repository);

    // --- sort=mix: per-category parallel queries, then interleave ---
    //
    // Instead of fetching ALL products (which doesn't scale), we:
    //   1. Get the list of active categories (lightweight)
    //   2. Fetch a small number of products per category IN PARALLEL
    //   3. Interleave them and return the first `limit`
    //
    // Cost: O(numCategories × perCat) rows — stays small regardless of catalog size.
    if (sortBy === "mix") {
      // Step 1: get active category names
      const filtersData = await repository.getCatalogFilters();
      const categories = filtersData.categories; // string[]

      if (categories.length === 0) {
        return NextResponse.json({ products: [], total: 0 });
      }

      // How many products to fetch per category:
      // At least 2, enough so the round-robin can fill `requestedLimit` slots.
      const perCat = Math.max(Math.ceil(requestedLimit / categories.length) + 1, 2);

      // Optional filters from query params (colors, sizes, etc.)
      const extraFilters = {
        colors: searchParams.get("colors")?.split(",").filter(Boolean),
        sizes: searchParams.get("sizes")?.split(",").filter(Boolean),
      };

      // Step 2: parallel queries — one per category + one for total count
      const [totalResult, ...catResults] = await Promise.all([
        useCase.execute({ page: 1, limit: 1 }), // cheap count query
        ...categories.map((cat) =>
          useCase.execute({ category: [cat], ...extraFilters, page: 1, limit: perCat }, undefined),
        ),
      ]);

      // Step 3: interleave round-robin across category buckets
      const buckets = catResults.map((r) => [...r.products]);
      const mixed: PublicProductWithDetails[] = [];
      let hasMoreBuckets = true;
      while (hasMoreBuckets && mixed.length < requestedLimit) {
        hasMoreBuckets = false;
        for (const bucket of buckets) {
          if (mixed.length >= requestedLimit) break;
          const item = bucket.shift();
          if (item) {
            mixed.push(item);
            if (bucket.length > 0) hasMoreBuckets = true;
          }
        }
      }

      return NextResponse.json({ products: mixed, total: totalResult.total });
    }

    // --- Normal flow ---
    const filters: CatalogFilters = {
      category: searchParams.get("category")?.split(",").filter(Boolean),
      colors: searchParams.get("colors")?.split(",").filter(Boolean),
      sizes: searchParams.get("sizes")?.split(",").filter(Boolean),
      minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
      maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
      page: requestedPage,
      limit: requestedLimit,
    };

    const result = await useCase.execute(filters, sortBy);

    return NextResponse.json(result);
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

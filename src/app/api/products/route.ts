import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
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

    if (sortBy === "mix") {
      return handleMixSort(searchParams, requestedLimit, repository, useCase);
    }

    const filters: CatalogFilters = {
      category: searchParams.get("category")?.split(",").filter(Boolean),
      colors: searchParams.get("colors")?.split(",").filter(Boolean),
      sizes: searchParams.get("sizes")?.split(",").filter(Boolean),
      minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
      maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
      search: searchParams.get("search") ?? undefined,
      page: requestedPage,
      limit: requestedLimit,
    };

    const result = await useCase.execute(filters, sortBy);
    return NextResponse.json(result);
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function handleMixSort(
  searchParams: URLSearchParams,
  requestedLimit: number,
  repository: SupabaseProductRepository,
  useCase: GetCatalogProducts,
) {
  const filtersData = await repository.getCatalogFilters();
  const categories = filtersData.categories;

  if (categories.length === 0) {
    return NextResponse.json({ products: [], total: 0 });
  }

  const perCat = Math.max(Math.ceil(requestedLimit / categories.length) + 1, 2);
  const extraFilters = {
    colors: searchParams.get("colors")?.split(",").filter(Boolean),
    sizes: searchParams.get("sizes")?.split(",").filter(Boolean),
  };

  const [totalResult, ...catResults] = await Promise.all([
    useCase.execute({ page: 1, limit: 1 }),
    ...categories.map((cat) =>
      useCase.execute({ category: [cat], ...extraFilters, page: 1, limit: perCat }, undefined),
    ),
  ]);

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

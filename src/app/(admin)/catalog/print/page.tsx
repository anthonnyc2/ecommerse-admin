import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { GetCatalogProducts } from "@/core/use-cases/GetCatalogProducts";
import { CatalogFilters } from "@/core/domain/repositories/IProductRepository";
import CatalogPrintClient from "./CatalogPrintClient";
import { getCachedCatalogFilters } from "@/lib/cache";

export const dynamic = "force-dynamic";

export default async function CatalogPrintPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);

  // Build filters from search params
  const filters: CatalogFilters = {
    category: params.category ? [params.category] : undefined,
    colors: params.color ? [params.color] : undefined,
    sizes: params.size ? [params.size] : undefined,
    limit: 200, // High limit to get all matching products
    page: 1,
  };

  const useCase = new GetCatalogProducts(repository);
  const hasFilters = params.category || params.color || params.size;

  const [catalogData, filtersData] = await Promise.all([
    hasFilters ? useCase.execute(filters) : Promise.resolve({ products: [], total: 0 }),
    getCachedCatalogFilters(),
  ]);

  return (
    <CatalogPrintClient
      products={catalogData.products}
      filters={filtersData}
      currentFilters={{
        category: params.category || "",
        color: params.color || "",
        size: params.size || "",
      }}
    />
  );
}

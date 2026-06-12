import { cache } from "react";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetAccounts } from "@/core/use-cases/financial/GetAccounts";

export const getCachedSalesCounts = cache(async () => {
  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  return repository.getSalesCounts();
});

export const getCachedCatalogFilters = cache(async () => {
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  return repository.getCatalogFilters();
});

export const getCachedAccountsWithBalances = cache(async () => {
  const supabase = await createClient();
  const repository = new SupabaseFinancialRepository(supabase);
  const useCase = new GetAccounts(repository);
  return useCase.execute();
});

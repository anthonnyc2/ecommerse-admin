import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetExpenseStats } from "@/core/use-cases/GetExpenseStats";
import StatsClient from "./StatsClient";
import { getCurrentMonthRange } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    start?: string;
    end?: string;
  }>;
}

export default async function ExpenseStatsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { start: defaultStart, end: defaultEnd } = getCurrentMonthRange();

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const supabase = await createClient();
  const expensesRepo = new SupabaseExpenseRepository(supabase);
  const salesRepo = new SupabaseSaleRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new GetExpenseStats(expensesRepo, salesRepo, inventoryRepo, financialRepo);
  const stats = await useCase.execute(startDate, endDate);

  return (
    <StatsClient
      stats={stats}
      startDate={startDate.length === 10 ? startDate : startDate.split("T")[0]}
      endDate={endDate.length === 10 ? endDate : endDate.split("T")[0]}
    />
  );
}

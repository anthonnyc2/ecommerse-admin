import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { GetExpenseStats } from "@/core/use-cases/GetExpenseStats";
import StatsClient from "./StatsClient";
import { getZonedStartOfMonth, getZonedEndOfMonth } from "@/lib/utils/date";
import { toZonedTime } from "date-fns-tz";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    start?: string;
    end?: string;
  }>;
}

export default async function ExpenseStatsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const expensesRepo = new SupabaseExpenseRepository(supabase);
  const salesRepo = new SupabaseSaleRepository(supabase);

  const zonedNow = toZonedTime(new Date(), "America/Caracas");

  const defaultStart = getZonedStartOfMonth(zonedNow);
  const defaultEnd = getZonedEndOfMonth(zonedNow);

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const useCase = new GetExpenseStats(expensesRepo, salesRepo);
  const stats = await useCase.execute(startDate, endDate);

  return (
    <StatsClient
      stats={stats}
      startDate={startDate.length === 10 ? startDate : startDate.split("T")[0]}
      endDate={endDate.length === 10 ? endDate : endDate.split("T")[0]}
    />
  );
}

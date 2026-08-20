import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetSalesStats } from "@/core/use-cases/GetSalesStats";
import SalesStatsClient from "./SalesStatsClient";
import { getCurrentMonthRange } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Estadísticas de Ventas",
};

export default async function SalesStatsPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>;
}) {
  const params = await searchParams;
  const { start: defaultStart, end: defaultEnd } = getCurrentMonthRange();

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const supabase = await createClient();
  const repo = new SupabaseSaleRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new GetSalesStats(repo, financialRepo);
  const stats = await useCase.execute(startDate, endDate);

  return (
    <SalesStatsClient stats={stats} startDate={new Date(startDate)} endDate={new Date(endDate)} />
  );
}

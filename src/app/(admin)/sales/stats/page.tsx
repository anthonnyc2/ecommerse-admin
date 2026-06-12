import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { GetSalesStats } from "@/core/use-cases/GetSalesStats";
import SalesStatsClient from "./SalesStatsClient";
import { getZonedStartOfMonth, getZonedEndOfMonth } from "@/lib/utils/date";
import { toZonedTime } from "date-fns-tz";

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
  const zonedNow = toZonedTime(new Date(), "America/Caracas");

  const defaultStart = getZonedStartOfMonth(zonedNow);
  const defaultEnd = getZonedEndOfMonth(zonedNow);

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const supabase = await createClient();
  const repo = new SupabaseSaleRepository(supabase);
  const useCase = new GetSalesStats(repo);
  const stats = await useCase.execute(startDate, endDate);

  return (
    <SalesStatsClient stats={stats} startDate={new Date(startDate)} endDate={new Date(endDate)} />
  );
}

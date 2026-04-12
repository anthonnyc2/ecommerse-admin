import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import SalesStatsClient from "./SalesStatsClient";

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

  const now = new Date();
  const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
  const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  let startDate = defaultStart;
  let endDate = defaultEnd;

  if (params.start && params.end) {
    startDate = new Date(params.start);
    endDate = new Date(params.end);
    endDate.setHours(23, 59, 59, 999);
  }

  const supabase = await createClient();
  const repo = new SupabaseSaleRepository(supabase);

  const metrics = await repo.getSalesMetricsByCategory(startDate, endDate);

  return <SalesStatsClient initialMetrics={metrics} startDate={startDate} endDate={endDate} />;
}

import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import SalesStatsClient from "./SalesStatsClient";
import { TIMEZONE } from "@/lib/utils/date";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { startOfMonth, endOfMonth } from "date-fns";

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
  const zonedNow = toZonedTime(new Date(), TIMEZONE);

  const defaultStart = startOfMonth(zonedNow);
  const defaultEnd = endOfMonth(zonedNow);

  let startDate: Date;
  let endDate: Date;

  if (params.start && params.end) {
    startDate = fromZonedTime(`${params.start}T00:00:00`, TIMEZONE);
    endDate = fromZonedTime(`${params.end}T23:59:59.999`, TIMEZONE);
  } else {
    startDate = defaultStart;
    endDate = defaultEnd;
  }

  const supabase = await createClient();
  const repo = new SupabaseSaleRepository(supabase);

  const metrics = await repo.getSalesMetricsByCategory(startDate, endDate);

  return <SalesStatsClient initialMetrics={metrics} startDate={startDate} endDate={endDate} />;
}

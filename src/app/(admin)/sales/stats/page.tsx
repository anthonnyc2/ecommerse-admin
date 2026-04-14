import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import SalesStatsClient from "./SalesStatsClient";
import { TIMEZONE } from "@/lib/utils/date";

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
  const { fromZonedTime, toZonedTime } = await import("date-fns-tz");

  const nowZoned = toZonedTime(new Date(), TIMEZONE);
  const curY = nowZoned.getFullYear();
  const curM = nowZoned.getMonth();
  const lastDay = new Date(Date.UTC(curY, curM + 1, 0)).getUTCDate();

  const defaultStartStr = `${curY}-${String(curM + 1).padStart(2, "0")}-01T00:00:00`;
  const defaultEndStr = `${curY}-${String(curM + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}T23:59:59.999`;

  let startDate = fromZonedTime(defaultStartStr, TIMEZONE);
  let endDate = fromZonedTime(defaultEndStr, TIMEZONE);

  if (params.start && params.end) {
    startDate = fromZonedTime(`${params.start}T00:00:00`, TIMEZONE);
    endDate = fromZonedTime(`${params.end}T23:59:59.999`, TIMEZONE);
  }

  const supabase = await createClient();
  const repo = new SupabaseSaleRepository(supabase);

  const metrics = await repo.getSalesMetricsByCategory(startDate, endDate);

  return <SalesStatsClient initialMetrics={metrics} startDate={startDate} endDate={endDate} />;
}

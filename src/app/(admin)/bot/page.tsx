import { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseBotRepository } from "@/infrastructure/supabase/SupabaseBotRepository";
import { GetBotStats } from "@/core/use-cases/GetBotStats";
import { getCurrentMonthRange } from "@/lib/utils/date";
import DashboardFilters from "../dashboard/DashboardFilters";
import DashboardSkeleton from "../dashboard/DashboardSkeleton";
import BotStatsContent from "./BotStatsContent";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bot WhatsApp — Estadísticas",
};

interface PageProps {
  searchParams: Promise<{ start?: string; end?: string }>;
}

export default async function BotPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { start: defaultStart, end: defaultEnd } = getCurrentMonthRange();

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const supabase = await createClient();
  const botRepo = new SupabaseBotRepository(supabase);
  const stats = await new GetBotStats(botRepo).execute(startDate, endDate);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Bot WhatsApp</h1>
        <p className="text-muted mt-1">Estadísticas del agente de ventas automatizado.</p>
      </div>

      <DashboardFilters basePath="/bot" />

      <Suspense key={JSON.stringify(params)} fallback={<DashboardSkeleton />}>
        <BotStatsContent stats={stats} />
      </Suspense>
    </div>
  );
}

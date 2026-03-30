import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import StatsClient from "./StatsClient";
import { startOfMonth, endOfMonth, parseISO, format } from "date-fns";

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
  const repo = new SupabaseExpenseRepository(supabase);

  // Default to current month if dates are missing
  const now = new Date();
  const defaultStart = startOfMonth(now);
  const defaultEnd = endOfMonth(now);

  const startDate = params.start ? parseISO(params.start) : defaultStart;
  const endDate = params.end ? parseISO(params.end) : defaultEnd;

  // Ensure dates are valid
  const validStart = isNaN(startDate.getTime()) ? defaultStart : startDate;
  const validEnd = isNaN(endDate.getTime()) ? defaultEnd : endDate;

  const expenses = await repo.findByDateRange(validStart, validEnd);

  return (
    <div className="space-y-6">
      <StatsClient
        initialExpenses={expenses}
        startDate={format(validStart, "yyyy-MM-dd")}
        endDate={format(validEnd, "yyyy-MM-dd")}
      />
    </div>
  );
}

import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetIncomeStatement } from "@/core/use-cases/GetIncomeStatement";
import StatementClient from "./StatementClient";
import { getCurrentMonthRange } from "@/lib/utils/date";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Estado de Resultados",
};

export default async function IncomeStatementPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>;
}) {
  const params = await searchParams;
  const { start: defaultStart, end: defaultEnd } = getCurrentMonthRange();

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  const supabase = await createClient();
  const saleRepo = new SupabaseSaleRepository(supabase);
  const expenseRepo = new SupabaseExpenseRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const useCase = new GetIncomeStatement(saleRepo, expenseRepo, inventoryRepo, financialRepo);
  const statement = await useCase.execute(startDate, endDate);

  return (
    <StatementClient
      statement={statement}
      startDate={new Date(startDate)}
      endDate={new Date(endDate)}
    />
  );
}

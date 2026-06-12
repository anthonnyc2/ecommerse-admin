import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import StatsClient from "./StatsClient";
import { format } from "date-fns";
import { TIMEZONE, getZonedStartOfMonth, getZonedEndOfMonth } from "@/lib/utils/date";
import { toZonedTime } from "date-fns-tz";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    start?: string;
    end?: string;
  }>;
}

const DATE_FORMAT = "yyyy-MM-dd";

export default async function ExpenseStatsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const expensesRepo = new SupabaseExpenseRepository(supabase);
  const salesRepo = new SupabaseSaleRepository(supabase);

  const zonedNow = toZonedTime(new Date(), TIMEZONE);

  const defaultStart = getZonedStartOfMonth(zonedNow);
  const defaultEnd = getZonedEndOfMonth(zonedNow);

  const startDate = params.start || defaultStart;
  const endDate = params.end || defaultEnd;

  // Pasamos fechas completas ISO para exactitud
  const [manualExpenses, sales] = await Promise.all([
    expensesRepo.findByDateRange(startDate, endDate),
    salesRepo.getAllSales({
      startDate,
      endDate,
    }),
  ]);

  // Calculate total discounts as a virtual expense
  const completedSales = sales.filter((s) => s.status !== "CANCELLED");
  const totalDiscounts = completedSales.reduce((acc, s) => acc + (Number(s.discount) || 0), 0);

  // Combine manual expenses with the virtual discount expense
  const expenses = [...manualExpenses];

  if (totalDiscounts > 0) {
    expenses.push({
      id: "virtual-discount",
      description: "Sumatoria de descuentos otorgados en ventas",
      amount: totalDiscounts,
      category: "Descuento en Ventas", // Category for the chart
      date: new Date(endDate),
      note: "Gasto virtual generado automáticamente desde las ventas del periodo",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  return (
    <div className="space-y-6">
      <StatsClient
        initialExpenses={expenses}
        startDate={format(new Date(startDate), DATE_FORMAT)}
        endDate={format(new Date(endDate), DATE_FORMAT)}
      />
    </div>
  );
}

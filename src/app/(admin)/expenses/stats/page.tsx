import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import StatsClient from "./StatsClient";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { TIMEZONE } from "@/lib/utils/date";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
// ... (rest of imports)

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

  const defaultStart = startOfMonth(zonedNow);
  const defaultEnd = endOfMonth(zonedNow);

  const startDate = params.start
    ? fromZonedTime(`${params.start}T00:00:00`, TIMEZONE)
    : defaultStart;
  const endDate = params.end ? fromZonedTime(`${params.end}T23:59:59.999`, TIMEZONE) : defaultEnd;

  const validStart = isNaN(startDate.getTime()) ? defaultStart : startDate;
  const validEnd = isNaN(endDate.getTime()) ? defaultEnd : endDate;

  // Pasamos fechas completas ISO para exactitud
  const [manualExpenses, sales] = await Promise.all([
    expensesRepo.findByDateRange(validStart, validEnd),
    salesRepo.getAllSales({
      startDate: validStart.toISOString(),
      endDate: validEnd.toISOString(),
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
      date: validEnd,
      note: "Gasto virtual generado automáticamente desde las ventas del periodo",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  return (
    <div className="space-y-6">
      <StatsClient
        initialExpenses={expenses}
        startDate={format(validStart, DATE_FORMAT)}
        endDate={format(validEnd, DATE_FORMAT)}
      />
    </div>
  );
}

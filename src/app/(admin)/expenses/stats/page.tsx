import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import StatsClient from "./StatsClient";
import { startOfMonth, endOfMonth, parseISO, format } from "date-fns";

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

  // Default to current month if dates are missing
  const now = new Date();
  const defaultStart = startOfMonth(now);
  const defaultEnd = endOfMonth(now);

  const startDate = params.start ? parseISO(params.start) : defaultStart;
  const endDate = params.end ? parseISO(params.end) : defaultEnd;

  // Ensure dates are valid
  const validStart = isNaN(startDate.getTime()) ? defaultStart : startDate;
  const validEnd = isNaN(endDate.getTime()) ? defaultEnd : endDate;

  // Fetch both manual expenses and sales for discounts
  const [manualExpenses, sales] = await Promise.all([
    expensesRepo.findByDateRange(validStart, validEnd),
    salesRepo.getAllSales({
      startDate: format(validStart, DATE_FORMAT),
      endDate: format(validEnd, DATE_FORMAT),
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

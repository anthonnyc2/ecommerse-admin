import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { SupabaseExpenseRepository } from "@/infrastructure/supabase/SupabaseExpenseRepository";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { SupabaseFinancialRepository } from "@/infrastructure/supabase/SupabaseFinancialRepository";
import { GetProductCount } from "@/core/use-cases/GetProductCount";
import { GetFinancialAnalytics } from "@/core/use-cases/GetFinancialAnalytics";
import { createClient } from "@/infrastructure/supabase/server";
import { formatDate, getCurrentMonthRange } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/currency";
import Link from "next/link";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";

export default async function DashboardContent({
  searchParams,
}: {
  searchParams: { start?: string; end?: string };
}) {
  const { start: defaultStart, end: defaultEnd } = getCurrentMonthRange();

  const start = searchParams.start || defaultStart;
  const end = searchParams.end || defaultEnd;

  // Inicializamos repositorios
  const supabase = await createClient();
  const saleRepo = new SupabaseSaleRepository(supabase);
  const productRepo = new SupabaseProductRepository(supabase);
  const expenseRepo = new SupabaseExpenseRepository(supabase);
  const financialRepo = new SupabaseFinancialRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const allSales = await saleRepo.getAllSales({ startDate: start, endDate: end }).catch(() => []);

  const [analytics, productCount, customerCount] = await Promise.all([
    new GetFinancialAnalytics(saleRepo, expenseRepo, financialRepo, inventoryRepo).execute(
      start,
      end,
      allSales,
    ),
    new GetProductCount(productRepo).execute().catch(() => 0),
    saleRepo.getCustomerCount().catch(() => 0),
  ]);

  const completedSales = allSales.filter((sale) => sale.status !== "CANCELLED");

  // Si analytics falla o no hay datos, usamos valores por defecto
  const {
    totalCollected = 0,
    totalCollectedNet = 0,
    totalGrossProfit = 0,
    grossMarginPercentage = 0,
    totalFinancialDrains = 0,
    totalDiscounts = 0,
    totalShrinkage = 0,
    netUtility = 0,
    netMarginPercentage = 0,
    totalBilled = 0,
    totalReceivable = 0,
  } = analytics || {};

  const isNetPositive = netUtility >= 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <div className="px-4 py-2 bg-card rounded-xl border border-card-border shadow-sm">
          <p className="text-[10px] font-bold uppercase text-muted tracking-wider">
            Total Facturado
          </p>
          <p className="text-sm font-black text-foreground">{formatCurrency(totalBilled)}</p>
          {completedSales.length === 0 && totalBilled > 0 && (
            <p className="mt-1 text-[9px] text-muted font-medium max-w-[170px]">
              Incluye ingresos manuales sin venta asociada
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card Ingresos Recaudados */}
        <Link
          href="/sales/stats"
          className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group hover:border-foreground/50 transition-all active:scale-[0.98]"
        >
          <span className="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-muted group-hover:bg-foreground group-hover:text-background transition-colors">
            <ArrowUpRightIcon className="w-3 h-3" />
          </span>
          <dt className="text-sm font-medium text-muted truncate italic">
            Estadísticas de Ventas →
          </dt>
          <dd className="mt-2 text-3xl font-black text-foreground">
            {formatCurrency(totalCollected)}
          </dd>
          <p className="mt-1 text-[10px] text-muted font-bold uppercase tracking-tight">
            Ingresos (Recaudados)
          </p>
          <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.05] transition-opacity dark:opacity-[0.05]">
            <svg className="w-24 h-24 text-foreground" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.97 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.61-2.4 1.53 0 .8.63 1.4 2.1 1.74 2.39.52 4.75 1.28 4.75 4.18 0 2.05-1.49 3.11-3.13 3.51z" />
            </svg>
          </div>
        </Link>

        {/* Card Ingresos Netos (Sin Envío) */}
        <div className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group">
          <dt className="text-sm font-medium text-muted truncate">Ingresos Netos (Sin Envío)</dt>
          <dd className="mt-2 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totalCollectedNet)}
          </dd>
          <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.05] transition-opacity dark:opacity-[0.05]">
            <svg
              className="w-24 h-24 text-emerald-600 dark:text-emerald-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>

        {/* Card Utilidad Bruta */}
        <div className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <dt className="text-sm font-medium text-muted">Utilidad Bruta</dt>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 uppercase tracking-tighter whitespace-nowrap flex-shrink-0">
              {grossMarginPercentage.toFixed(1)}% Margen
            </span>
          </div>
          <dd className="mt-2 text-3xl font-black text-blue-600 dark:text-blue-300">
            {formatCurrency(totalGrossProfit)}
          </dd>
        </div>

        {/* Card Gastos (OPEX) */}
        <Link
          href="/expenses/stats"
          className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group hover:border-red-500/50 transition-all active:scale-[0.98]"
        >
          <span className="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-muted group-hover:bg-red-500 group-hover:text-white transition-colors">
            <ArrowUpRightIcon className="w-3 h-3" />
          </span>
          <dt className="text-sm font-medium text-muted truncate italic">Gastos Totales →</dt>
          <dd className="mt-2 text-3xl font-black text-red-600 dark:text-red-400">
            {formatCurrency(totalFinancialDrains)}
          </dd>
          {totalDiscounts > 0 && (
            <p className="mt-1 text-[10px] text-muted font-bold uppercase tracking-tight">
              Inc. {formatCurrency(totalDiscounts)} en descuentos
            </p>
          )}
          {totalShrinkage > 0 && (
            <p className="mt-1 text-[10px] text-muted font-bold uppercase tracking-tight">
              Inc. {formatCurrency(totalShrinkage)} en merma de inventario
            </p>
          )}
          <div className="absolute -right-4 -bottom-4 opacity-[0.05] group-hover:opacity-[0.08] transition-opacity text-red-600 dark:text-red-400">
            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.79 21L3 11.21V2h9.21l9.79 9.79c.42.42.42 1.05 0 1.48l-8.73 8.73c-.41.42-1.07.42-1.48 0zM7 10c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z" />
            </svg>
          </div>
        </Link>

        {/* Card Utilidad Neta */}
        <div
          className={`bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group ring-2 ${
            isNetPositive
              ? "ring-green-500/20 dark:ring-green-400/20"
              : "ring-red-500/20 dark:ring-red-400/20"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <dt className="text-sm font-medium text-muted">Utilidad Neta</dt>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter whitespace-nowrap flex-shrink-0 ${
                isNetPositive
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              }`}
            >
              {netMarginPercentage.toFixed(1)}% Real
            </span>
          </div>
          <dd
            className={`mt-2 text-3xl font-black ${
              isNetPositive
                ? "text-green-600 dark:text-green-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {formatCurrency(netUtility)}
          </dd>
          <div
            className={`absolute -right-4 -bottom-4 opacity-[0.05] group-hover:opacity-[0.08] transition-opacity ${
              isNetPositive
                ? "text-green-600 dark:text-green-400"
                : "text-red-600 dark:text-red-400 scale-y-[-1]"
            }`}
          >
            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24">
              <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z" />
            </svg>
          </div>
        </div>

        {/* Card Cuentas por Cobrar */}
        <div className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group">
          <dt className="text-sm font-medium text-muted truncate">Por Cobrar (Crédito)</dt>
          <dd className="mt-2 text-3xl font-black text-red-600 dark:text-red-400">
            {formatCurrency(totalReceivable)}
          </dd>
          <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.05] transition-opacity text-red-900 dark:text-red-400 dark:opacity-[0.1]">
            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
          </div>
        </div>

        {/* Card Productos */}
        <Link
          href="/products"
          className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group hover:border-foreground/50 transition-all active:scale-[0.98]"
        >
          <span className="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-muted group-hover:bg-foreground group-hover:text-background transition-colors">
            <ArrowUpRightIcon className="w-3 h-3" />
          </span>
          <dt className="text-sm font-medium text-muted truncate italic">Productos Base →</dt>
          <dd className="mt-2 text-3xl font-semibold text-foreground">{productCount}</dd>
        </Link>

        {/* Card Clientes */}
        <Link
          href="/customers"
          className="bg-card p-6 rounded-xl border border-card-border shadow-sm relative overflow-hidden group hover:border-foreground/50 transition-all active:scale-[0.98]"
        >
          <span className="absolute top-3 right-3 flex items-center justify-center w-5 h-5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-muted group-hover:bg-foreground group-hover:text-background transition-colors">
            <ArrowUpRightIcon className="w-3 h-3" />
          </span>
          <dt className="text-sm font-medium text-muted truncate italic">Clientes Registrados →</dt>
          <dd className="mt-2 text-3xl font-semibold text-foreground">{customerCount}</dd>
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-card shadow-sm border border-card-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-card-border flex justify-between items-center">
            <h3 className="font-semibold text-foreground">Últimas Ventas</h3>
            <span className="text-[10px] uppercase font-bold text-muted">
              {completedSales.length} totales
            </span>
          </div>
          <ul className="divide-y divide-card-border">
            {completedSales.slice(0, 5).map((sale) => (
              <li
                key={sale.id}
                className="p-6 flex justify-between items-center hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {sale.customer?.name || "Venta anónima"}
                  </p>
                  <p className="text-sm text-muted">
                    {formatDate(sale.createdAt)} • {sale.items.length} ítems
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-foreground">{formatCurrency(Number(sale.total))}</p>
                  {Number(sale.total) - Number(sale.amountPaid) > 0 && (
                    <span className="text-[10px] font-bold text-red-500 dark:text-red-400 uppercase">
                      Saldo: {formatCurrency(Number(sale.total) - Number(sale.amountPaid))}
                    </span>
                  )}
                </div>
              </li>
            ))}
            {completedSales.length === 0 && (
              <li className="p-6 text-center text-muted text-sm">No hay ventas registradas aún.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

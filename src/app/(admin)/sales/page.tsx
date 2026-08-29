import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import Link from "next/link";
import { formatDate } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/currency";
import { Pagination } from "@/components/Pagination";
import { SaleWithDetails } from "@/core/domain/entities/Sale";
import { getCachedSalesCounts } from "@/lib/cache";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Historial de Ventas",
};

const STATUS_FILTERS = [
  { label: "Todas", value: "" },
  { label: "Completadas", value: "COMPLETED" },
  { label: "Canceladas", value: "CANCELLED" },
];

const ITEMS_PER_PAGE = 15;

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const statusFilter = resolvedSearch.status || "";
  const currentPage = Number(resolvedSearch.page) || 1;

  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  const role = await getCurrentRole(supabase);

  const [paginatedResult, counts] = await Promise.all([
    repository.getPaginatedSales({
      page: currentPage,
      limit: ITEMS_PER_PAGE,
      status: statusFilter || null,
    }),
    getCachedSalesCounts(),
  ]).catch(() => [
    { sales: [], total: 0 },
    { total: 0, completed: 0, cancelled: 0 },
  ]);

  const { sales, total } = paginatedResult as { sales: SaleWithDetails[]; total: number };
  const salesCounts = counts as { total: number; completed: number; cancelled: number };
  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Historial de Ventas</h1>
          <p className="mt-2 text-sm text-muted">
            Registra nuevas ventas físicas y visualiza el historial de transacciones.
          </p>
        </div>
        <div className="mt-6 sm:mt-0 flex items-center gap-4">
          {isAdmin(role) && (
            <Link
              href="/sales/stats"
              className="inline-flex items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800 px-6 py-3 text-sm font-bold text-foreground shadow-sm hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all active:scale-[0.98]"
            >
              Estadísticas
            </Link>
          )}
          <Link
            href="/sales/new"
            className="inline-flex items-center justify-center rounded-2xl bg-black dark:bg-neutral-800 px-6 py-3 text-sm font-bold text-white shadow-xl hover:bg-neutral-800 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Nueva Venta
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="border-b border-card-border/50">
        <nav className="-mb-px flex gap-8" aria-label="Filtros de estado">
          {STATUS_FILTERS.map((filter) => {
            const isActive = statusFilter === filter.value;
            const href = filter.value ? `/sales?status=${filter.value}` : "/sales";

            const getCount = () => {
              if (filter.value === "COMPLETED") return salesCounts.completed;
              if (filter.value === "CANCELLED") return salesCounts.cancelled;
              return salesCounts.total;
            };
            const count = getCount();

            return (
              <Link
                key={filter.value || "all"}
                href={href}
                className={`whitespace-nowrap pb-3 px-1 border-b-2 text-xs font-black uppercase tracking-widest transition-colors flex items-center gap-2.5 ${
                  isActive
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted hover:text-foreground hover:border-card-border"
                }`}
              >
                {filter.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                    isActive
                      ? "bg-foreground text-background"
                      : "bg-neutral-100 dark:bg-neutral-900 text-muted border border-card-border"
                  }`}
                >
                  {count}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow-sm sm:rounded-2xl border border-card-border">
              <table className="min-w-full divide-y divide-card-border/50">
                <thead className="bg-neutral-50 dark:bg-neutral-900/50">
                  <tr className="text-[10px] font-black uppercase tracking-widest text-muted">
                    <th scope="col" className="py-4 pl-4 pr-3 text-left sm:pl-8">
                      ID Venta
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Fecha
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Cliente
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Ítems
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Total
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Pago
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Estado
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-8">
                      <span className="sr-only">Detalles</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50 bg-card">
                  {sales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors group"
                    >
                      <td className="whitespace-nowrap py-5 pl-4 pr-3 sm:pl-8">
                        <span className="font-mono text-[10px] bg-neutral-100 dark:bg-neutral-900 px-2 py-1 rounded-lg text-muted border border-card-border font-bold">
                          {sale.id.split("-")[0].toUpperCase()}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm text-muted">
                        {formatDate(sale.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm text-foreground">
                        {sale.customer?.name ? (
                          <div className="flex flex-col">
                            <span className="font-bold capitalize">{sale.customer.name}</span>
                            {sale.customer.email && (
                              <span className="text-[10px] text-muted tracking-tight lowercase">
                                {sale.customer.email}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted/50 italic text-xs font-medium">
                            Venta Anónima
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-xs text-muted font-bold uppercase tracking-tighter">
                        {sale.items.reduce(
                          (acc: number, item: { quantity: number }) => acc + item.quantity,
                          0,
                        )}{" "}
                        items
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm font-black text-foreground">
                        {formatCurrency(Number(sale.total))}
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm">
                        <div className="flex flex-col gap-1">
                          {(() => {
                            if (sale.paymentStatus === "PAID") {
                              return (
                                <span className="inline-flex items-center rounded-lg bg-green-50 dark:bg-green-950/30 px-2 py-0.5 text-[10px] font-black text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900/50 w-fit">
                                  SALDADO
                                </span>
                              );
                            }
                            if (sale.paymentStatus === "PARTIAL") {
                              return (
                                <span className="inline-flex items-center rounded-lg bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400 border border-amber-100 dark:border-amber-900/50 w-fit">
                                  PARCIAL
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center rounded-lg bg-red-50 dark:bg-red-950/30 px-2 py-0.5 text-[10px] font-black text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 w-fit">
                                PENDIENTE
                              </span>
                            );
                          })()}

                          {sale.paymentStatus !== "PAID" && (
                            <span className="text-[10px] font-bold text-red-600 px-1">
                              Faltan: {formatCurrency(Number(sale.total) - Number(sale.amountPaid))}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm">
                        {sale.status === "CANCELLED" ? (
                          <span className="inline-flex items-center rounded-lg bg-red-100 dark:bg-red-950/50 px-2.5 py-1 text-[10px] font-black text-red-700 dark:text-red-400 uppercase tracking-widest">
                            Cancelada
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-lg bg-green-100 dark:bg-green-950/50 px-2.5 py-1 text-[10px] font-black text-green-700 dark:text-green-400 uppercase tracking-widest">
                            Completada
                          </span>
                        )}
                      </td>
                      <td className="relative whitespace-nowrap py-5 pl-3 pr-4 text-right text-sm sm:pr-8">
                        <Link
                          href={`/sales/${sale.id}`}
                          className="text-muted hover:text-foreground transition-all font-black uppercase text-[10px] tracking-widest"
                        >
                          Ver Mas →
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {sales.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-neutral-500">
                        No hay ventas con ese estado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Pagination component */}
              <div className="bg-neutral-50/50 dark:bg-neutral-900/30 border-t border-card-border/50 px-4 py-3 sm:px-8">
                <Pagination totalPages={totalPages} currentPage={currentPage} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

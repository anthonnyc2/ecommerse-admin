"use client";

import {
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  ShoppingBagIcon,
  CurrencyDollarIcon,
  ArrowLeftIcon,
  PencilIcon,
  TicketIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import Link from "next/link";
import { Customer, SaleWithDetails } from "@/core/domain/entities/Sale";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface CustomerDetailClientProps {
  customer: Customer;
  sales: SaleWithDetails[];
}

export default function CustomerDetailClient({
  customer,
  sales,
}: CustomerDetailClientProps) {
  // Calculate statistics
  const totalSpent = sales.reduce((acc, sale) => acc + sale.total, 0);
  const totalOrders = sales.length;
  const averageTicket = totalOrders > 0 ? totalSpent / totalOrders : 0;
  const outstandingBalance = sales.reduce((acc, sale) => {
    if (sale.paymentStatus !== "PAID") {
      return acc + (sale.total - (sale.amountPaid || 0));
    }
    return acc;
  }, 0);

  const stats = [
    {
      name: "Total Gastado",
      value: `$${totalSpent.toLocaleString()}`,
      icon: CurrencyDollarIcon,
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-50 dark:bg-green-950/30",
    },
    {
      name: "Pedidos Totales",
      value: totalOrders,
      icon: ShoppingBagIcon,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/30",
    },
    {
      name: "Compra Promedio",
      value: `$${averageTicket.toLocaleString()}`,
      icon: TicketIcon,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-950/30",
    },
    {
      name: "Saldo Pendiente",
      value: `$${outstandingBalance.toLocaleString()}`,
      icon: ClockIcon,
      color:
        outstandingBalance > 0
          ? "text-red-600 dark:text-red-400"
          : "text-muted",
      bg:
        outstandingBalance > 0
          ? "bg-red-50 dark:bg-red-950/30"
          : "bg-neutral-50 dark:bg-neutral-900/50",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/customers"
            className="p-2 hover:bg-card-border rounded-xl transition-colors text-muted"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              <span className="text-sm font-bold text-muted block uppercase tracking-widest mb-1">Perfil de Cliente</span>
              {customer.name}
            </h1>
            <p className="text-muted flex items-center gap-1.5 text-sm">
              <span className="h-2 w-2 rounded-full bg-green-500"></span>
              Cliente desde{" "}
              {customer.createdAt
                ? format(new Date(customer.createdAt), "MMMM yyyy", {
                    locale: es,
                  })
                : "N/A"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/customers/${customer.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-card border border-card-border px-5 py-2.5 text-sm font-bold text-foreground shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
          >
            <PencilIcon className="h-4 w-4" />
            Editar Perfil
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.name}
            className="bg-card p-6 rounded-3xl border border-card-border shadow-sm flex items-center gap-4 group hover:border-foreground transition-all duration-500"
          >
            <div
              className={`p-3 rounded-2xl ${stat.bg} ${stat.color} group-hover:bg-foreground group-hover:text-background transition-all duration-500`}
            >
              <stat.icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold text-muted uppercase tracking-wider">
                {stat.name}
              </p>
              <p className="text-2xl font-black text-foreground">
                {stat.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-card p-8 rounded-3xl border border-card-border shadow-sm space-y-6">
            <h2 className="text-lg font-black text-foreground flex items-center gap-2">
              <UserIcon className="h-5 w-5 text-muted" />
              Información de contacto
            </h2>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-foreground">
                <div className="p-2 bg-neutral-50 dark:bg-neutral-900 rounded-xl">
                  <EnvelopeIcon className="h-5 w-5 text-muted" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted uppercase">
                    Email
                  </p>
                  <p className="text-sm font-medium">
                    {customer.email || "No proporcionado"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-foreground">
                <div className="p-2 bg-neutral-50 dark:bg-neutral-900 rounded-xl">
                  <PhoneIcon className="h-5 w-5 text-muted" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted uppercase">
                    Teléfono
                  </p>
                  <p className="text-sm font-medium">
                    {customer.phone || "No proporcionado"}
                  </p>
                </div>
              </div>

              {customer.note && (
                <div className="pt-4 border-t border-card-border">
                  <p className="text-[10px] font-bold text-muted uppercase mb-2">
                    Notas internas
                  </p>
                  <p className="text-sm text-foreground italic bg-neutral-50 dark:bg-neutral-900 p-4 rounded-2xl border border-card-border">
                    &quot;{customer.note}&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sales History */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card rounded-3xl border border-card-border shadow-sm overflow-hidden">
            <div className="p-8 border-b border-card-border flex items-center justify-between">
              <h2 className="text-lg font-black text-foreground flex items-center gap-2">
                <ShoppingBagIcon className="h-5 w-5 text-muted" />
                Historial de Pedidos
              </h2>
              <span className="px-3 py-1 bg-neutral-100 dark:bg-neutral-900 text-muted rounded-full text-xs font-bold">
                {sales.length} registros
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-card-border">
                <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-muted uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th scope="col" className="px-8 py-4 text-left">
                      Fecha
                    </th>
                    <th scope="col" className="px-6 py-4 text-left">
                      Items
                    </th>
                    <th scope="col" className="px-6 py-4 text-left">
                      Monto
                    </th>
                    <th scope="col" className="px-6 py-4 text-left">
                      Estado
                    </th>
                    <th
                      scope="col"
                      className="relative py-4 pl-3 pr-8 text-right"
                    >
                      <span className="sr-only">Ver</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border">
                  {sales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors group"
                    >
                      <td className="whitespace-nowrap px-8 py-5 text-sm text-foreground font-medium">
                        {sale.createdAt
                          ? format(
                              new Date(sale.createdAt),
                              "d 'de' MMMM, yyyy",
                              { locale: es },
                            )
                          : "N/A"}
                      </td>
                      <td className="whitespace-nowrap px-6 py-5 text-sm">
                        <span className="text-foreground font-bold">
                          {sale.items.length}
                        </span>{" "}
                        items
                      </td>
                      <td className="whitespace-nowrap px-6 py-5 text-sm text-foreground font-black">
                        ${sale.total.toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-6 py-5 text-sm">
                        {sale.paymentStatus === "PAID" ? (
                          <span className="px-2.5 py-1 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 text-[10px] font-black border border-green-100 dark:border-green-900/50">
                            PAGADO
                          </span>
                        ) : sale.paymentStatus === "PARTIAL" ? (
                          <span className="px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 text-[10px] font-black border border-orange-100 dark:border-orange-900/50">
                            PARCIAL
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 text-[10px] font-black border border-red-100 dark:border-red-900/50">
                            PENDIENTE
                          </span>
                        )}
                      </td>
                      <td className="relative whitespace-nowrap px-8 py-5 text-right text-sm">
                        <Link
                          href={`/sales/${sale.id}`}
                          className="text-muted hover:text-foreground transition-colors font-bold uppercase text-[10px] tracking-widest"
                        >
                          Ver Recibo →
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {sales.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-20 text-center text-muted">
                        Este cliente aún no ha realizado ninguna compra.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

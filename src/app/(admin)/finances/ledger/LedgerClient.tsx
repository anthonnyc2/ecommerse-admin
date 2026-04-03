"use client";

import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils/currency";
import { FinancialTransaction, TransactionType } from "@/core/domain/entities/Transaction";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import { getPaginatedTransactionsAction } from "../actions";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";

type Props = {
  accounts: AccountWithBalance[];
  initialTransactions: FinancialTransaction[];
  initialTotal: number;
  initialStartDate: string;
  initialEndDate: string;
};

const ITEMS_PER_PAGE = 15;

export default function LedgerClient({
  accounts,
  initialTransactions,
  initialTotal,
  initialStartDate,
  initialEndDate,
}: Props) {
  const [ledger, setLedger] = useState<FinancialTransaction[]>(initialTransactions);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [accountId, setAccountId] = useState<string>("all");
  const [type, setType] = useState<TransactionType | undefined>(undefined);
  const [startDate, setStartDate] = useState<string>(initialStartDate);
  const [endDate, setEndDate] = useState<string>(initialEndDate);
  const [isPending, startTransition] = useTransition();

  const fetchTransactions = async (
    newPage: number,
    newAccountId: string,
    newType: TransactionType | undefined,
    newStartDate: string,
    newEndDate: string,
  ) => {
    startTransition(async () => {
      try {
        const result = await getPaginatedTransactionsAction({
          page: newPage,
          limit: ITEMS_PER_PAGE,
          accountId: newAccountId === "all" ? undefined : newAccountId,
          type: newType,
          startDate: newStartDate,
          endDate: newEndDate,
        });
        setLedger(result.data);
        setTotal(result.total);
      } catch (error) {
        console.error("Error fetching transactions:", error);
      }
    });
  };

  useEffect(() => {
    // Skip initial fetch since we have initialTransactions
    if (
      page === 1 &&
      accountId === "all" &&
      type === undefined &&
      startDate === initialStartDate &&
      endDate === initialEndDate
    )
      return;

    fetchTransactions(page, accountId, type, startDate, endDate);
  }, [page, accountId, type, startDate, endDate, initialStartDate, initialEndDate]);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Finanzas", href: "/finances" },
          { label: "Libro Mayor" },
        ]}
      />

      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Libro Mayor Completo
            </h1>
            <p className="text-sm text-muted mt-1">
              Explora y filtra todos los movimientos históricos.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            {/* Filter by Date Range */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-black text-muted ml-1 tracking-widest">
                Desde
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-sm bg-card border-2 border-card-border rounded-xl focus:border-foreground transition-all outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-black text-muted ml-1 tracking-widest">
                Hasta
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-sm bg-card border-2 border-card-border rounded-xl focus:border-foreground transition-all outline-none"
              />
            </div>

            {/* Filter by Account */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-black text-muted ml-1 tracking-widest">
                Cuenta
              </label>
              <div className="relative">
                <select
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    setPage(1);
                  }}
                  className="appearance-none pl-4 pr-4 py-2.5 text-sm bg-card border-2 border-card-border rounded-xl focus:border-foreground transition-all outline-none"
                >
                  <option value="all">Todas las Cuentas</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.currency})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter by Type */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-black text-muted ml-1 tracking-widest">
                Tipo
              </label>
              <div className="relative">
                <select
                  value={type || ""}
                  onChange={(e) => {
                    setType(e.target.value ? (e.target.value as TransactionType) : undefined);
                    setPage(1);
                  }}
                  className="appearance-none pl-4 pr-4 py-2.5 text-sm bg-card border-2 border-card-border rounded-xl focus:border-foreground transition-all outline-none"
                >
                  <option value="">Todos los Tipos</option>
                  <option value="INCOME">Ingresos</option>
                  <option value="EXPENSE">Egresos</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-card-border/50 shadow-sm overflow-hidden relative">
        {isPending && (
          <div className="absolute inset-0 bg-white/50 dark:bg-black/50 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-foreground border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-widest text-muted bg-neutral-50/50 dark:bg-neutral-900/50">
              <tr>
                <th className="px-6 py-4 font-bold border-b border-card-border">Fecha</th>
                <th className="px-6 py-4 font-bold border-b border-card-border">Cuenta</th>
                <th className="px-6 py-4 font-bold border-b border-card-border">Tipo / Ref</th>
                <th className="px-6 py-4 font-bold border-b border-card-border text-right">
                  Monto
                </th>
                <th className="px-6 py-4 font-bold border-b border-card-border text-right">
                  Balance Restante
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/50">
              {ledger.map((tx) => {
                const acc = accounts.find((a) => a.id === tx.accountId);
                const dt = new Date(tx.createdAt);
                return (
                  <tr
                    key={tx.id}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/30 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-muted text-xs">
                      {dt.getDate().toString().padStart(2, "0")}/
                      {(dt.getMonth() + 1).toString().padStart(2, "0")}/{dt.getFullYear()}
                      <span className="text-[10px] opacity-70 ml-1">
                        {dt.getHours().toString().padStart(2, "0")}:
                        {dt.getMinutes().toString().padStart(2, "0")}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="font-semibold">{acc?.name || "Desconocida"}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex gap-2">
                          <span
                            className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-md tracking-wider ${
                              tx.type === "INCOME"
                                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                            }`}
                          >
                            {tx.type === "INCOME" ? "Ingreso" : "Egreso"}
                          </span>
                          <span className="text-[10px] uppercase font-bold text-muted bg-card-border/30 px-2 py-0.5 rounded-md">
                            {tx.referenceType}
                          </span>
                        </div>
                        <div className="text-xs text-muted truncate max-w-[300px]">
                          {tx.referenceType === "SALE" && tx.referenceId ? (
                            <Link
                              href={`/sales/${tx.referenceId}`}
                              className="hover:text-blue-600 transition-colors"
                            >
                              {tx.description}
                            </Link>
                          ) : (
                            tx.description || "-"
                          )}
                        </div>
                      </div>
                    </td>
                    <td
                      className={`px-6 py-4 whitespace-nowrap text-right font-black ${
                        tx.type === "INCOME" ? "text-green-600 dark:text-green-400" : ""
                      }`}
                    >
                      {tx.type === "INCOME" ? "+" : "-"}{" "}
                      {tx.currency === "BOB"
                        ? formatCurrency(tx.amount)
                        : tx.currency === "USD"
                          ? `$${tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                          : `€${tx.amount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-muted font-bold">
                      {tx.currency === "BOB"
                        ? formatCurrency(tx.runningBalance)
                        : tx.currency === "USD"
                          ? `$${tx.runningBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                          : `€${tx.runningBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
                    </td>
                  </tr>
                );
              })}
              {ledger.length === 0 && !isPending && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted">
                    No se encontraron movimientos con los filtros seleccionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION CONTROLS */}
        <div className="p-4 border-t border-card-border flex items-center justify-between bg-neutral-50/30 dark:bg-neutral-900/30">
          <p className="text-xs text-muted">
            Mostrando <span className="font-bold text-foreground">{ledger.length}</span> de{" "}
            <span className="font-bold text-foreground">{total}</span> registros
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || isPending}
              className="p-2 border border-card-border rounded-lg disabled:opacity-30 hover:bg-card-border/20 transition-all"
            >
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold px-3">
              Página {page} de {totalPages || 1}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || isPending}
              className="p-2 border border-card-border rounded-lg disabled:opacity-30 hover:bg-card-border/20 transition-all"
            >
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

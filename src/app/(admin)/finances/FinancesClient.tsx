"use client";

import Link from "next/link";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import { seedInitialAccountsAction, deleteAccountAction } from "./actions";
import {
  PlusIcon,
  TrashIcon,
  BuildingLibraryIcon,
  BanknotesIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/outline";
import NewTransactionModal from "./components/NewTransactionModal";
import AccountModal from "./components/AccountModal";
import Breadcrumbs from "@/components/Breadcrumbs";

type Props = {
  initialAccounts: AccountWithBalance[];
  initialLedger: FinancialTransaction[];
};

export default function FinancesClient({ initialAccounts, initialLedger }: Props) {
  const accounts = initialAccounts;
  const ledger = initialLedger;
  const [isSeeding, setIsSeeding] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const handleDeleteAccount = async (id: string, name: string) => {
    if (
      !confirm(
        `¿Estás seguro de eliminar la cuenta "${name}"? Esta acción solo se permitirá si NO tiene transacciones asociadas.`,
      )
    ) {
      return;
    }

    setIsDeleting(id);
    try {
      const res = await deleteAccountAction(id);
      if (res.success) {
        window.location.reload();
      } else {
        alert(res.error || "Error al eliminar cuenta.");
      }
    } catch {
      alert("Error de servidor");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      const res = await seedInitialAccountsAction();
      if (res.success) {
        alert("¡Cuentas configuradas correctamente!");
        window.location.reload();
      } else {
        alert(res.message || "Error al configurar cuentas");
      }
    } catch {
      alert("Error de servidor");
    } finally {
      setIsSeeding(false);
    }
  };

  const currentTotalBs = accounts
    .filter((a) => a.currency === "BOB")
    .reduce((sum, a) => sum + a.balance, 0);
  const currentTotalUsd = accounts
    .filter((a) => a.currency === "USD")
    .reduce((sum, a) => sum + a.balance, 0);
  const currentTotalEur = accounts
    .filter((a) => a.currency === "EUR")
    .reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <Breadcrumbs items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Finanzas" }]} />

      {/* Header Standard Card */}
      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="sm:flex sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Finanzas</h1>
            <p className="text-sm text-muted mt-1 leading-relaxed">
              Monitoriza el estado real de tus cuentas. Un registro preciso del dinero que sube y
              baja.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 mt-4 sm:mt-0">
            {accounts.length > 0 && (
              <button
                onClick={() => setIsTxModalOpen(true)}
                className="inline-flex items-center justify-center rounded-xl bg-foreground px-5 py-3 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
              >
                <PlusIcon className="-ml-1 mr-2 h-5 w-5 stroke-[3]" />
                Nueva Transacción
              </button>
            )}
            <button
              onClick={() => setIsAccountModalOpen(true)}
              className="inline-flex items-center justify-center rounded-xl border-2 border-card-border bg-card px-5 py-3 text-sm font-black uppercase tracking-widest text-foreground shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all active:scale-95"
            >
              <PlusIcon className="-ml-1 mr-2 h-5 w-5 stroke-[3]" />
              Añadir Cuenta
            </button>
          </div>
        </div>

        {accounts.length > 0 && (
          <div className="pt-4 border-t border-card-border/50 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
                Balance Total (BOB)
              </p>
              <p className="text-2xl font-black text-foreground">
                {formatCurrency(currentTotalBs)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
                USD Total ($)
              </p>
              <p className="text-2xl font-black text-green-600 dark:text-green-400">
                $
                {currentTotalUsd.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
                EUR Total (€)
              </p>
              <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
                €
                {currentTotalEur.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>
        )}
      </div>

      {accounts.length === 0 ? (
        <div className="p-12 text-center bg-card rounded-2xl border border-card-border/50 shadow-sm flex flex-col items-center">
          <div className="text-4xl mb-4">🏦</div>
          <h2 className="text-xl font-bold mb-2">Aún no hay cuentas financieras</h2>
          <p className="text-muted mb-6 max-w-sm">
            Presiona el siguiente botón para generar de forma segura tus 4 cuentas iniciales
            (Efectivo, BCP, Meru USD, Euros Efectivo).
          </p>
          <button
            onClick={handleSeed}
            disabled={isSeeding}
            className="px-6 py-2.5 bg-foreground text-background font-bold tracking-widest text-[11px] uppercase rounded-xl hover:scale-105 transition-transform"
          >
            {isSeeding ? "Creando..." : "Semillar Cuentas Iniciales"}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {accounts.map((acc) => {
              const Icon =
                acc.type === "BANK"
                  ? BuildingLibraryIcon
                  : acc.type === "CASH"
                    ? BanknotesIcon
                    : DevicePhoneMobileIcon;

              return (
                <div key={acc.id} className="relative group">
                  <Link
                    href={`/finances/${acc.id}`}
                    className="bg-card p-5 rounded-2xl border border-card-border shadow-sm hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer block overflow-hidden"
                    style={{
                      borderColor: acc.color ? `${acc.color}40` : undefined,
                      borderLeftWidth: acc.color ? "4px" : "1px",
                      borderLeftColor: acc.color,
                    }}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center bg-neutral-100 dark:bg-neutral-800"
                        style={{ color: acc.color }}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-foreground truncate group-hover:text-amber-500 transition-colors">
                          {acc.name}
                        </h3>
                        <p className="text-[10px] uppercase font-black text-muted tracking-widest">
                          {acc.type}
                        </p>
                      </div>
                    </div>

                    <div className="text-2xl font-black tracking-tight mt-4">
                      {acc.currency === "BOB"
                        ? formatCurrency(acc.balance)
                        : acc.currency === "USD"
                          ? `$${acc.balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : `€${acc.balance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    </div>
                  </Link>

                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleDeleteAccount(acc.id, acc.name);
                    }}
                    disabled={isDeleting === acc.id}
                    className="absolute top-4 right-4 p-2 text-muted/30 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-all opacity-0 group-hover:opacity-100 z-10"
                    title="Eliminar cuenta"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECCIÓN 2: El Historial (Ledger) */}
      <div className="bg-card rounded-2xl border border-card-border/50 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-card-border flex items-center justify-between">
          <h2 className="font-bold text-lg">Libro Mayor (Últimos Movimientos)</h2>
          <Link
            href="/finances/ledger"
            className="text-xs font-black uppercase tracking-widest text-blue-600 dark:text-blue-400 hover:opacity-80 transition-opacity"
          >
            Ver Historial Completo →
          </Link>
        </div>

        {ledger.length === 0 ? (
          <div className="p-8 text-center text-muted">
            No hay movimientos financieros registrados todavía.
          </div>
        ) : (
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
                          <div className="text-xs text-muted truncate max-w-[200px]">
                            {tx.referenceType === "SALE" && tx.referenceId ? (
                              <div className="flex flex-col">
                                <span className="mb-0.5">
                                  {tx.description?.split("(Venta #")[0] || tx.description}
                                </span>
                                <Link
                                  href={`/sales/${tx.referenceId}`}
                                  className="text-[10px] font-black uppercase tracking-tighter text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors"
                                >
                                  Venta #{tx.referenceId.substring(0, 5)}
                                </Link>
                              </div>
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
              </tbody>
            </table>
          </div>
        )}
      </div>

      <NewTransactionModal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        accounts={accounts}
      />

      <AccountModal isOpen={isAccountModalOpen} onClose={() => setIsAccountModalOpen(false)} />
    </div>
  );
}

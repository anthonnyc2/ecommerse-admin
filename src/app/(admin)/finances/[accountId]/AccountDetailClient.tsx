"use client";

import { useState, useTransition } from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import {
  updateTransactionAction,
  adjustFinancialTransactionAction,
  getPaginatedTransactionsAction,
  deleteManualTransactionAction,
} from "../actions";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  PlusIcon,
  XMarkIcon,
  PencilIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowDownTrayIcon,
} from "@heroicons/react/24/outline";
import Papa from "papaparse";
import NewTransactionModal from "../components/NewTransactionModal";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/Button";

type Props = {
  account: AccountWithBalance;
  initialLedger: FinancialTransaction[];
  allAccounts: AccountWithBalance[];
  totalCount: number;
  currentPage: number;
  pageSize: number;
};

export default function AccountDetailClient({
  account,
  initialLedger: ledger,
  allAccounts,
  totalCount,
  currentPage,
  pageSize,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<FinancialTransaction | null>(null);

  // Export State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportStartDate, setExportStartDate] = useState("");
  const [exportEndDate, setExportEndDate] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  // Filter State
  const [filterType, setFilterType] = useState(searchParams.get("type") || "");
  const [filterStartDate, setFilterStartDate] = useState(searchParams.get("startDate") || "");
  const [filterEndDate, setFilterEndDate] = useState(searchParams.get("endDate") || "");
  const [filterSearch, setFilterSearch] = useState(searchParams.get("search") || "");

  const [isPending, startTransition] = useTransition();

  const formatBalanceValue = (amount: number, currency: string) => {
    if (currency === "BOB") return formatCurrency(amount);
    const symbol = currency === "USD" ? "$" : "€";
    return `${symbol}${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getBalanceColorClass = (currency: string) => {
    if (currency === "USD") return "text-green-600 dark:text-green-400";
    if (currency === "EUR") return "text-blue-600 dark:text-blue-400";
    return "text-foreground";
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", newPage.toString());
    router.push(`?${params.toString()}`);
  };

  const handleExportCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsExporting(true);

    try {
      const result = await getPaginatedTransactionsAction({
        accountId: account.id,
        startDate: exportStartDate || undefined,
        endDate: exportEndDate || undefined,
        page: 1,
        limit: 10000,
      });

      if (!result || !result.data || result.data.length === 0) {
        alert("No hay transacciones en este rango de fechas para exportar.");
        setIsExporting(false);
        return;
      }

      const csvData = result.data.map((tx) => {
        const dt = new Date(tx.createdAt);
        return {
          Fecha: `${dt.getFullYear()}-${(dt.getMonth() + 1).toString().padStart(2, "0")}-${dt.getDate().toString().padStart(2, "0")} ${dt.getHours().toString().padStart(2, "0")}:${dt.getMinutes().toString().padStart(2, "0")}`,
          Tipo: tx.type === "INCOME" ? "Ingreso" : "Egreso",
          Referencia: tx.referenceType,
          Concepto: tx.description || "-",
          Monto: tx.type === "INCOME" ? tx.amount : -tx.amount,
          Moneda: tx.currency,
          Balance: tx.runningBalance,
        };
      });

      const csv = Papa.unparse(csvData);
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }); // UTF-8 BOM
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Reporte_${account.name.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setIsExportModalOpen(false);
      setExportStartDate("");
      setExportEndDate("");
    } catch (error) {
      console.error(error);
      alert("Error al exportar los datos.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleUpdateTransaction = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingTransaction) return;

    const formData = new FormData(e.currentTarget);
    const newAmount = parseFloat(formData.get("amount") as string);
    const isSpecialType = ["SALE", "OPEX"].includes(editingTransaction.referenceType);
    const amountChanged = newAmount !== editingTransaction.amount;

    // Move currency from account
    const targetAccountId = formData.get("accountId") as string;
    const targetAccount = allAccounts.find((a) => a.id === targetAccountId);
    formData.set("currency", targetAccount?.currency || "BOB");

    // Lógica de Ajuste Contable (SALE/OPEX)
    if (isSpecialType && amountChanged) {
      const diff = newAmount - editingTransaction.amount;

      let typeLabel = "";
      if (editingTransaction.type === "INCOME") {
        typeLabel = diff > 0 ? "INGRESO adicional" : "EGRESO de ajuste (resta)";
      } else {
        typeLabel = diff > 0 ? "EGRESO adicional" : "INGRESO (reintegro)";
      }

      const isConfirmed = confirm(
        `Para mantener el rastro de auditoría, no se modificará el monto original de ${editingTransaction.amount} Bs.\n\nSe creará un nuevo ${typeLabel} de ${Math.abs(diff)} Bs para ajustar el total a ${newAmount} Bs.\n\n¿Deseas confirmar este ajuste?`,
      );

      if (!isConfirmed) return;

      startTransition(async () => {
        try {
          const res = await adjustFinancialTransactionAction(editingTransaction.id, formData);
          if (res.success) {
            setIsEditModalOpen(false);
            window.location.reload();
          } else {
            alert(res.error || "Error al registrar el ajuste.");
          }
        } catch {
          alert("Error inesperado al procesar el ajuste.");
        }
      });
      return;
    }

    // Edición estándar para otros tipos o si no cambió el monto
    startTransition(async () => {
      try {
        const res = await updateTransactionAction(editingTransaction.id, formData);
        if (res.success) {
          setIsEditModalOpen(false);
          window.location.reload();
        } else {
          alert(res.error || "Error al actualizar la transacción.");
        }
      } catch {
        alert("Ocurrió un error inesperado.");
      }
    });
  };

  const handleDeleteTransaction = async (tx: FinancialTransaction) => {
    if (tx.referenceType !== "MANUAL") return;

    if (
      confirm(
        "¿Estás seguro de que deseas eliminar permanentemente este registro manual? Esto recalculará los saldos posteriores automáticamente.",
      )
    ) {
      startTransition(async () => {
        try {
          const res = await deleteManualTransactionAction(tx.id);
          if (res.success) {
            window.location.reload();
          } else {
            alert(res.error || "Error al eliminar la transacción.");
          }
        } catch {
          alert("Ocurrió un error inesperado al eliminar.");
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* CABECERA (Breadcrumbs + Título + Botón) */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-card-border shadow-sm">
        <div className="flex-1 min-w-0">
          <Breadcrumbs
            items={[{ label: "Finanzas", href: "/finances" }, { label: account.name }]}
          />
          <div className="flex items-center gap-3 mt-4">
            <h1 className="text-2xl font-black tracking-tight text-foreground truncate">
              {account.name}
            </h1>
            {account.isDefault && (
              <span className="text-[10px] uppercase font-black tracking-widest bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 px-2 py-1 rounded-md mb-1 shrink-0">
                Default
              </span>
            )}
          </div>
          <p className="text-muted mt-1 text-sm leading-relaxed uppercase tracking-widest font-bold">
            {account.type} • {account.currency}
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex flex-col items-start md:items-end md:mr-6 md:pr-6 md:border-r border-card-border/50">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted">
              Balance Actual
            </span>
            <span className={`text-2xl font-black ${getBalanceColorClass(account.currency)}`}>
              {formatBalanceValue(account.balance, account.currency)}
            </span>
          </div>

          <Button
            onClick={() => setIsModalOpen(true)}
            variant="primary"
            leftIcon={<PlusIcon className="h-5 w-5 stroke-[2.5]" />}
          >
            Nueva Transacción
          </Button>
        </div>
      </header>

      {/* SECCIÓN 2: El Historial (Ledger) */}
      <div className="bg-card rounded-2xl border border-card-border/50 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-card-border flex items-center justify-between">
          <h2 className="font-bold text-lg">Historial de Movimientos</h2>
          <Button
            onClick={() => setIsExportModalOpen(true)}
            variant="outline"
            size="sm"
            leftIcon={<ArrowDownTrayIcon className="h-4 w-4" />}
          >
            Descargar
          </Button>
        </div>

        {/* BARRA DE FILTROS */}
        <div className="p-4 border-b border-card-border bg-neutral-50/50 dark:bg-neutral-900/30">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const params = new URLSearchParams(searchParams.toString());
              params.set("page", "1");
              if (filterType) params.set("type", filterType);
              else params.delete("type");

              if (filterStartDate) params.set("startDate", filterStartDate);
              else params.delete("startDate");

              if (filterEndDate) params.set("endDate", filterEndDate);
              else params.delete("endDate");

              if (filterSearch) params.set("search", filterSearch);
              else params.delete("search");

              router.push(`?${params.toString()}`);
            }}
            className="flex flex-col lg:flex-row gap-4 items-end"
          >
            <div className="w-full lg:w-auto">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-1 ml-1">
                Tipo
              </label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full lg:w-32 rounded-xl border-card-border bg-card py-2 px-3 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              >
                <option value="">Todos</option>
                <option value="INCOME">Ingresos</option>
                <option value="EXPENSE">Egresos</option>
              </select>
            </div>
            <div className="w-full lg:w-auto">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-1 ml-1">
                Desde
              </label>
              <input
                type="date"
                value={filterStartDate}
                onChange={(e) => setFilterStartDate(e.target.value)}
                className="w-full lg:w-36 rounded-xl border-card-border bg-card py-2 px-3 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              />
            </div>
            <div className="w-full lg:w-auto">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-1 ml-1">
                Hasta
              </label>
              <input
                type="date"
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="w-full lg:w-36 rounded-xl border-card-border bg-card py-2 px-3 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              />
            </div>
            <div className="flex-1 w-full lg:w-auto">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-1 ml-1">
                Buscar (Concepto/Ref)
              </label>
              <input
                type="text"
                placeholder="Ej. Venta #12345"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                className="w-full rounded-xl border-card-border bg-card py-2 px-3 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              />
            </div>
            <div className="flex gap-2 w-full lg:w-auto">
              <Button type="submit" variant="primary" className="flex-1 lg:flex-none">
                Filtrar
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1 lg:flex-none"
                onClick={() => {
                  setFilterType("");
                  setFilterStartDate("");
                  setFilterEndDate("");
                  setFilterSearch("");
                  router.push("?");
                }}
              >
                Limpiar
              </Button>
            </div>
          </form>
        </div>

        {ledger.length === 0 ? (
          <div className="p-8 text-center text-muted">
            No hay movimientos financieros registrados en esta cuenta todavía.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase tracking-widest text-muted bg-neutral-50/50 dark:bg-neutral-900/50">
                  <tr>
                    <th className="px-6 py-4 font-bold border-b border-card-border">Fecha</th>
                    <th className="px-6 py-4 font-bold border-b border-card-border">Tipo / Ref</th>
                    <th className="px-6 py-4 font-bold border-b border-card-border">Concepto</th>
                    <th className="px-6 py-4 font-bold border-b border-card-border text-right">
                      Monto
                    </th>
                    <th className="px-6 py-4 font-bold border-b border-card-border text-right">
                      Balance
                    </th>
                    <th className="px-6 py-4 font-bold border-b border-card-border text-center">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {ledger.map((tx) => {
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
                        <td className="px-6 py-4">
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
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-foreground font-medium">
                            {tx.referenceType === "SALE" && tx.referenceId ? (
                              <div className="flex flex-col">
                                <span className="text-[11px] leading-tight block mb-0.5">
                                  {tx.description?.split("(Venta #")[0] || tx.description}
                                </span>
                                <Link
                                  href={`/sales/${tx.referenceId}`}
                                  className="inline-flex items-center text-[10px] font-black uppercase tracking-tighter text-blue-600 dark:text-blue-400 hover:text-blue-700 transition-colors"
                                >
                                  Venta #{tx.referenceId.substring(0, 5)}
                                </Link>
                              </div>
                            ) : (
                              tx.description || "-"
                            )}
                          </div>
                        </td>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-right font-black ${
                            tx.type === "INCOME" ? "text-green-600 dark:text-green-400" : ""
                          }`}
                        >
                          {tx.type === "INCOME" ? "+" : "-"}{" "}
                          {formatBalanceValue(tx.amount, tx.currency)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-muted font-bold">
                          {formatBalanceValue(tx.runningBalance, tx.currency)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              onClick={() => {
                                setEditingTransaction(tx);
                                setIsEditModalOpen(true);
                              }}
                              variant="ghost"
                              size="icon"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <PencilIcon className="w-4 h-4" />
                            </Button>
                            {tx.referenceType === "MANUAL" && (
                              <Button
                                onClick={() => handleDeleteTransaction(tx)}
                                variant="ghost"
                                size="icon"
                                title="Eliminar Registro Manual"
                                aria-label="Eliminar"
                                className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINACIÓN */}
            <div className="p-4 border-t border-card-border bg-neutral-50/30 dark:bg-neutral-900/10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-[10px] text-muted font-black uppercase tracking-widest">
                Mostrando {ledger.length} de {totalCount} movimientos
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1 || isPending}
                  variant="outline"
                  leftIcon={<ChevronLeftIcon className="w-4 h-4" />}
                >
                  Anterior
                </Button>
                <div className="px-4 text-[10px] font-black text-foreground">
                  Página {currentPage} de {Math.max(1, Math.ceil(totalCount / pageSize))}
                </div>
                <Button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= Math.ceil(totalCount / pageSize) || isPending}
                  variant="outline"
                  rightIcon={<ChevronRightIcon className="w-4 h-4" />}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* MODAL: Nueva Transacción Unificada */}
      <NewTransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        accounts={allAccounts}
        defaultAccountId={account.id}
      />
      {/* MODAL: EDITAR Transacción */}
      {isEditModalOpen && editingTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-card-border/50 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-card-border/50 shrink-0">
              <h3 className="font-bold text-lg text-foreground tracking-tight">
                Editar Movimiento
              </h3>
              <Button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                variant="ghost"
                size="icon"
                className="-mr-2"
                aria-label="Cerrar"
              >
                <XMarkIcon className="w-5 h-5" />
              </Button>
            </div>
            <form onSubmit={handleUpdateTransaction} className="p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Cuenta Destino
                  </label>
                  <select
                    name="accountId"
                    required
                    defaultValue={editingTransaction.accountId}
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                  >
                    {allAccounts
                      .filter((acc) => acc.currency === editingTransaction.currency)
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({acc.currency})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Tipo de Movimiento
                  </label>
                  <div
                    className={`mt-1 px-4 py-2.5 rounded-xl border border-card-border font-black text-xs uppercase tracking-wider flex items-center justify-center ${
                      editingTransaction.type === "INCOME"
                        ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
                        : "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
                    }`}
                  >
                    {editingTransaction.type === "INCOME" ? "Ingreso (+)" : "Egreso (-)"}
                  </div>
                  <input type="hidden" name="type" value={editingTransaction.type} />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Monto
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="amount"
                    required
                    defaultValue={editingTransaction.amount}
                    min="0.01"
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>

              <input type="hidden" name="referenceType" value={editingTransaction.referenceType} />

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Descripción
                </label>
                <input
                  type="text"
                  name="description"
                  defaultValue={editingTransaction.description || ""}
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              {editingTransaction.referenceType === "MANUAL" && (
                <>
                  {editingTransaction.currency !== "BOB" && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                        {`Tasa de Cambio (${editingTransaction.currency} → Bs.)`}
                      </label>
                      <input
                        type="number"
                        step="0.0001"
                        min="0.0001"
                        name="exchangeRate"
                        required
                        defaultValue={editingTransaction.exchangeRate ?? ""}
                        className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                      />
                    </div>
                  )}
                  <label className="flex items-start gap-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 px-4 py-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="affectsPnl"
                      defaultChecked={editingTransaction.affectsPnl}
                      className="mt-1 h-4 w-4 rounded border-card-border text-foreground focus:ring-foreground"
                    />
                    <span>
                      <span className="block font-semibold text-sm text-foreground">
                        ¿Afecta el Estado de Resultados?
                      </span>
                      <span className="block text-xs text-muted mt-0.5">
                        Desmárcalo para movimientos que no son ingreso/gasto real del negocio (ej.
                        aporte de capital, préstamo, retiro de socio).
                      </span>
                    </span>
                  </label>
                </>
              )}

              <div className="pt-4">
                <Button
                  type="submit"
                  isLoading={isPending}
                  variant="primary"
                  className="w-full md:py-3 md:h-14"
                >
                  Guardar Cambios
                </Button>
              </div>
              <p className="text-[10px] text-muted text-center leading-tight">
                Nota: Al guardar, se recalculará automáticamente el balance de las cuentas
                involucradas.
              </p>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Exportar a CSV */}
      {isExportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-card-border/50 animate-in zoom-in-95 duration-200 flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-card-border/50 shrink-0">
              <div>
                <h3 className="font-bold text-lg text-foreground tracking-tight leading-tight">
                  Descargar Reporte
                </h3>
                <p className="text-xs text-muted font-medium mt-0.5">{account.name}</p>
              </div>
              <Button
                type="button"
                onClick={() => setIsExportModalOpen(false)}
                variant="ghost"
                size="icon"
                className="-mr-2"
                aria-label="Cerrar"
              >
                <XMarkIcon className="w-5 h-5" />
              </Button>
            </div>
            <form onSubmit={handleExportCSV} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Fecha Desde
                  </label>
                  <input
                    type="date"
                    value={exportStartDate}
                    onChange={(e) => setExportStartDate(e.target.value)}
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Fecha Hasta
                  </label>
                  <input
                    type="date"
                    value={exportEndDate}
                    onChange={(e) => setExportEndDate(e.target.value)}
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  isLoading={isExporting}
                  disabled={!exportStartDate || !exportEndDate}
                  variant="primary"
                  className="w-full md:py-3 md:h-14"
                >
                  Descargar Archivo CSV
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

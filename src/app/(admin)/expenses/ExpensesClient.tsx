"use client";

import { useState, useTransition } from "react";
import {
  PlusIcon,
  TrashIcon,
  BanknotesIcon,
  PencilSquareIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
} from "@heroicons/react/20/solid";
import { createExpenseAction, deleteExpenseAction, updateExpenseAction } from "./actions";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatDate } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/currency";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import { Expense } from "@/core/domain/entities/Expense";
import { Pagination } from "@/components/Pagination";

const CATEGORIES = [
  "Marketing & Publicidad",
  "Insumos / Packaging",
  "Alquiler / Servicios",
  "Transporte / Envío",
  "Software & Suscripciones",
  "Comisiones & Gastos Bancarios",
  "Sueldos & Comisiones",
  "Fotografía & Contenido",
  "Impuestos & Tasas",
  "Mantenimiento",
  "Viajes & Logística",
  "Otros",
];

export default function ExpensesClient({
  initialExpenses,
  accounts,
  totalCount,
  totalPages,
  currentPage,
  totalAmount,
}: {
  initialExpenses: Expense[];
  accounts: AccountWithBalance[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  totalAmount: number;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Filter accounts to show only BOB
  const bobAccounts = accounts.filter((a) => a.currency === "BOB");
  const defaultAccount = bobAccounts.find((a) => a.isDefault);

  const [selectedAccountId, setSelectedAccountId] = useState(defaultAccount?.id || "");

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingExpense(null);
    setSelectedAccountId(defaultAccount?.id || "");
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar este gasto?")) return;

    startTransition(async () => {
      const result = await deleteExpenseAction(id);
      if (result.success) {
        router.refresh();
      } else {
        alert(result.error);
      }
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Gestión de Gastos (OPEX)" }]}
      />

      <div className="sm:flex sm:items-center sm:justify-between bg-card p-6 rounded-2xl border border-card-border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Gestión de Gastos Operativos
          </h1>
          <p className="mt-2 text-sm text-muted">
            Mostrando {initialExpenses.length} de {totalCount} gastos registrados.
          </p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 flex gap-3">
          <div className="flex flex-col items-end mr-6 pr-6 border-r border-card-border/50">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted">
              Total Gastos
            </span>
            <span className="text-xl font-black text-red-600 dark:text-red-400">
              {formatCurrency(totalAmount)}
            </span>
          </div>
          <Link
            href="/expenses/stats"
            className="inline-flex items-center justify-center rounded-xl border border-card-border bg-card px-4 py-2.5 text-sm font-black uppercase tracking-widest text-muted hover:text-foreground hover:bg-neutral-50 transition-all active:scale-95"
            aria-label="Ver estadísticas"
          >
            <ChartBarIcon className="-ml-1 mr-2 h-5 w-5" />
            Estadísticas
          </Link>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleAddNew}
          className="inline-flex items-center justify-center rounded-xl bg-foreground px-4 py-2.5 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
          aria-label="Nuevo Gasto"
        >
          <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
          Nuevo Gasto
        </button>
      </div>

      {/* Expenses Table */}
      <div className="bg-card shadow-sm ring-1 ring-card-border sm:rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-card-border/50">
            <thead className="bg-neutral-50 dark:bg-neutral-900/50">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-muted">
                  Fecha
                </th>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-muted">
                  Descripción
                </th>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-muted">
                  Categoría
                </th>
                <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest text-muted">
                  Monto
                </th>
                <th className="relative px-6 py-4 text-right pr-10 text-[10px] font-black uppercase tracking-widest text-muted">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/50">
              {initialExpenses.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-muted">
                    No hay gastos registrados en esta página.
                  </td>
                </tr>
              ) : (
                initialExpenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors"
                  >
                    <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-foreground">
                      {formatDate(expense.date)}
                    </td>
                    <td className="px-6 py-4 text-sm text-foreground">
                      <div className="font-bold">{expense.description}</div>
                      {expense.note && (
                        <div className="text-[10px] text-muted italic">{expense.note}</div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-neutral-100 dark:bg-neutral-800 px-2.5 py-0.5 text-[10px] font-bold text-muted uppercase tracking-wider border border-card-border">
                        {expense.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-black text-red-600 dark:text-red-400">
                      {formatCurrency(Number(expense.amount))}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                      <div className="flex justify-end gap-2 pr-4">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="text-muted hover:text-foreground p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all"
                          aria-label={`Editar ${expense.description}`}
                        >
                          <PencilSquareIcon className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className="text-red-500 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                          aria-label={`Eliminar ${expense.description}`}
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination component */}
        <div className="bg-neutral-50/50 dark:bg-neutral-900/30 border-t border-card-border/50 px-6 py-4">
          <Pagination totalPages={totalPages} currentPage={currentPage} />
        </div>
      </div>

      {/* Modal for New/Edit Expense */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-8 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-card w-full max-w-md rounded-3xl border border-card-border shadow-2xl p-8 transform animate-in slide-in-from-bottom-4 duration-300 my-auto">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-100 dark:bg-red-950/30 rounded-xl flex items-center justify-center text-red-600 dark:text-red-400">
                <BanknotesIcon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                {editingExpense ? "Editar Gasto" : "Nuevo Gasto"}
              </h3>
            </div>

            <form
              action={async (formData) => {
                // Add the selected account ID manually to formData if it's a new expense
                if (!editingExpense && selectedAccountId) {
                  formData.set("accountId", selectedAccountId);
                }

                startTransition(async () => {
                  const result = editingExpense
                    ? await updateExpenseAction(editingExpense.id, formData)
                    : await createExpenseAction(formData);

                  if (result.success) {
                    setIsModalOpen(false);
                    setEditingExpense(null);
                    router.refresh();
                  } else {
                    alert(result.error);
                  }
                });
              }}
              className="space-y-5"
            >
              {/* Account Selection (Only for new expenses) */}
              {!editingExpense && (
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Cuenta de Origen (Sólo BOB)
                  </label>
                  <div className="relative">
                    <select
                      value={selectedAccountId}
                      onChange={(e) => setSelectedAccountId(e.target.value)}
                      required
                      aria-label="Cuenta de Origen"
                      className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3.5 px-4 text-foreground font-black focus:ring-2 focus:ring-foreground transition-all appearance-none cursor-pointer"
                    >
                      <option value="">Selecciona una cuenta...</option>
                      {bobAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} ({formatCurrency(acc.balance)})
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-muted">
                      <BuildingLibraryIcon className="w-5 h-5" />
                    </div>
                  </div>
                  {bobAccounts.length === 0 && (
                    <p className="mt-2 text-[10px] text-red-500 font-bold ml-1 uppercase tracking-tighter">
                      ⚠️ No tienes cuentas en BOB configuradas
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Descripción
                </label>
                <input
                  type="text"
                  name="description"
                  required
                  defaultValue={editingExpense?.description || ""}
                  placeholder="Ej: Bolsas de boutique"
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Monto (Bs.)
                  </label>
                  <input
                    type="number"
                    name="amount"
                    step="0.01"
                    required
                    defaultValue={editingExpense?.amount || ""}
                    placeholder="0.00"
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={
                      editingExpense?.date
                        ? new Date(editingExpense.date).toISOString().split("T")[0]
                        : new Date().toISOString().split("T")[0]
                    }
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Categoría
                </label>
                <select
                  name="category"
                  required
                  defaultValue={editingExpense?.category || CATEGORIES[0]}
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all appearance-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Nota (Opcional)
                </label>
                <textarea
                  name="note"
                  rows={2}
                  defaultValue={editingExpense?.note || ""}
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingExpense(null);
                  }}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  aria-label="Guardar Gasto"
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
                >
                  {isPending ? "Guardando..." : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import { createManualTransactionAction, createTransferAction } from "../actions";
import { formatCurrency } from "@/lib/utils/currency";

type NewTransactionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  accounts: AccountWithBalance[];
  defaultAccountId?: string;
  onSuccess?: () => void;
};

export default function NewTransactionModal({
  isOpen,
  onClose,
  accounts,
  defaultAccountId,
  onSuccess,
}: NewTransactionModalProps) {
  const [isTransferTab, setIsTransferTab] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Manual state
  const [manualAccountId, setManualAccountId] = useState(defaultAccountId || "");
  const [txType, setTxType] = useState<"INCOME" | "EXPENSE">("INCOME");

  // Transfer state
  const [fromAccountId, setFromAccountId] = useState(defaultAccountId || "");
  const [toAccountId, setToAccountId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferRate, setTransferRate] = useState("");

  const selectedManualAccount = accounts.find((a) => a.id === manualAccountId);
  const selectedFromAccount = accounts.find((a) => a.id === fromAccountId);
  const selectedToAccount = accounts.find((a) => a.id === toAccountId);

  const needsExchangeRate =
    selectedFromAccount &&
    selectedToAccount &&
    selectedFromAccount.currency !== selectedToAccount.currency;

  // Lógica de cálculo de previsualización (Tasa siempre es Moneda Extranjera -> BOB)
  const calculatePreview = () => {
    if (!selectedFromAccount || !selectedToAccount) return null;
    const amount = parseFloat(transferAmount);
    const rate = parseFloat(transferRate);
    if (!amount || isNaN(amount)) return null;
    if (needsExchangeRate && (!rate || isNaN(rate))) return null;

    if (!needsExchangeRate) return { amount, currency: selectedToAccount.currency };

    // Si vamos de BOB a USD/EUR -> Dividimos
    if (selectedFromAccount.currency === "BOB") {
      return { amount: amount / rate, currency: selectedToAccount.currency };
    }
    // Si vamos de USD/EUR a BOB -> Multiplicamos
    return { amount: amount * rate, currency: selectedToAccount.currency };
  };

  const preview = calculatePreview();
  const foreignCurrency =
    selectedFromAccount?.currency === "BOB"
      ? selectedToAccount?.currency
      : selectedFromAccount?.currency;

  const handleCreateManualTx = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Auto-inject currency
    const accountId = formData.get("accountId") as string;
    const account = accounts.find((a) => a.id === accountId);
    if (account) {
      formData.set("currency", account.currency);
    }

    startTransition(async () => {
      try {
        const res = await createManualTransactionAction(formData);
        if (res.success) {
          if (onSuccess) onSuccess();
          else window.location.reload();
          onClose();
        } else {
          alert(res.error || "Error al registrar la transacción.");
        }
      } catch {
        alert("Ocurrió un error inesperado.");
      }
    });
  };

  const handleCreateTransfer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const res = await createTransferAction(formData);
        if (res.success) {
          if (onSuccess) onSuccess();
          else window.location.reload();
          onClose();
        } else {
          alert(res.error || "Error al registrar la transferencia.");
        }
      } catch {
        alert("Ocurrió un error inesperado.");
      }
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-card-border/50 animate-in zoom-in-95 duration-200 my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border/50">
          <h3 className="font-bold text-lg text-foreground tracking-tight">Nueva Transacción</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-2 text-muted hover:text-foreground hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-full transition-colors"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 pb-0">
          <div className="flex p-1.5 space-x-1.5 bg-neutral-100/80 dark:bg-neutral-900 rounded-2xl">
            <button
              type="button"
              onClick={() => setIsTransferTab(false)}
              className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
                !isTransferTab
                  ? "bg-foreground text-background shadow-lg scale-[1.02]"
                  : "text-muted hover:text-foreground hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50"
              }`}
            >
              Manual
            </button>
            <button
              type="button"
              onClick={() => setIsTransferTab(true)}
              className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-xl transition-all ${
                isTransferTab
                  ? "bg-foreground text-background shadow-lg scale-[1.02]"
                  : "text-muted hover:text-foreground hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50"
              }`}
            >
              Traspaso
            </button>
          </div>
        </div>

        <form
          onSubmit={isTransferTab ? handleCreateTransfer : handleCreateManualTx}
          className="p-6 space-y-5"
        >
          {!isTransferTab ? (
            <>
              {/* FORM MANUAL */}
              <div className="space-y-0">
                <label
                  htmlFor="manual-account-id"
                  className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                >
                  Abonar a / Retirar de
                </label>
                <select
                  id="manual-account-id"
                  name="accountId"
                  required
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-semibold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                  value={manualAccountId}
                  onChange={(e) => setManualAccountId(e.target.value)}
                >
                  <option value="">Selecciona la cuenta...</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-0">
                  <label
                    htmlFor="manual-type"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Tipo
                  </label>
                  <select
                    id="manual-type"
                    name="type"
                    required
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                    onChange={(e) => setTxType(e.target.value as "INCOME" | "EXPENSE")}
                    value={txType}
                  >
                    <option value="INCOME">Ingreso (+)</option>
                    <option value="EXPENSE">Egreso (-)</option>
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label
                    htmlFor="manual-amount"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Monto {selectedManualAccount ? `(${selectedManualAccount.currency})` : ""}
                  </label>
                  <input
                    id="manual-amount"
                    type="number"
                    step="0.01"
                    name="amount"
                    required
                    min="0.01"
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-0">
                  <label
                    htmlFor="manual-reference"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Concepto
                  </label>
                  <select
                    id="manual-reference"
                    name="referenceType"
                    required
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-semibold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                  >
                    {txType === "INCOME" && <option value="INITIAL_BALANCE">Saldo Inicial</option>}
                    <option value="MANUAL">Ajuste Manual</option>
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="manual-description"
                  className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                >
                  Descripción (Opcional)
                </label>
                <input
                  id="manual-description"
                  type="text"
                  name="description"
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  placeholder="Motivo del movimiento..."
                />
              </div>
            </>
          ) : (
            <>
              {/* FORM TRASPASO */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-0">
                  <label
                    htmlFor="transfer-from-id"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Cuenta Origen
                  </label>
                  <select
                    id="transfer-from-id"
                    name="fromAccountId"
                    required
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-semibold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                    value={fromAccountId}
                    onChange={(e) => setFromAccountId(e.target.value)}
                  >
                    <option value="">Selecciona...</option>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-0">
                  <label
                    htmlFor="transfer-to-id"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Cuenta Destino
                  </label>
                  <select
                    id="transfer-to-id"
                    name="toAccountId"
                    required
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-semibold focus:ring-2 focus:ring-foreground transition-all text-sm appearance-none cursor-pointer"
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                  >
                    <option value="">Selecciona...</option>
                    {accounts
                      .filter((a) => a.id !== fromAccountId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label
                    htmlFor="transfer-amount"
                    className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                  >
                    Monto a Transferir{" "}
                    {selectedFromAccount ? `(${selectedFromAccount.currency})` : ""}
                  </label>
                  <input
                    id="transfer-amount"
                    type="number"
                    step="0.01"
                    name="amount"
                    required
                    min="0.01"
                    className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                    placeholder="0.00"
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                  />
                </div>
              </div>

              {needsExchangeRate && (
                <div className="pt-2 pb-1 space-y-3 border-t border-card-border/50">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500 ml-1">
                    Conversión Requerida
                  </p>
                  <div className="space-y-0">
                    <label
                      htmlFor="transfer-rate"
                      className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                    >
                      Tasa de Cambio ({foreignCurrency} a BOB)
                    </label>
                    <input
                      id="transfer-rate"
                      type="number"
                      step="0.0001"
                      name="exchangeRate"
                      required
                      min="0.0001"
                      className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground font-bold focus:ring-2 focus:ring-foreground transition-all"
                      placeholder="Ej: 6.96"
                      value={transferRate}
                      onChange={(e) => setTransferRate(e.target.value)}
                    />
                    <p className="text-[10px] text-muted/60 mt-2 ml-1 italic font-medium">
                      {selectedFromAccount?.currency === "BOB" ? "Monto ÷ Tasa" : "Monto × Tasa"}
                    </p>
                  </div>
                </div>
              )}

              {preview && (
                <div className="p-4 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-xl border border-card-border/50 animate-in fade-in slide-in-from-top-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">
                    Se recibirán aprox.
                  </p>
                  <p className="text-xl font-black text-foreground">
                    {preview.currency === "BOB"
                      ? formatCurrency(preview.amount)
                      : preview.currency === "USD"
                        ? `$${preview.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : `€${preview.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="transfer-description"
                  className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1"
                >
                  Descripción (Opcional)
                </label>
                <input
                  id="transfer-description"
                  type="text"
                  name="description"
                  className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  placeholder="Motivo de la transferencia..."
                />
              </div>
            </>
          )}

          <div className="pt-4">
            <button
              type="submit"
              disabled={isPending}
              className="w-full justify-center flex items-center gap-2 px-4 py-4 md:py-3 md:h-14 bg-foreground text-background text-sm font-bold uppercase tracking-widest rounded-xl hover:scale-[1.02] transition-transform disabled:opacity-50"
            >
              {isPending ? "Procesando..." : "Confirmar Movimiento"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

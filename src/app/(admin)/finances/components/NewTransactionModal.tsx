"use client";

import { useState, useTransition } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { AccountWithBalance } from "@/core/use-cases/financial/GetAccounts";
import { createManualTransactionAction, createTransferAction } from "../actions";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ExchangeRateInput } from "@/components/ExchangeRateInput";

type NewTransactionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  accounts: AccountWithBalance[];
  defaultAccountId?: string;
  onSuccess?: () => void;
};

// --- Sub-components ---

function SubmitButton({ isPending }: { isPending: boolean }) {
  return (
    <div className="pt-4">
      <Button
        type="submit"
        isLoading={isPending}
        variant="primary"
        className="w-full md:py-3 md:h-14"
      >
        Confirmar Movimiento
      </Button>
    </div>
  );
}

function ManualForm({
  accounts,
  defaultAccountId,
  onClose,
  onSuccess,
}: Omit<NewTransactionModalProps, "isOpen">) {
  const [isPending, startTransition] = useTransition();
  const [manualAccountId, setManualAccountId] = useState(defaultAccountId || "");
  const [txType, setTxType] = useState<"INCOME" | "EXPENSE">("INCOME");

  const selectedManualAccount = accounts.find((a) => a.id === manualAccountId);
  const currencySuffix = selectedManualAccount ? `(${selectedManualAccount.currency})` : "";
  const amountLabel = `Monto ${currencySuffix}`;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const account = accounts.find((a) => a.id === (formData.get("accountId") as string));
    if (account) formData.set("currency", account.currency);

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

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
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
        <Input
          id="manual-amount"
          label={amountLabel}
          type="number"
          step="0.01"
          name="amount"
          required
          min="0.01"
          placeholder="0.00"
          containerClassName="col-span-2 sm:col-span-1"
        />
      </div>

      {selectedManualAccount && selectedManualAccount.currency !== "BOB" && (
        <ExchangeRateInput
          key={selectedManualAccount.id}
          id="manual-exchange-rate"
          currency={selectedManualAccount.currency as "USD" | "EUR"}
          name="exchangeRate"
          step="0.0001"
          min="0.0001"
          required
          placeholder="Ej: 6.96"
          description="1 unidad de moneda extranjera equivale a cuántos Bs."
        />
      )}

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

      <Input
        id="manual-description"
        label="Descripción (Opcional)"
        type="text"
        name="description"
        placeholder="Motivo del movimiento..."
      />

      <Input
        id="manual-date"
        label="Fecha y Hora (Opcional)"
        type="datetime-local"
        name="date"
        description="Si dejas este campo vacío, se usará la fecha actual."
      />

      <label className="flex items-start gap-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          name="affectsPnl"
          defaultChecked
          className="mt-1 h-4 w-4 rounded border-card-border text-foreground focus:ring-foreground"
        />
        <span>
          <span className="block font-semibold text-sm text-foreground">
            ¿Afecta el Estado de Resultados?
          </span>
          <span className="block text-xs text-muted mt-0.5">
            Desmárcalo para movimientos que no son ingreso/gasto real del negocio (ej. aporte de
            capital, préstamo, retiro de socio).
          </span>
        </span>
      </label>

      <SubmitButton isPending={isPending} />
    </form>
  );
}

function TransferForm({
  accounts,
  defaultAccountId,
  onClose,
  onSuccess,
}: Omit<NewTransactionModalProps, "isOpen">) {
  const [isPending, startTransition] = useTransition();
  const [fromAccountId, setFromAccountId] = useState(defaultAccountId || "");
  const [toAccountId, setToAccountId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [receivedAmount, setReceivedAmount] = useState("");

  const selectedFromAccount = accounts.find((a) => a.id === fromAccountId);
  const selectedToAccount = accounts.find((a) => a.id === toAccountId);

  const needsExchangeRate =
    selectedFromAccount &&
    selectedToAccount &&
    selectedFromAccount.currency !== selectedToAccount.currency;

  const RATE_PRECISION = 6;
  const computedRate = (() => {
    const src = parseFloat(transferAmount);
    const dest = parseFloat(receivedAmount);
    if (!src || !dest || isNaN(src) || isNaN(dest) || src <= 0 || dest <= 0) return null;
    // Inversa de RegisterInternalTransfer:
    //   fromBOB: amountIn = amount / rate  →  rate = amount / amountIn
    //   fromForeign: amountIn = amount * rate  →  rate = amountIn / amount
    return selectedFromAccount?.currency === "BOB"
      ? parseFloat((src / dest).toFixed(RATE_PRECISION))
      : parseFloat((dest / src).toFixed(RATE_PRECISION));
  })();

  const currencySuffix = selectedFromAccount ? `(${selectedFromAccount.currency})` : "";
  const amountLabel = `Monto a Transferir ${currencySuffix}`;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (computedRate !== null) {
      formData.set("exchangeRate", computedRate.toString());
    }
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

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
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

      <Input
        id="transfer-amount"
        label={amountLabel}
        type="number"
        step="0.01"
        name="amount"
        required
        min="0.01"
        placeholder="0.00"
        value={transferAmount}
        onChange={(e) => setTransferAmount(e.target.value)}
      />

      {needsExchangeRate && (
        <div className="pt-2 pb-1 space-y-3 border-t border-card-border/50">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500 ml-1">
            Conversión Requerida
          </p>
          <Input
            id="transfer-received"
            label={`Monto a Recibir (${selectedToAccount?.currency})`}
            type="number"
            step="0.01"
            required
            min="0.01"
            placeholder="0.00"
            value={receivedAmount}
            onChange={(e) => setReceivedAmount(e.target.value)}
            description="¿Cuánto acredita la cuenta destino?"
          />
        </div>
      )}

      {needsExchangeRate && computedRate !== null && (
        <div className="p-4 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-xl border border-card-border/50 animate-in fade-in slide-in-from-top-1 space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Resumen</p>
          <p className="text-sm font-semibold text-foreground">
            Enviando: {formatCurrency(parseFloat(transferAmount), selectedFromAccount!.currency)}
          </p>
          <p className="text-sm font-semibold text-foreground">
            Recibiendo: {formatCurrency(parseFloat(receivedAmount), selectedToAccount!.currency)}
          </p>
          <p className="text-xs text-muted mt-1">Tasa calculada: {computedRate}</p>
        </div>
      )}

      {!needsExchangeRate && transferAmount && selectedToAccount && (
        <div className="p-4 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-xl border border-card-border/50 animate-in fade-in slide-in-from-top-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">
            Se transferirán
          </p>
          <p className="text-xl font-black text-foreground">
            {formatCurrency(parseFloat(transferAmount), selectedToAccount.currency)}
          </p>
        </div>
      )}

      <Input
        id="transfer-description"
        label="Descripción (Opcional)"
        type="text"
        name="description"
        placeholder="Motivo de la transferencia..."
      />

      <Input
        id="transfer-date"
        label="Fecha y Hora (Opcional)"
        type="datetime-local"
        name="date"
        description="Si dejas este campo vacío, se usará la fecha actual."
      />

      <SubmitButton isPending={isPending} />
    </form>
  );
}

// --- Main Component ---

export default function NewTransactionModal({
  isOpen,
  onClose,
  accounts,
  defaultAccountId,
  onSuccess,
}: NewTransactionModalProps) {
  const [isTransferTab, setIsTransferTab] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card w-full max-w-md rounded-2xl shadow-2xl border border-card-border/50 animate-in zoom-in-95 duration-200 flex flex-col max-h-[calc(100vh-2rem)]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-card-border/50 shrink-0">
          <h3 className="font-bold text-lg text-foreground tracking-tight">Nueva Transacción</h3>
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="-mr-2"
            aria-label="Cerrar"
          >
            <XMarkIcon className="w-5 h-5" />
          </Button>
        </div>

        <div className="overflow-y-auto flex-1">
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

          {isTransferTab ? (
            <TransferForm
              accounts={accounts}
              defaultAccountId={defaultAccountId}
              onClose={onClose}
              onSuccess={onSuccess}
            />
          ) : (
            <ManualForm
              accounts={accounts}
              defaultAccountId={defaultAccountId}
              onClose={onClose}
              onSuccess={onSuccess}
            />
          )}
        </div>
      </div>
    </div>
  );
}

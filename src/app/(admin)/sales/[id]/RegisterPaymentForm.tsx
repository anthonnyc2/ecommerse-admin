"use client";

import { useActionState, useState, useEffect } from "react";
import { addPaymentAction } from "./payment-actions";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/sales-constants";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";

interface Props {
  saleId: string;
  maxAmount: number;
}

export default function RegisterPaymentForm({ saleId, maxAmount }: Props) {
  const [state, action, isPending] = useActionState(addPaymentAction, null);
  const [amount, setAmount] = useState(maxAmount);
  const [method, setMethod] = useState<PaymentMethod>(PAYMENT_METHODS[0]);

  useEffect(() => {
    if (state?.success) {
      // Clear form or show success (handled by revalidatePath usually)
    }
  }, [state]);

  return (
    <form
      action={action}
      className="p-6 bg-neutral-50 dark:bg-neutral-900/50 rounded-2xl border border-card-border"
    >
      <input type="hidden" name="saleId" value={saleId} />
      <input type="hidden" name="method" value={method} />

      <div className="space-y-4">
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Monto a Abonar (Bs.)
          </label>
          <input
            type="number"
            name="amount"
            min="1"
            max={maxAmount}
            value={amount || ""}
            onChange={(e) => {
              setAmount(parseFloat(e.target.value) || 0);
            }}
            className={`block w-full rounded-xl border py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 sm:text-sm font-black text-center transition-all ${
              amount > maxAmount
                ? "border-red-500 ring-2 ring-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-950/20 text-red-900 dark:text-red-400"
                : "border-card-border bg-card focus:ring-foreground"
            }`}
            placeholder="0.00"
          />
          {amount > maxAmount && (
            <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400 font-bold text-center animate-in fade-in slide-in-from-top-1">
              ⚠️ El monto no puede exceder el saldo de {formatCurrency(maxAmount)}
            </p>
          )}
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Forma de Pago
          </label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <Button
                key={m}
                type="button"
                variant={method === m ? "primary" : "outline"}
                size="sm"
                onClick={() => setMethod(m)}
                className="px-4 py-2"
              >
                {m}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Nota Opcional
          </label>
          <textarea
            name="note"
            rows={2}
            className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm transition-all"
            placeholder="Ej: Pago parcial, transferencia bancaria..."
          />
        </div>

        {state?.error && <p className="text-xs text-red-600 font-medium">{state.error}</p>}

        <Button
          type="submit"
          variant="primary"
          isLoading={isPending}
          disabled={amount <= 0 || amount > maxAmount}
          className="w-full py-3 uppercase tracking-widest"
        >
          Registrar Pago
        </Button>
      </div>
    </form>
  );
}

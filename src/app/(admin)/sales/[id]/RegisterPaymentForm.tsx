"use client";

import { useActionState, useState, useEffect } from "react";
import { addPaymentAction } from "./payment-actions";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/sales-constants";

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
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
            className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-black text-center transition-all"
          />
        </div>

        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Forma de Pago
          </label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  method === m
                    ? "bg-foreground text-background shadow-lg"
                    : "bg-card text-muted border border-card-border hover:border-foreground"
                }`}
              >
                {m}
              </button>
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

        {state?.error && (
          <p className="text-xs text-red-600 font-medium">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={isPending || amount <= 0}
          className="w-full flex justify-center items-center rounded-xl bg-foreground text-background px-4 py-3 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
        >
          {isPending ? (
            <div className="h-4 w-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
          ) : (
            "Registrar Pago"
          )}
        </button>
      </div>
    </form>
  );
}

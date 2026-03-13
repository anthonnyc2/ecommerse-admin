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
      className="p-4 bg-neutral-50 rounded-lg border border-neutral-200"
    >
      <input type="hidden" name="saleId" value={saleId} />
      <input type="hidden" name="method" value={method} />

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-neutral-500 mb-2">
            Monto a Abonar (Bs.)
          </label>
          <input
            type="number"
            name="amount"
            min="1"
            max={maxAmount}
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
            className="block w-full rounded-md border-0 py-2 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm font-bold text-center"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-neutral-500 mb-2">
            Forma de Pago
          </label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-medium transition-all ${
                  method === m
                    ? "bg-black text-white"
                    : "bg-white text-neutral-600 border border-neutral-200 hover:border-neutral-300"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-neutral-500 mb-2">
            Nota Opcional
          </label>
          <textarea
            name="note"
            rows={2}
            className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm"
            placeholder="Ej: Pago parcial, transferencia bancaria..."
          />
        </div>

        {state?.error && (
          <p className="text-xs text-red-600 font-medium">{state.error}</p>
        )}

        <button
          type="submit"
          disabled={isPending || amount <= 0}
          className="w-full flex justify-center items-center rounded-md bg-black px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {isPending ? (
            <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            "Registrar Pago"
          )}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useEffect } from "react";
import { inventoryAdjustmentAction } from "../actions";
import { XMarkIcon } from "@heroicons/react/24/outline";

interface Props {
  variantId: string;
  sku: string;
  mode: "RESTOCK" | "ADJUSTMENT";
  onClose: () => void;
}

export default function InventoryActionModal({
  variantId,
  sku,
  mode,
  onClose,
}: Props) {
  const [state, formAction, pending] = useActionState(
    inventoryAdjustmentAction,
    null as { error?: string; success?: boolean } | null,
  );

  useEffect(() => {
    if (state?.success) {
      onClose();
    }
  }, [state, onClose]);

  const title =
    mode === "RESTOCK" ? "Ingresar Mercadería" : "Ajustar Stock Manual";
  const description =
    mode === "RESTOCK"
      ? `Añade nuevas unidades recibidas al inventario de ${sku}.`
      : `Corrige manualmente el stock de ${sku} (usa números negativos para mermas o pérdidas).`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-neutral-100 flex justify-between items-center bg-neutral-50/50">
          <h2 className="text-lg font-bold text-neutral-900">{title}</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-neutral-200 rounded-lg transition-colors"
          >
            <XMarkIcon className="h-5 w-5 text-neutral-500" />
          </button>
        </div>

        <form action={formAction} className="p-6 space-y-4">
          <input type="hidden" name="variantId" value={variantId} />
          <input type="hidden" name="type" value={mode} />

          {state?.error && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600 font-medium">
              {state.error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2">
              Variante Seleccionada
            </label>
            <div className="p-3 bg-neutral-100 rounded-lg text-sm font-semibold text-neutral-700">
              {sku}
            </div>
          </div>

          <div>
            <label
              htmlFor="quantity"
              className="block text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2"
            >
              Cantidad a {mode === "RESTOCK" ? "Añadir" : "Ajustar"}
            </label>
            <input
              autoFocus
              type="number"
              id="quantity"
              name="quantity"
              required
              className="block w-full rounded-xl border-0 py-3 px-4 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm font-bold"
              placeholder={
                mode === "RESTOCK"
                  ? "Ej: 10"
                  : "Ej: -2 para una reducción en stock"
              }
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="flex-1 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-semibold hover:bg-neutral-800 disabled:opacity-50 transition-all shadow-sm"
            >
              {pending ? "Guardando..." : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

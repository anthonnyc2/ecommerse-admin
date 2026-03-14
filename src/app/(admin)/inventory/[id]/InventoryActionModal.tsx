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
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-card-border">
        <div className="px-6 py-4 border-b border-card-border/50 bg-neutral-100/50 dark:bg-neutral-900/50">
          <div className="flex justify-between items-center mb-1">
            <h2 className="text-lg font-black text-foreground uppercase tracking-tight leading-none">{title}</h2>
            <button
              onClick={onClose}
              type="button"
              className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-lg transition-colors"
            >
              <XMarkIcon className="h-5 w-5 text-muted" />
            </button>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            {description}
          </p>
        </div>

        <form action={formAction} className="p-6 space-y-4">
          <input type="hidden" name="variantId" value={variantId} />
          <input type="hidden" name="type" value={mode} />

          {state?.error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900/50 rounded-xl text-sm text-red-700 dark:text-red-400 font-medium">
              {state.error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-muted uppercase tracking-wider mb-2 ml-1">
              Variante Seleccionada
            </label>
            <div className="p-3 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-xl text-sm font-black text-foreground border border-card-border shadow-inner">
              {sku}
            </div>
          </div>

          <div>
            <label
              htmlFor="quantity"
              className="block text-[10px] font-bold text-muted uppercase tracking-wider mb-2 ml-1"
            >
              Cantidad a {mode === "RESTOCK" ? "Añadir" : "Ajustar"}
            </label>
            <input
              autoFocus
              type="number"
              id="quantity"
              name="quantity"
              required
              className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-black transition-all"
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
              className="flex-1 px-4 py-3 rounded-xl border border-card-border bg-neutral-100 dark:bg-neutral-900/50 text-sm font-bold text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all uppercase tracking-widest active:scale-95"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
            >
              {pending ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                  <span>Guardando...</span>
                </div>
              ) : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

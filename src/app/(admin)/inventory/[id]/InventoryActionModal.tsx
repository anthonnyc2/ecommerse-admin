"use client";

import { useActionState, useEffect, useState } from "react";
import { inventoryAdjustmentAction } from "../actions";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const ADJUSTMENT_REASONS = [
  { value: "LOSS", label: "Pérdida" },
  { value: "DAMAGE", label: "Daño" },
  { value: "THEFT", label: "Robo" },
  { value: "CORRECTION", label: "Corrección" },
] as const;

interface Props {
  variantId: string;
  sku: string;
  mode: "RESTOCK" | "ADJUSTMENT";
  onClose: () => void;
}

export default function InventoryActionModal({ variantId, sku, mode, onClose }: Props) {
  const [state, formAction, pending] = useActionState(
    inventoryAdjustmentAction,
    null as { error?: string; success?: boolean } | null,
  );
  const [quantity, setQuantity] = useState("");

  useEffect(() => {
    if (state?.success) {
      onClose();
    }
  }, [state, onClose]);

  const isShrinkage = mode === "ADJUSTMENT" && Number(quantity) < 0;

  const title = mode === "RESTOCK" ? "Ingresar Mercadería" : "Ajustar Stock Manual";
  const description =
    mode === "RESTOCK"
      ? `Añade nuevas unidades recibidas al inventario de ${sku}.`
      : `Corrige manualmente el stock de ${sku} (usa números negativos para mermas o pérdidas).`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-card-border">
        <div className="px-6 py-4 border-b border-card-border/50 bg-neutral-100/50 dark:bg-neutral-900/50">
          <div className="flex justify-between items-center mb-1">
            <h2 className="text-lg font-black text-foreground uppercase tracking-tight leading-none">
              {title}
            </h2>
            <Button onClick={onClose} type="button" variant="ghost" size="icon" aria-label="Cerrar">
              <XMarkIcon className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-xs text-muted leading-relaxed">{description}</p>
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

          <Input
            autoFocus
            type="number"
            id="quantity"
            name="quantity"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            label={`Cantidad a ${mode === "RESTOCK" ? "Añadir" : "Ajustar"}`}
            placeholder={mode === "RESTOCK" ? "Ej: 10" : "Ej: -2 para una reducción en stock"}
            className="font-black"
          />

          {isShrinkage && (
            <div>
              <label
                htmlFor="reason"
                className="block text-[10px] font-black text-muted uppercase mb-2 tracking-widest ml-1"
              >
                Motivo <span className="text-red-500">*</span>
              </label>
              <select
                id="reason"
                name="reason"
                required
                defaultValue=""
                className="w-full rounded-xl border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all appearance-none"
              >
                <option value="" disabled>
                  Selecciona un motivo
                </option>
                {ADJUSTMENT_REASONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="pt-4 flex gap-3">
            <Button type="button" onClick={onClose} variant="secondary" className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={pending} variant="primary" className="flex-1">
              Confirmar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

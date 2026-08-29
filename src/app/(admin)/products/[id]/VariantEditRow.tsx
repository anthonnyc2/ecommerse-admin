"use client";

import { useState } from "react";
import { useActionState } from "react";
import { updateVariantAction } from "./actions";
import { ProductVariant } from "@/core/domain/entities/Product";
import ColorSelect from "@/components/ColorSelect";
import SizeSelect from "@/components/SizeSelect";
import { Input } from "@/components/ui/Input";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";

interface VariantEditRowProps {
  variant: ProductVariant;
  productId: string;
  showCost: boolean;
}

export default function VariantEditRow({ variant, productId, showCost }: VariantEditRowProps) {
  const [state, formAction, pending] = useActionState(
    updateVariantAction,
    null as { success?: boolean; error?: string } | null,
  );

  const [costs, setCosts] = useState({
    eur: variant.costEur || 0,
    shipping: variant.shippingEur || 0,
    rate: variant.exchangeRate || 1,
    totalBs: variant.costPriceBs || 0,
  });

  const handleCostChange = (field: string, value: number) => {
    const updated = { ...costs, [field]: value };
    updated.totalBs = (Number(updated.eur) + Number(updated.shipping)) * Number(updated.rate);
    setCosts(updated);
  };

  const { suggestedRate } = useExchangeRatePrefill("EUR");
  const suggestedRateRounded =
    suggestedRate !== null ? Number(suggestedRate.toFixed(RATE_DECIMALS)) : null;

  // For existing variants, we disable SKU and Size changes to maintain traceability.
  // We also remove the reactive SKU update logic for existing items.

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-card-border p-5 space-y-4 bg-card/50 dark:bg-neutral-900/20 hover:border-muted/50 transition-colors group"
    >
      {/* Hidden fields */}
      <input type="hidden" name="variantId" value={variant.id} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="sku" value={variant.sku} />
      <input type="hidden" name="size" value={variant.size || ""} />

      {/* Status messages */}
      {state?.error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-[10px] text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50 font-bold uppercase tracking-widest">
          {state.error}
        </div>
      )}
      {state?.success && (
        <div className="rounded-xl bg-green-50 dark:bg-green-950/20 p-3 text-[10px] text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900/50 font-bold uppercase tracking-widest">
          ✓ Guardado correctamente
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 items-end">
        {/* SKU */}
        <Input
          label="SKU (Fijo)"
          type="text"
          value={variant.sku}
          disabled
          containerClassName="col-span-2 sm:col-span-1 lg:col-span-2"
        />

        {/* Price */}
        <Input
          label="Venta (Bs.)"
          type="number"
          name="price"
          defaultValue={variant.price}
          min="0.01"
          step="0.01"
          required
          className="font-black"
        />

        {/* Compare At Price */}
        <Input
          label="Original (Opc)"
          type="number"
          name="compareAtPrice"
          defaultValue={variant.compareAtPrice ?? ""}
          min="0.01"
          step="0.01"
          placeholder="—"
        />

        {/* Size */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Talla
          </label>
          <SizeSelect value={variant.size || ""} disabled={true} />
        </div>

        {/* Color */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Color
          </label>
          <ColorSelect value={variant.colorId || variant.color} disabled={true} />
          <input type="hidden" name="color" value={variant.color || ""} />
          <input type="hidden" name="colorId" value={variant.colorId || ""} />
        </div>
      </div>

      {/* SHEIN Calculator for individual variant — solo admin ve/edita costos */}
      {showCost && (
        <div className="bg-neutral-50 dark:bg-neutral-900/40 p-4 rounded-xl border border-card-border/50 space-y-3">
          <div className="flex items-center gap-2">
            <div className="bg-amber-100 dark:bg-amber-950/30 p-1.5 rounded-lg">
              <svg
                className="w-3.5 h-3.5 text-amber-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path
                  d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-muted">
              Ajuste de Costos
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input
              label="Items (€)"
              type="number"
              name="costEur"
              step="0.01"
              value={costs.eur}
              onChange={(e) => handleCostChange("eur", Number(e.target.value))}
              placeholder="0.00"
              py="py-1.5"
              className="text-[11px]"
              labelClassName="text-[9px] text-muted/70 mb-1"
            />
            <Input
              label="Envío (€)"
              type="number"
              name="shippingEur"
              step="0.01"
              value={costs.shipping}
              onChange={(e) => handleCostChange("shipping", Number(e.target.value))}
              placeholder="0.00"
              py="py-1.5"
              className="text-[11px]"
              labelClassName="text-[9px] text-muted/70 mb-1"
            />
            <div>
              <Input
                label="Cambio (Bs/€)"
                type="number"
                name="exchangeRate"
                step="0.01"
                value={costs.rate}
                onChange={(e) => handleCostChange("rate", Number(e.target.value))}
                placeholder="1.00"
                py="py-1.5"
                className="text-[11px]"
                labelClassName="text-[9px] text-muted/70 mb-1"
              />
              {suggestedRateRounded !== null && Number(costs.rate) !== suggestedRateRounded && (
                <p className="mt-1 text-[9px] text-muted">
                  Sugerida: {suggestedRateRounded.toFixed(RATE_DECIMALS)}{" "}
                  <button
                    type="button"
                    onClick={() => handleCostChange("rate", suggestedRateRounded)}
                    className="underline font-bold text-foreground"
                  >
                    Usar
                  </button>
                </p>
              )}
            </div>
            <Input
              label="Costo (Bs)"
              type="number"
              name="costPriceBs"
              value={costs.totalBs.toFixed(2)}
              readOnly
              py="py-1.5"
              className="font-black text-[11px] cursor-not-allowed"
              labelClassName="text-[9px] text-amber-700 dark:text-amber-500 mb-1"
            />
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-foreground text-background px-6 py-2 text-[10px] font-black uppercase tracking-widest shadow-md hover:opacity-90 disabled:opacity-30 transition-all active:scale-95"
        >
          {pending ? (
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
              <span>Guardando…</span>
            </div>
          ) : (
            "Guardar variante"
          )}
        </button>
      </div>
    </form>
  );
}

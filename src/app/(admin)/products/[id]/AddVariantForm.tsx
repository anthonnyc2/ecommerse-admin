"use client";

import { useActionState, useState, useEffect, useMemo } from "react";
import { addVariantAction } from "./actions";
import ColorSelect from "@/components/ColorSelect";
import SizeSelect from "@/components/SizeSelect";
import { Input } from "@/components/ui/Input";
import { formatSKU, generateProductCode } from "@/lib/sku";
import { ProductWithDetails, Color } from "@/core/domain/entities/Product";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";

interface AddVariantFormProps {
  productId: string;
  product: ProductWithDetails;
  showCost?: boolean;
  action?: (
    prevState: { success?: boolean; error?: string } | null | undefined,
    formData: FormData,
  ) => Promise<{ success?: boolean; error?: string } | null | undefined>;
}

export default function AddVariantForm({
  productId,
  product,
  showCost = true,
  action = addVariantAction,
}: AddVariantFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    action,
    null as { success?: boolean; error?: string } | null,
  );
  const [sku, setSku] = useState("");
  const [color, setColor] = useState("");
  const [colorId, setColorId] = useState("");
  const [size, setSize] = useState("");
  const [costs, setCosts] = useState({
    eur: "",
    shipping: "",
    rate: "",
    totalBs: 0,
  });

  const handleCostChange = (field: string, value: string) => {
    const updated = { ...costs, [field]: value };
    updated.totalBs = (Number(updated.eur) + Number(updated.shipping)) * Number(updated.rate);
    setCosts(updated);
  };

  const { suggestedRate } = useExchangeRatePrefill("EUR");
  const suggestedRateFormatted =
    suggestedRate !== null ? suggestedRate.toFixed(RATE_DECIMALS) : null;

  useEffect(() => {
    if (!isOpen || suggestedRateFormatted === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time prefill when the async suggestion arrives, only if the user hasn't typed a rate
    setCosts((prev) => {
      if (prev.rate) return prev;
      return {
        ...prev,
        rate: suggestedRateFormatted,
        totalBs: (Number(prev.eur) + Number(prev.shipping)) * Number(suggestedRateFormatted),
      };
    });
  }, [isOpen, suggestedRateFormatted]);

  // Close form on success
  useEffect(() => {
    if (state?.success) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- closing the form in reaction to the server action's result, not derived render state
      setIsOpen(false);
    }
  }, [state]);

  // Determine the product code from existing variants
  const productCode = useMemo(() => {
    if (product.variants.length > 0) {
      const firstSku = product.variants[0].sku;
      const match = firstSku.match(/^[A-Z]{3}([A-Z0-9]{4})/);
      return match ? match[1] : generateProductCode();
    }
    return generateProductCode();
  }, [product.variants]);

  const updateSize = (newSize: string) => {
    setSize(newSize);
    setSku(
      formatSKU(
        product.categoryCode || product.category?.substring(0, 3).toUpperCase() || "",
        productCode,
        color,
        newSize,
      ),
    );
  };

  const updateColor = (clr: Color | null) => {
    const newColor = clr?.name.toUpperCase() || "";
    const newId = clr?.id || "";
    setColor(newColor);
    setColorId(newId);
    setSku(
      formatSKU(
        product.categoryCode || product.category?.substring(0, 3).toUpperCase() || "",
        productCode,
        newColor,
        size,
      ),
    );
  };

  // Initial SKU generation - we only run this once when the form is opened
  useEffect(() => {
    if (!sku && (product.categoryCode || product.category) && isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time SKU init when the form opens, guarded by the `!sku` check
      setSku(
        formatSKU(
          product.categoryCode || product.category?.substring(0, 3).toUpperCase() || "",
          productCode,
          color,
          size,
        ),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full py-6 border-2 border-dashed border-card-border rounded-2xl text-muted hover:text-foreground hover:border-foreground transition-all flex items-center justify-center gap-2 group bg-neutral-100/10 dark:bg-neutral-900/20"
      >
        <span className="text-xl group-hover:scale-125 transition-transform">+</span>
        <span className="text-sm font-bold uppercase tracking-widest">Agregar nueva variante</span>
      </button>
    );
  }

  return (
    <form
      action={formAction}
      role="form"
      className="rounded-2xl border border-card-border p-6 space-y-6 bg-card shadow-xl animate-in zoom-in-95 duration-200"
    >
      <div className="flex items-center justify-between border-b border-card-border/50 pb-4 mb-2">
        <h3 className="text-[10px] font-black uppercase text-muted tracking-widest">
          Nueva Variante
        </h3>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-muted hover:text-red-500 transition-colors"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>
      </div>

      <input type="hidden" name="productId" value={productId} />

      {state?.error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-[11px] text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50">
          <span className="font-bold uppercase text-[9px] block mb-0.5 tracking-widest">Error</span>
          {state.error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {/* SKU */}
        <Input
          id="variant-sku"
          type="text"
          name="sku"
          label="SKU *"
          placeholder="Ej. CAM-01-M"
          required
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          containerClassName="col-span-2 sm:col-span-1 lg:col-span-2"
        />

        {/* Price */}
        <Input
          id="variant-price"
          type="number"
          name="price"
          label="Precio *"
          min="0.01"
          step="0.01"
          required
          className="font-black"
          placeholder="0.00"
        />

        {/* Compare At Price */}
        <Input
          id="variant-compare-price"
          type="number"
          name="compareAtPrice"
          label="Original"
          min="0.01"
          step="0.01"
          placeholder="Tachado"
        />

        {/* Size */}
        <div>
          <label
            htmlFor="variant-size"
            className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
          >
            Talla
          </label>
          <SizeSelect id="variant-size" name="size" value={size} onChange={updateSize} required />
        </div>

        {/* Color */}
        <div>
          <label
            htmlFor="variant-color"
            className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
          >
            Color
          </label>
          <ColorSelect
            id="variant-color"
            value={colorId || color}
            onSelect={updateColor}
            required
          />
          <input type="hidden" name="color" value={color} />
          <input type="hidden" name="colorId" value={colorId} />
        </div>
      </div>

      {/* Calculator Section — solo admin ve/edita costos */}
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
              id="variant-cost-eur"
              type="number"
              name="costEur"
              label="Items (€)"
              step="0.01"
              value={costs.eur}
              onChange={(e) => handleCostChange("eur", e.target.value)}
              placeholder="0.00"
              py="py-1.5"
              className="text-[11px]"
              labelClassName="text-[9px] text-muted/70 mb-1"
            />
            <Input
              id="variant-ship-eur"
              type="number"
              name="shippingEur"
              label="Envío (€)"
              step="0.01"
              value={costs.shipping}
              onChange={(e) => handleCostChange("shipping", e.target.value)}
              placeholder="0.00"
              py="py-1.5"
              className="text-[11px]"
              labelClassName="text-[9px] text-muted/70 mb-1"
            />
            <div>
              <Input
                id="variant-rate-eur"
                type="number"
                name="exchangeRate"
                label="Cambio (Bs/€)"
                step="0.01"
                value={costs.rate}
                onChange={(e) => handleCostChange("rate", e.target.value)}
                placeholder="1.00"
                py="py-1.5"
                className="text-[11px]"
                labelClassName="text-[9px] text-muted/70 mb-1"
              />
              {suggestedRateFormatted !== null && costs.rate !== suggestedRateFormatted && (
                <p className="mt-1 text-[9px] text-muted">
                  Sugerida: {suggestedRateFormatted}{" "}
                  <button
                    type="button"
                    onClick={() => handleCostChange("rate", suggestedRateFormatted)}
                    className="underline font-bold text-foreground"
                  >
                    Usar
                  </button>
                </p>
              )}
            </div>
            <Input
              id="variant-total-bs"
              type="number"
              name="costPriceBs"
              label="Costo (Bs)"
              value={costs.totalBs.toFixed(2)}
              readOnly
              py="py-1.5"
              className="font-black text-[11px] cursor-not-allowed"
              labelClassName="text-[9px] text-amber-700 dark:text-amber-500 mb-1"
            />
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-card-border/50">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="px-6 py-2.5 text-[10px] font-black uppercase tracking-widest text-muted hover:text-foreground transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-foreground text-background px-8 py-3 text-[10px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-95"
        >
          {pending ? (
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
              <span>Creando…</span>
            </div>
          ) : (
            "Finalizar y crear"
          )}
        </button>
      </div>
    </form>
  );
}

'use client';

import { useActionState, useState, useEffect, useMemo } from 'react';
import { addVariantAction } from './actions';
import ColorSelect from '@/components/ColorSelect';
import SizeSelect from '@/components/SizeSelect';
import { formatSKU, generateProductCode } from '@/lib/sku';
import { ProductWithDetails } from '@/core/domain/entities/Product';

interface AddVariantFormProps {
  productId: string;
  product: ProductWithDetails;
}

export default function AddVariantForm({ productId, product }: AddVariantFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    addVariantAction,
    null as { success?: boolean; error?: string } | null,
  );
  const [sku, setSku] = useState("");
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");

  // Close form on success
  useEffect(() => {
    if (state?.success) {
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
    setSku(formatSKU(product.category || "", productCode, color, newSize));
  };

  const updateColor = (newColor: string) => {
    setColor(newColor);
    setSku(formatSKU(product.category || "", productCode, newColor, size));
  };

  // Initial SKU generation - we only run this once when the form is opened
  useEffect(() => {
    if (!sku && product.category && isOpen) {
       setSku(formatSKU(product.category, productCode, color, size));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]); 

  const inputClass =
    "block w-full rounded-xl border border-card-border bg-card py-2 px-3 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all";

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
    <form action={formAction} className="rounded-2xl border border-card-border p-6 space-y-6 bg-card shadow-xl animate-in zoom-in-95 duration-200">
      <div className="flex items-center justify-between border-b border-card-border/50 pb-4 mb-2">
        <h3 className="text-[10px] font-black uppercase text-muted tracking-widest">Nueva Variante</h3>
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
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">SKU *</label>
          <input
            type="text"
            name="sku"
            placeholder="Ej. CAM-01-M"
            required
            className={inputClass}
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">Precio *</label>
          <input
            type="number"
            name="price"
            min="0.01"
            step="0.01"
            required
            className={`${inputClass} font-black`}
            placeholder="0.00"
          />
        </div>

        {/* Compare At Price */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">Original</label>
          <input
            type="number"
            name="compareAtPrice"
            min="0.01"
            step="0.01"
            placeholder="Tachado"
            className={inputClass}
          />
        </div>

        {/* Size */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">Talla</label>
          <SizeSelect
            name="size"
            value={size}
            onChange={updateSize}
            required
          />
        </div>

        {/* Color */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">Color</label>
          <ColorSelect 
            value={color}
            onChange={(val) => updateColor(val || "")}
            required
          />
          <input type="hidden" name="color" value={color} />
        </div>
      </div>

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
          ) : 'Finalizar y crear'}
        </button>
      </div>
    </form>
  );
}

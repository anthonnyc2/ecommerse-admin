'use client';

import { useActionState } from 'react';
import { updateVariantAction } from './actions';
import { ProductVariant } from '@/core/domain/entities/Product';
import ColorSelect from '@/components/ColorSelect';
import SizeSelect from '@/components/SizeSelect';

interface VariantEditRowProps {
  variant: ProductVariant;
  productId: string;
}

export default function VariantEditRow({ variant, productId }: VariantEditRowProps) {
  const [state, formAction, pending] = useActionState(
    updateVariantAction,
    null as { success?: boolean; error?: string } | null,
  );

  // For existing variants, we disable SKU and Size changes to maintain traceability.
  // We also remove the reactive SKU update logic for existing items.

  const inputClass =
    "block w-full rounded-xl border border-card-border bg-card py-2 px-3 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all disabled:bg-neutral-100 dark:disabled:bg-neutral-900/50 disabled:text-muted disabled:border-card-border/50 disabled:cursor-not-allowed";

  return (
    <form action={formAction} className="rounded-2xl border border-card-border p-5 space-y-4 bg-card/50 dark:bg-neutral-900/20 hover:border-muted/50 transition-colors group">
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
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">SKU (Fijo)</label>
          <input
            type="text"
            value={variant.sku}
            disabled
            className={inputClass}
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">Venta (Bs.)</label>
          <input
            type="number"
            name="price"
            defaultValue={variant.price}
            min="0.01"
            step="0.01"
            required
            className={`${inputClass} font-black`}
          />
        </div>

        {/* Compare At Price */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1 text-nowrap">
            Original <span className="text-[9px] font-medium">(Opc)</span>
          </label>
          <input
            type="number"
            name="compareAtPrice"
            defaultValue={variant.compareAtPrice ?? ''}
            min="0.01"
            step="0.01"
            placeholder="—"
            className={inputClass}
          />
        </div>

        {/* Size */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Talla
          </label>
          <SizeSelect
            value={variant.size || ""}
            disabled={true}
          />
        </div>

        {/* Color */}
        <div>
          <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
            Color
          </label>
          <ColorSelect
            defaultValue={variant.color}
            disabled={true}
          />
          <input type="hidden" name="color" value={variant.color || ""} />
        </div>
      </div>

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
          ) : 'Guardar variante'}
        </button>
      </div>
    </form>
  );
}

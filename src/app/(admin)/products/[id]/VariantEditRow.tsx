'use client';

import { useActionState } from 'react';
import { updateVariantAction } from './actions';
import { ProductVariant } from '@/core/domain/entities/Product';
import ColorSelect from '@/components/ColorSelect';

interface VariantEditRowProps {
  variant: ProductVariant;
  productId: string;
}

export default function VariantEditRow({ variant, productId }: VariantEditRowProps) {
  const [state, formAction, pending] = useActionState(
    updateVariantAction,
    null as { success?: boolean; error?: string } | null,
  );

  const inputClass =
    'block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6';

  return (
    <form action={formAction} className="rounded-lg border border-neutral-200 p-4 space-y-4">
      {/* Hidden fields */}
      <input type="hidden" name="variantId" value={variant.id} />
      <input type="hidden" name="productId" value={productId} />

      {/* Status messages */}
      {state?.error && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-3 py-1">{state.error}</p>
      )}
      {state?.success && (
        <p className="text-xs text-green-700 bg-green-50 rounded px-3 py-1">✓ Guardado correctamente</p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* SKU */}
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label className="block text-xs font-medium text-neutral-600 mb-1">SKU</label>
          <input
            type="text"
            name="sku"
            defaultValue={variant.sku}
            required
            className={inputClass}
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">Precio (Bs.)</label>
          <input
            type="number"
            name="price"
            defaultValue={variant.price}
            min="0.01"
            step="0.01"
            required
            className={`${inputClass} text-right`}
          />
        </div>

        {/* Compare At Price */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">
            Precio Original
            <span className="font-normal text-neutral-400 ml-1">(opcional)</span>
          </label>
          <input
            type="number"
            name="compareAtPrice"
            defaultValue={variant.compareAtPrice ?? ''}
            min="0.01"
            step="0.01"
            placeholder="—"
            className={`${inputClass} text-right`}
          />
        </div>

        {/* Size */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">Talla</label>
          <select
            name="size"
            defaultValue={variant.size ?? ''}
            className={`${inputClass} bg-white`}
          >
            <option value="">— Sin talla —</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="UNICA">ÚNICA</option>
          </select>
        </div>

        {/* Color */}
        <div>
          <label className="block text-xs font-medium text-neutral-600 mb-1">Color</label>
          <ColorSelect name="color" defaultValue={variant.color} />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-black px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50 transition-colors"
        >
          {pending ? 'Guardando…' : 'Guardar variante'}
        </button>
      </div>
    </form>
  );
}

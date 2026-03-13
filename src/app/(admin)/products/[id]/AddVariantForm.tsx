'use client';

import { useActionState, useState, useEffect, useMemo } from 'react';
import { addVariantAction } from './actions';
import ColorSelect from '@/components/ColorSelect';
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
      setIsOpen(false); // eslint-disable-line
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

  // Initial SKU generation
  useEffect(() => {
    if (!sku && product.category) {
      setSku(formatSKU(product.category, productCode, color, size));
    }
  }, [product.category, productCode, sku, color, size]);

  const inputClass =
    'block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6';

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full py-4 border-2 border-dashed border-neutral-300 rounded-lg text-neutral-500 hover:text-black hover:border-black transition-all flex items-center justify-center gap-2 group"
      >
        <span className="text-xl group-hover:scale-125 transition-transform">+</span>
        <span className="text-sm font-medium">Agregar nueva variante</span>
      </button>
    );
  }

  return (
    <form action={formAction} className="rounded-lg border-2 border-black p-4 space-y-4 bg-neutral-50 shadow-md">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-2 mb-2">
        <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">Nueva Variante</h3>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="text-neutral-400 hover:text-red-500"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>
      </div>

      <input type="hidden" name="productId" value={productId} />

      {state?.error && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-3 py-1 border border-red-100 italic">
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* SKU */}
        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <label className="block text-xs font-semibold text-neutral-700 mb-1 uppercase tracking-tight">SKU *</label>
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
          <label className="block text-xs font-semibold text-neutral-700 mb-1 uppercase tracking-tight">Precio (Bs.) *</label>
          <input
            type="number"
            name="price"
            min="0.01"
            step="0.01"
            required
            className={`${inputClass} text-right`}
          />
        </div>

        {/* Compare At Price */}
        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1 uppercase tracking-tight">
            Original <span className="text-neutral-400 font-normal">(Bs.)</span>
          </label>
          <input
            type="number"
            name="compareAtPrice"
            min="0.01"
            step="0.01"
            placeholder="Opcional"
            className={`${inputClass} text-right`}
          />
        </div>

        {/* Size */}
        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1 uppercase tracking-tight">Talla</label>
          <select 
            name="size" 
            className={`${inputClass} bg-white`}
            value={size}
            onChange={(e) => updateSize(e.target.value)}
          >
            <option value="">— Ninguna —</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="UNICA">ÚNICA</option>
          </select>
        </div>

        {/* Color */}
        <div>
          <label className="block text-xs font-semibold text-neutral-700 mb-1 uppercase tracking-tight">Color</label>
          <ColorSelect 
            value={color}
            onChange={(val) => updateColor(val || "")}
          />
          <input type="hidden" name="color" value={color} />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="px-4 py-1.5 text-xs font-semibold text-neutral-500 hover:text-black transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-black px-6 py-1.5 text-xs font-bold text-white shadow-lg hover:bg-neutral-800 disabled:opacity-50 transition-all active:scale-95"
        >
          {pending ? 'Creando…' : 'Finalizar y crear'}
        </button>
      </div>
    </form>
  );
}

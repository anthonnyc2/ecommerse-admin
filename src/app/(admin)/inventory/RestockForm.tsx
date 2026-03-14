'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { restockAction } from './actions';
import ProductSearch, { Variant as ProductVariantSearch } from "@/components/ProductSearch";

interface RestockFormProps {
  variants: ProductVariantSearch[];
  onClose: () => void;
}

export function RestockForm({ variants, onClose }: RestockFormProps) {
  const [state, formAction, pending] = useActionState(restockAction, null as { error?: string; success?: boolean } | null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariantSearch | null>(null);

  useEffect(() => {
    if (state?.success) {
      onClose();
    }
  }, [state, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <dialog 
        ref={dialogRef}
        open
        className="relative bg-white rounded-lg shadow-xl w-full max-w-md p-6 m-0"
      >
        <div className="absolute top-4 right-4">
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-500">
            <span className="sr-only">Cerrar</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-neutral-900">Ingresar Mercancía (RESTOCK)</h2>
          <p className="mt-1 text-sm text-neutral-500">Selecciona la variante y la cantidad a añadir al inventario actual.</p>
        </div>

        <form action={formAction} className="space-y-4">
          {state?.error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {state.error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Buscar Variante (SKU / Nombre)</label>
            <input type="hidden" name="variantId" value={selectedVariant?.variantId || ""} required />
            <ProductSearch 
              variants={variants} 
              onSelect={setSelectedVariant} 
            />
            {selectedVariant && (
              <div className="mt-2 p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-sm">
                <p className="font-semibold text-neutral-900">Variante seleccionada:</p>
                <p className="text-neutral-600">{selectedVariant.sku} - {selectedVariant.name}</p>
                <p className="text-xs text-neutral-500 mt-1">Stock actual: {selectedVariant.stock} unidades</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="quantity" className="block text-sm font-medium text-neutral-700">Cantidad Entrante</label>
            <input
              type="number"
              id="quantity"
              name="quantity"
              min="1"
              required
              className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
            />
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 hover:bg-neutral-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-black px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50"
            >
              {pending ? 'Procesando...' : 'Confirmar Ingreso'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

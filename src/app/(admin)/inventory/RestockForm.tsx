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
        className="relative bg-card rounded-lg shadow-xl w-full max-w-md p-6 m-0 border border-card-border"
      >
        <div className="absolute top-4 right-4">
          <button onClick={onClose} className="text-muted hover:text-foreground">
            <span className="sr-only">Cerrar</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-black text-foreground uppercase tracking-tight">Ingresar Mercancía (RESTOCK)</h2>
          <p className="mt-1 text-sm text-muted">Selecciona la variante y la cantidad a añadir al inventario actual.</p>
        </div>

        <form action={formAction} className="space-y-4">
          {state?.error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-sm text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50">
              {state.error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-2 ml-1">Buscar Variante (SKU / Nombre)</label>
            <input type="hidden" name="variantId" value={selectedVariant?.variantId || ""} required />
            <ProductSearch 
              variants={variants} 
              onSelect={setSelectedVariant} 
            />
            {selectedVariant && (
              <div className="mt-2 p-3 bg-neutral-50 dark:bg-neutral-900 rounded-lg border border-card-border text-sm">
                <p className="font-bold text-foreground">Variante seleccionada:</p>
                <p className="text-muted">{selectedVariant.sku} - {selectedVariant.name}</p>
                <p className="text-[10px] text-muted/60 mt-1 uppercase font-black tracking-widest">Stock actual: {selectedVariant.stock} unidades</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="quantity" className="block text-[10px] font-bold uppercase tracking-wider text-muted mb-1 ml-1">Cantidad Entrante</label>
            <input
              type="number"
              id="quantity"
              name="quantity"
              min="1"
              required
              className="mt-1 block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-black transition-all"
            />
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-neutral-100 dark:bg-neutral-900 px-4 py-2.5 text-sm font-bold text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all border border-card-border uppercase tracking-widest"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
            >
              {pending ? 'Procesando...' : 'Confirmar Ingreso'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

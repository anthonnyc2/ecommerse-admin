'use client';

import { useState } from 'react';
import { cancelSaleAction } from './actions';
import { useRouter } from 'next/navigation';

interface CancelSaleButtonProps {
  saleId: string;
}

/**
 * Client Component to handle the cancellation of a sale.
 * Shows a confirmation dialog before proceeding to avoid accidental cancellations.
 */
export default function CancelSaleButton({ saleId }: CancelSaleButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleCancel = async () => {
    const confirmed = window.confirm(
      '¿Estás seguro de que deseas cancelar esta venta? Esta acción devolverá todos los artículos al inventario y no se puede deshacer.'
    );

    if (!confirmed) return;

    setLoading(true);
    setError(null);

    const result = await cancelSaleAction(saleId);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      // Refresh the page to reflect the CANCELLED status
      router.refresh();
    }
  };

  return (
    <div>
      <button
        onClick={handleCancel}
        disabled={loading}
        className="rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 shadow-sm ring-1 ring-inset ring-red-300 hover:bg-red-100 disabled:opacity-50 flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
        {loading ? 'Cancelando...' : 'Cancelar Venta'}
      </button>

      {error && (
        <p className="mt-2 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { cancelSaleAction } from "./actions";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";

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
      "¿Estás seguro de que deseas cancelar esta venta? Esta acción devolverá todos los artículos al inventario y no se puede deshacer.",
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
      <Button
        variant="danger"
        onClick={handleCancel}
        isLoading={loading}
        leftIcon={
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        }
      >
        Cancelar Venta
      </Button>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

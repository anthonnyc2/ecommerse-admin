"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PurchaseOrderWithItems, CatalogCandidate } from "@/core/domain/entities/Collection";
import { Button } from "@/components/ui/Button";
import { STYLES } from "../utils";
import { cancelPurchaseOrderAction } from "../actions";

interface CancelOrderDialogProps {
  order: PurchaseOrderWithItems | null;
  candidates: CatalogCandidate[];
  onClose: () => void;
  collectionId: string;
}

export default function CancelOrderDialog({
  order,
  candidates,
  onClose,
  collectionId,
}: CancelOrderDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deleteCatalog, setDeleteCatalog] = useState(false);

  if (!order) return null;

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await cancelPurchaseOrderAction(order.id, collectionId, deleteCatalog);
      if (result?.error) {
        alert(result.error);
        return;
      }
      onClose();
      router.refresh();
    });
  };

  return (
    <div className={STYLES.MODAL_OVERLAY}>
      <div className={`${STYLES.MODAL_CONTAINER} max-w-md`}>
        <h2 className={`text-lg text-foreground mb-3 ${STYLES.UI_FONT_HEAD}`}>Cancelar pedido</h2>
        <p className="text-sm text-muted mb-4">
          Esta acción no actualiza el inventario. El pedido quedará marcado como cancelado y se
          eliminará cualquier transacción financiera asociada.
        </p>

        {candidates.length > 0 && (
          <label
            className={`flex items-start gap-3 p-3 mb-4 cursor-pointer ${STYLES.ROUNDED_CARD_BORDER} ${STYLES.BG_NEUTRAL_INPUT}`}
          >
            <input
              type="checkbox"
              checked={deleteCatalog}
              onChange={(e) => setDeleteCatalog(e.target.checked)}
              className="mt-1"
            />
            <span className="text-xs text-foreground">
              <span className="font-bold block mb-1">
                También eliminar los productos/variantes creados para este pedido
              </span>
              <span className="text-muted">
                Se eliminarán {candidates.length} variante(s):{" "}
                {candidates.map((c) => `${c.productName} (${c.variantSku})`).join(", ")}
              </span>
            </span>
          </label>
        )}

        <div className="flex justify-end gap-2 mt-2">
          <Button onClick={onClose} variant="secondary" disabled={isPending}>
            Volver
          </Button>
          <Button
            onClick={handleConfirm}
            variant="danger"
            disabled={isPending}
            isLoading={isPending}
          >
            Confirmar cancelación
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUturnLeftIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { PurchaseOrderWithItems, ConsumedLotInfo } from "@/core/domain/entities/Collection";
import { Button } from "@/components/ui/Button";
import { STYLES } from "../utils";
import { reversePurchaseOrderAction } from "../actions";

interface ReverseOrderModalProps {
  order: PurchaseOrderWithItems | null;
  consumedLots: ConsumedLotInfo[];
  onClose: () => void;
  collectionId: string;
}

export default function ReverseOrderModal({
  order,
  consumedLots,
  onClose,
  collectionId,
}: ReverseOrderModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [reason, setReason] = useState("");

  if (!order) return null;

  const isBlocked = consumedLots.length > 0;

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await reversePurchaseOrderAction(order.id, collectionId, reason || undefined);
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
      <div className={`${STYLES.MODAL_CONTAINER} max-w-lg`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 dark:bg-red-950/30 rounded-xl flex items-center justify-center">
              <ArrowUturnLeftIcon className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
              Revertir Recepción
            </h3>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="text-muted hover:text-foreground"
          >
            <XMarkIcon className="h-6 w-6" />
          </Button>
        </div>

        <div className="space-y-5">
          <p className="text-sm text-muted">
            Repone el stock, elimina los lotes de inventario de este pedido y revierte cualquier
            transacción financiera asociada. El pedido de{" "}
            <span className="font-bold text-foreground">{order.supplier}</span> quedará marcado como{" "}
            <span className="font-bold text-foreground">REVERTIDO</span>. Esta acción nunca modifica
            el catálogo de productos.
          </p>

          {isBlocked ? (
            <div className={`p-4 rounded-2xl ${STYLES.ALERT_DANGER}`}>
              <p className="text-xs font-black uppercase mb-2">No se puede revertir</p>
              <ul className="text-xs space-y-1 list-disc list-inside">
                {consumedLots.map((lot) => (
                  <li key={lot.lotId}>
                    {lot.variantSku}: {lot.consumedQuantity} unidad(es) ya consumida(s)
                  </li>
                ))}
              </ul>
              <p className="text-xs mt-2 opacity-90">
                Resuelve esas ventas o ajustes primero (por ejemplo, cancela la venta relacionada) y
                vuelve a intentar.
              </p>
            </div>
          ) : (
            <div>
              <label className={STYLES.LABEL_CAPS}>Motivo (opcional)</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className={STYLES.INPUT_FIELD}
                placeholder="Ej: recepción registrada por error"
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="light" onClick={onClose} className="flex-1">
              {isBlocked ? "Cerrar" : "Cancelar"}
            </Button>
            {!isBlocked && (
              <Button
                variant="danger"
                onClick={handleConfirm}
                isLoading={isPending}
                className="flex-1"
              >
                Confirmar Reversión
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

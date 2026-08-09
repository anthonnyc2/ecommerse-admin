"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, CheckIcon } from "@heroicons/react/20/solid";
import { PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { formatNumber } from "@/lib/utils/currency";
import { receivePurchaseOrderAction } from "../actions";
import { STYLES, formatVariantLabel, ReceiveItem } from "../utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { PaymentInput } from "@/core/use-cases/RegisterPurchaseOrder";

interface PaymentRow {
  accountId: string;
  amount: string;
  exchangeRate: string;
}

interface ReceiveOrderModalProps {
  receivingOrder: PurchaseOrderWithItems | null;
  onClose: () => void;
  collectionId: string;
  allAccounts: AccountWithBalance[];
}

export default function ReceiveOrderModal({
  receivingOrder,
  onClose,
  collectionId,
  allAccounts,
}: ReceiveOrderModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [receiveItems, setReceiveItems] = useState<ReceiveItem[]>(() =>
    receivingOrder
      ? receivingOrder.items.map((item) => ({
          itemId: item.id,
          variantLabel: formatVariantLabel(
            item.productName ?? "",
            item.variantColor,
            item.variantSize,
          ),
          quantityOrdered: item.quantityOrdered,
          quantityReceived: item.quantityOrdered,
        }))
      : [],
  );

  const [receiveShipping, setReceiveShipping] = useState(
    () => receivingOrder?.shippingEur?.toString() ?? "",
  );

  const [registerPayments, setRegisterPayments] = useState(false);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);

  const addPaymentRow = () =>
    setPaymentRows((prev) => [...prev, { accountId: "none", amount: "", exchangeRate: "" }]);

  const removePaymentRow = (i: number) =>
    setPaymentRows((prev) => prev.filter((_, idx) => idx !== i));

  const updatePaymentRow = (i: number, field: keyof PaymentRow, value: string) =>
    setPaymentRows((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)),
    );

  const updateReceiveQty = (itemId: string, qty: number) => {
    setReceiveItems((prev) =>
      prev.map((ri) => (ri.itemId === itemId ? { ...ri, quantityReceived: qty } : ri)),
    );
  };

  const handleSubmitReceive = () => {
    if (!receivingOrder) return;
    const formData = new FormData();
    formData.set("shippingEur", receiveShipping || "0");
    formData.set(
      "receivedItems",
      JSON.stringify(
        receiveItems.map((ri) => ({ itemId: ri.itemId, quantityReceived: ri.quantityReceived })),
      ),
    );

    if (registerPayments && paymentRows.length > 0) {
      const payments: PaymentInput[] = paymentRows
        .filter((row) => row.accountId !== "none" && parseFloat(row.amount) > 0)
        .map((row) => {
          const account = allAccounts.find((a) => a.id === row.accountId)!;
          return {
            accountId: row.accountId,
            amount: parseFloat(row.amount),
            currency: account.currency,
            exchangeRate:
              account.currency !== "EUR" && row.exchangeRate
                ? parseFloat(row.exchangeRate)
                : undefined,
          };
        });
      if (payments.length > 0) {
        formData.set("payments", JSON.stringify(payments));
      }
    }

    startTransition(async () => {
      const result = await receivePurchaseOrderAction(receivingOrder.id, collectionId, formData);
      if (result?.success) {
        onClose();
        router.refresh();
      } else {
        alert(result?.error || "Error al recibir el pedido.");
      }
    });
  };

  const shippingTotalEur = parseFloat(receiveShipping) || 0;

  const paymentsSummary = useMemo(() => {
    if (!registerPayments || paymentRows.length === 0) return null;

    let totalEur = 0;
    for (const row of paymentRows) {
      const amount = parseFloat(row.amount) || 0;
      const account = allAccounts.find((a) => a.id === row.accountId);
      if (!account) continue;
      const rate = account.currency === "EUR" ? 1 : parseFloat(row.exchangeRate) || 0;
      totalEur += account.currency === "EUR" ? amount : amount * rate;
    }

    const diff = Math.abs(totalEur - shippingTotalEur);
    return { totalEur, isValid: diff < 0.01, shippingTotalEur };
  }, [registerPayments, paymentRows, allAccounts, shippingTotalEur]);

  if (!receivingOrder) return null;

  return (
    <div className={STYLES.MODAL_OVERLAY}>
      <div className={`${STYLES.MODAL_CONTAINER} max-w-lg`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
              <CheckIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
              Recibir Pedido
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
            Indica las cantidades recibidas para cada producto del pedido de{" "}
            <span className="font-bold text-foreground">{receivingOrder.supplier}</span>.
          </p>

          <div className="border border-card-border rounded-xl overflow-hidden overflow-y-auto max-h-[40vh] custom-scrollbar">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-[10px] font-black uppercase tracking-widest text-muted">
                <tr>
                  <th className="py-3 px-4 text-left">Variante</th>
                  <th className="py-3 px-4 text-center w-24">Recibido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border/50 text-xs">
                {receiveItems.map((ri) => (
                  <tr
                    key={ri.itemId}
                    className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold">{ri.variantLabel}</div>
                      <div className="opacity-50 mt-0.5">Pedido: {ri.quantityOrdered} uds.</div>
                    </td>
                    <td className="py-3 px-4">
                      <Input
                        type="number"
                        min="0"
                        max={ri.quantityOrdered}
                        value={ri.quantityReceived}
                        onChange={(e) => updateReceiveQty(ri.itemId, parseInt(e.target.value) || 0)}
                        className="py-1 px-2 text-center font-bold"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-4 border-t border-card-border space-y-4">
            <Input
              label="Costo Envío Final (EUR)"
              type="number"
              step="0.01"
              min="0"
              value={receiveShipping}
              onChange={(e) => setReceiveShipping(e.target.value)}
              placeholder="0.00"
            />

            <div className="flex justify-between items-center bg-neutral-50 dark:bg-neutral-900/50 p-3 rounded-xl border border-card-border">
              <span className="text-[11px] font-black uppercase tracking-widest">
                Registrar Pago de Envío
              </span>
              <button
                onClick={() => {
                  setRegisterPayments(!registerPayments);
                  if (registerPayments) setPaymentRows([]);
                }}
                className={`w-12 h-6 rounded-full p-1 transition-colors ${registerPayments ? STYLES.BG_FOREGROUND : STYLES.TOGGLE_BG_OFF}`}
              >
                <div
                  className={`w-4 h-4 rounded-full transition-all shadow-sm ${registerPayments ? STYLES.TOGGLE_CIRCLE_ON : STYLES.TOGGLE_CIRCLE_OFF}`}
                />
              </button>
            </div>

            {registerPayments && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                {paymentRows.map((row, i) => {
                  const account = allAccounts.find((a) => a.id === row.accountId);
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <select
                        value={row.accountId}
                        onChange={(e) => updatePaymentRow(i, "accountId", e.target.value)}
                        className={STYLES.INPUT_FIELD + " flex-1 min-w-0 font-bold opacity-80"}
                      >
                        <option value="none">Seleccionar cuenta...</option>
                        {allAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} ({a.currency}) — {formatNumber(a.balance)}
                          </option>
                        ))}
                      </select>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.amount}
                        onChange={(e) => updatePaymentRow(i, "amount", e.target.value)}
                        placeholder="Monto"
                        className="w-28 font-bold"
                        containerClassName="w-28 shrink-0"
                      />
                      {account && account.currency !== "EUR" && (
                        <Input
                          type="number"
                          step="0.0001"
                          min="0"
                          value={row.exchangeRate}
                          onChange={(e) => updatePaymentRow(i, "exchangeRate", e.target.value)}
                          placeholder="Tasa →EUR"
                          className="w-24 font-bold"
                          containerClassName="w-24 shrink-0"
                        />
                      )}
                      <Button
                        onClick={() => removePaymentRow(i)}
                        variant="ghost-danger"
                        size="icon"
                        className="p-1 mt-1"
                      >
                        <XMarkIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={addPaymentRow}
                  className="text-xs font-bold text-muted hover:text-foreground underline underline-offset-2 transition-colors"
                >
                  + Agregar método de pago
                </button>

                {paymentsSummary && (
                  <div
                    className={`p-4 rounded-2xl shadow-lg transition-colors ${paymentsSummary.isValid ? STYLES.ALERT_NEUTRAL : STYLES.ALERT_DANGER}`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[9px] font-black uppercase opacity-60">Total Pagado</p>
                        <p className="text-lg font-black">
                          €{formatNumber(paymentsSummary.totalEur)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-black uppercase opacity-60">Costo Envío</p>
                        <p className="text-lg font-black">
                          €{formatNumber(paymentsSummary.shippingTotalEur)}
                        </p>
                      </div>
                    </div>
                    {!paymentsSummary.isValid && (
                      <p className="mt-2 text-[9px] font-black uppercase bg-white text-red-600 px-2 py-1 rounded inline-block">
                        Los montos no coinciden
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="light" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              variant="primary"
              onClick={handleSubmitReceive}
              isLoading={isPending}
              disabled={registerPayments && paymentRows.length > 0 && !paymentsSummary?.isValid}
              className="flex-1"
            >
              Confirmar Recepción
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

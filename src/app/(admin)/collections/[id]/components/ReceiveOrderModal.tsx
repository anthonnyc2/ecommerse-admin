"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, CheckIcon } from "@heroicons/react/20/solid";
import { PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { formatNumber } from "@/lib/utils/currency";
import { receivePurchaseOrderAction } from "../actions";
import { STYLES, formatVariantLabel, ReceiveItem } from "../utils";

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

  const [receiveRegisterFinance, setReceiveRegisterFinance] = useState(false);
  const [receiveAccountId, setReceiveAccountId] = useState<string>("none");
  const [receiveCustomRate, setReceiveCustomRate] = useState<string>("");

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

    if (receiveRegisterFinance && receiveAccountId !== "none") {
      formData.set("registrarEnvio", "true");
      formData.set("accountId", receiveAccountId);
      const acc = allAccounts.find((a) => a.id === receiveAccountId);
      if (acc) formData.set("accountCurrency", acc.currency);
      if (receiveCustomRate) formData.set("customRate", receiveCustomRate);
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

  const receiveFinancialPreview = useMemo(() => {
    if (!receiveRegisterFinance || receiveAccountId === "none") return null;
    const account = allAccounts.find((a) => a.id === receiveAccountId);
    if (!account) return null;

    const shippingEur = parseFloat(receiveShipping) || 0;
    const rateToUse = receiveCustomRate
      ? parseFloat(receiveCustomRate)
      : receivingOrder?.exchangeRate || 1;
    const amountInAccCurrency = account.currency === "EUR" ? shippingEur : shippingEur * rateToUse;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return {
      totalEur: shippingEur,
      totalAcc: amountInAccCurrency,
      currency: account.currency,
      balance: account.balance || 0,
      isInsufficient,
    };
  }, [
    receiveRegisterFinance,
    receiveAccountId,
    receiveShipping,
    receiveCustomRate,
    receivingOrder,
    allAccounts,
  ]);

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
          <button onClick={onClose} className="text-muted hover:text-foreground transition-colors">
            <XMarkIcon className="h-6 w-6" />
          </button>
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
                      <input
                        type="number"
                        min="0"
                        max={ri.quantityOrdered}
                        value={ri.quantityReceived}
                        onChange={(e) => updateReceiveQty(ri.itemId, parseInt(e.target.value) || 0)}
                        className={STYLES.INPUT_FIELD_SMALL}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-4 border-t border-card-border space-y-4">
            <div>
              <label className={STYLES.LABEL_CAPS}>Costo Envío Final (EUR)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={receiveShipping}
                onChange={(e) => setReceiveShipping(e.target.value)}
                placeholder="0.00"
                className={STYLES.INPUT_FIELD}
              />
            </div>

            <div className="flex justify-between items-center bg-neutral-50 dark:bg-neutral-900/50 p-3 rounded-xl border border-card-border">
              <span className="text-[11px] font-black uppercase tracking-widest">
                Registrar Pago de Envío
              </span>
              <button
                onClick={() => setReceiveRegisterFinance(!receiveRegisterFinance)}
                className={`w-12 h-6 rounded-full p-1 transition-colors ${receiveRegisterFinance ? STYLES.BG_FOREGROUND : STYLES.TOGGLE_BG_OFF}`}
              >
                <div
                  className={`w-4 h-4 rounded-full transition-all shadow-sm ${receiveRegisterFinance ? STYLES.TOGGLE_CIRCLE_ON : STYLES.TOGGLE_CIRCLE_OFF}`}
                />
              </button>
            </div>

            {receiveRegisterFinance && (
              <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
                <select
                  value={receiveAccountId}
                  onChange={(e) => setReceiveAccountId(e.target.value)}
                  className={STYLES.INPUT_FIELD + " font-bold opacity-80"}
                >
                  <option value="none">Seleccionar cuenta...</option>
                  {allAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}
                    </option>
                  ))}
                </select>

                {receiveAccountId !== "none" &&
                  allAccounts.find((a) => a.id === receiveAccountId)?.currency !== "EUR" && (
                    <input
                      type="number"
                      step="0.001"
                      value={receiveCustomRate}
                      onChange={(e) => setReceiveCustomRate(e.target.value)}
                      placeholder={`Tasa de recepción (Opcional, defecto: ${receivingOrder?.exchangeRate || 1})`}
                      className={STYLES.INPUT_FIELD + " font-bold"}
                    />
                  )}

                {receiveFinancialPreview && (
                  <div
                    className={`p-4 rounded-2xl shadow-lg transition-colors ${receiveFinancialPreview.isInsufficient ? STYLES.ALERT_DANGER : STYLES.ALERT_NEUTRAL}`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-[9px] font-black uppercase opacity-60">Pago Envío</p>
                        <p className="text-lg font-black">
                          {receiveFinancialPreview.currency === "BOB"
                            ? "Bs."
                            : receiveFinancialPreview.currency}{" "}
                          {formatNumber(receiveFinancialPreview.totalAcc)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9px] font-black uppercase opacity-60">Saldo Disp.</p>
                        <p className="text-xs font-bold">
                          {formatNumber(receiveFinancialPreview.balance)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
            >
              Cancelar
            </button>
            <button
              onClick={handleSubmitReceive}
              disabled={
                isPending ||
                (receiveRegisterFinance &&
                  (receiveAccountId === "none" || receiveFinancialPreview?.isInsufficient))
              }
              className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 font-bold"
            >
              {isPending ? "Confirmando..." : "Confirmar Recepción"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

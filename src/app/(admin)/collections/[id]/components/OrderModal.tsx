"use client";

import { useState, useMemo, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, ArchiveBoxIcon, PencilSquareIcon } from "@heroicons/react/20/solid";
import ProductSearch, { Variant } from "@/components/ProductSearch";
import { PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";
import { formatNumber } from "@/lib/utils/currency";
import { createPurchaseOrderAction, updatePurchaseOrderAction } from "../actions";
import { STYLES, formatVariantLabel, OrderLine } from "../utils";
import { MESSAGES } from "@/lib/messages";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { getCurrentZonedDate } from "@/lib/utils/date";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";
import type { PaymentInput } from "@/core/use-cases/RegisterPurchaseOrder";

interface PaymentRow {
  accountId: string;
  amount: string;
  amountEur: string;
}

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionId: string;
  allVariants: Variant[];
  allAccounts: AccountWithBalance[];
  editingOrder: PurchaseOrderWithItems | null;
  existingTransactions: FinancialTransaction[];
}

export default function OrderModal({
  isOpen,
  onClose,
  collectionId,
  allVariants,
  allAccounts,
  editingOrder,
  existingTransactions,
}: OrderModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [orderLines, setOrderLines] = useState<OrderLine[]>(() =>
    editingOrder
      ? editingOrder.items.map((item) => ({
          variantId: item.variantId,
          label: formatVariantLabel(item.productName ?? "", item.variantColor, item.variantSize),
          sku: item.variantSku ?? "",
          costEur: item.costEur,
          quantityOrdered: item.quantityOrdered,
        }))
      : [],
  );

  const [orderForm, setOrderForm] = useState({
    supplier: editingOrder?.supplier ?? "",
    orderDate: editingOrder?.orderDate ?? getCurrentZonedDate(),
    exchangeRate: editingOrder?.exchangeRate.toString() ?? "",
    shippingEur: editingOrder?.shippingEur?.toString() ?? "",
    notes: editingOrder?.notes ?? "",
  });

  const [registerPayments, setRegisterPayments] = useState(false);
  const [paymentRows, setPaymentRows] = useState<PaymentRow[]>([]);

  const { suggestedRate, isLoading: isLoadingRate } = useExchangeRatePrefill(
    editingOrder ? null : "EUR",
  );
  const suggestedRateFormatted =
    suggestedRate !== null ? suggestedRate.toFixed(RATE_DECIMALS) : null;

  useEffect(() => {
    if (!editingOrder && suggestedRateFormatted !== null && !orderForm.exchangeRate) {
      // Prefilling from a suggestion fetched from an external API, not derived from render state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOrderForm((f) => ({ ...f, exchangeRate: suggestedRateFormatted }));
    }
    // Only meant to prefill once when a suggestion arrives for a brand-new order.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestedRateFormatted, editingOrder]);

  const handleAddToOrder = (variant: Variant) => {
    setOrderLines((prev) => {
      if (prev.find((l) => l.variantId === variant.variantId)) return prev;
      return [
        ...prev,
        {
          variantId: variant.variantId,
          label: formatVariantLabel(variant.name, variant.color, variant.size),
          sku: variant.sku,
          costEur: variant.price / (parseFloat(orderForm.exchangeRate) || 1),
          quantityOrdered: 1,
        },
      ];
    });
  };

  const updateLine = (variantId: string, field: "costEur" | "quantityOrdered", value: number) => {
    setOrderLines((prev) =>
      prev.map((l) => (l.variantId === variantId ? { ...l, [field]: value } : l)),
    );
  };

  const removeLine = (variantId: string) => {
    setOrderLines((prev) => prev.filter((l) => l.variantId !== variantId));
  };

  const addPaymentRow = () =>
    setPaymentRows((prev) => [...prev, { accountId: "none", amount: "", amountEur: "" }]);

  const removePaymentRow = (i: number) =>
    setPaymentRows((prev) => prev.filter((_, idx) => idx !== i));

  const updatePaymentRow = (i: number, field: keyof PaymentRow, value: string) =>
    setPaymentRows((prev) =>
      prev.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)),
    );

  const handleSubmitOrder = () => {
    if (orderLines.length === 0) {
      alert(MESSAGES.ERRORS.PO_REQUIRED_ITEMS);
      return;
    }

    const exRate = parseFloat(orderForm.exchangeRate);
    if (isNaN(exRate) || exRate <= 0) {
      alert(MESSAGES.VALIDATIONS.RATE_INVALID);
      return;
    }

    const invalidLines = orderLines.filter((l) => l.costEur <= 0);
    if (invalidLines.length > 0) {
      alert(MESSAGES.VALIDATIONS.COST_REQUIRED);
      return;
    }

    const formData = new FormData();
    formData.set("supplier", orderForm.supplier);
    formData.set("orderDate", orderForm.orderDate);
    formData.set("exchangeRate", orderForm.exchangeRate);
    formData.set("shippingEur", orderForm.shippingEur);
    formData.set("notes", orderForm.notes);

    if (registerPayments && paymentRows.length > 0) {
      const hasInvalidPayment = paymentRows.some((row) => {
        if (row.accountId === "none") return false;
        const amount = parseFloat(row.amount);
        const account = allAccounts.find((a) => a.id === row.accountId);
        return !account || isNaN(amount) || amount <= 0 || amount > account.balance;
      });
      if (hasInvalidPayment) {
        alert("Corrige los montos de pago antes de continuar.");
        return;
      }

      const payments: PaymentInput[] = paymentRows
        .filter((row) => row.accountId !== "none" && parseFloat(row.amount) > 0)
        .map((row) => {
          const account = allAccounts.find((a) => a.id === row.accountId)!;
          const amount = parseFloat(row.amount);
          const amountEur = parseFloat(row.amountEur);
          const exchangeRate =
            account.currency !== "EUR" && amount > 0 && amountEur > 0
              ? parseFloat((amount / amountEur).toFixed(6))
              : undefined;
          return {
            accountId: row.accountId,
            amount,
            currency: account.currency,
            exchangeRate,
          };
        });
      if (payments.length > 0) {
        formData.set("payments", JSON.stringify(payments));
      }
    }
    formData.set(
      "items",
      JSON.stringify(
        orderLines.map((l) => ({
          variantId: l.variantId,
          quantityOrdered: l.quantityOrdered,
          costEur: l.costEur,
        })),
      ),
    );

    startTransition(async () => {
      const result = editingOrder
        ? await updatePurchaseOrderAction(editingOrder.id, collectionId, formData)
        : await createPurchaseOrderAction(collectionId, formData);

      if (result?.success) {
        onClose();
        router.refresh();
      } else {
        alert(result?.error || "Error al procesar el pedido.");
      }
    });
  };

  const orderTotalEur = useMemo(
    () => orderLines.reduce((sum, l) => sum + l.quantityOrdered * (Number(l.costEur) || 0), 0),
    [orderLines],
  );

  const paymentsSummary = useMemo(() => {
    if (!registerPayments || paymentRows.length === 0) return null;

    let totalEur = 0;
    for (const row of paymentRows) {
      const amount = parseFloat(row.amount) || 0;
      const account = allAccounts.find((a) => a.id === row.accountId);
      if (!account) continue;
      if (account.currency === "EUR") {
        totalEur += amount;
      } else {
        totalEur += parseFloat(row.amountEur) || 0;
      }
    }

    const diff = Math.abs(totalEur - orderTotalEur);
    return { totalEur, isValid: diff < 0.01, orderTotalEur };
  }, [registerPayments, paymentRows, allAccounts, orderTotalEur]);

  if (!isOpen) return null;

  return (
    <div className={STYLES.MODAL_OVERLAY}>
      <div className={`${STYLES.MODAL_CONTAINER} max-w-2xl`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center">
              {editingOrder ? (
                <PencilSquareIcon className="w-5 h-5 text-foreground" />
              ) : (
                <ArchiveBoxIcon className="w-5 h-5 text-foreground" />
              )}
            </div>
            <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
              {editingOrder ? "Editar Pedido" : "Nuevo Pedido de Compra"}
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
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Proveedor"
              type="text"
              value={orderForm.supplier}
              onChange={(e) => setOrderForm((f) => ({ ...f, supplier: e.target.value }))}
              placeholder="Ej: AliExpress..."
            />
            <Input
              label="Fecha *"
              type="date"
              required
              value={orderForm.orderDate}
              onChange={(e) => setOrderForm((f) => ({ ...f, orderDate: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input
                label="Tasa EUR→Bs. *"
                type="number"
                required
                step="0.01"
                min="0"
                value={orderForm.exchangeRate}
                onChange={(e) => setOrderForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                placeholder="42.50"
              />
              {isLoadingRate && (
                <p className="mt-1.5 ml-1 text-[10px] text-muted">
                  Obteniendo tasa de cambio sugerida...
                </p>
              )}
              {!isLoadingRate &&
                suggestedRateFormatted !== null &&
                orderForm.exchangeRate !== suggestedRateFormatted && (
                  <p className="mt-1.5 ml-1 text-[10px] text-muted">
                    Sugerida: {suggestedRateFormatted}{" "}
                    <button
                      type="button"
                      onClick={() =>
                        setOrderForm((f) => ({ ...f, exchangeRate: suggestedRateFormatted }))
                      }
                      className="underline font-bold text-foreground"
                    >
                      Usar sugerida
                    </button>
                  </p>
                )}
            </div>
            <Input
              label="Envío estimado (EUR)"
              type="number"
              step="0.01"
              min="0"
              value={orderForm.shippingEur}
              onChange={(e) => setOrderForm((f) => ({ ...f, shippingEur: e.target.value }))}
              placeholder="0.00"
            />
          </div>
          <div>
            <label className={STYLES.LABEL_CAPS}>Buscar y Agregar Productos</label>
            <ProductSearch variants={allVariants} onSelect={handleAddToOrder} />
          </div>
          {orderLines.length > 0 && (
            <div className="border border-card-border rounded-xl overflow-hidden max-h-[35vh] overflow-y-auto custom-scrollbar">
              <table className="w-full text-sm">
                <thead className="bg-neutral-50 dark:bg-neutral-900/50">
                  <tr className="text-[10px] font-black uppercase tracking-widest text-muted">
                    <th className="py-3 px-4 text-left">Producto</th>
                    <th className="py-3 px-4 text-center w-24">Cant.</th>
                    <th className="py-3 px-4 text-center w-32">Costo (€)</th>
                    <th className="py-3 px-4 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {orderLines.map((line) => (
                    <tr
                      key={line.variantId}
                      className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="font-bold text-foreground text-xs">{line.label}</div>
                        <div className="font-mono text-[10px] text-muted opacity-50">
                          {line.sku}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <Input
                          type="number"
                          min="1"
                          value={line.quantityOrdered}
                          onChange={(e) =>
                            updateLine(
                              line.variantId,
                              "quantityOrdered",
                              parseInt(e.target.value) || 1,
                            )
                          }
                          className="py-1 px-2 text-center font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.costEur || ""}
                          onChange={(e) =>
                            updateLine(line.variantId, "costEur", parseFloat(e.target.value) || 0)
                          }
                          placeholder="0.00"
                          className="py-1 px-2 text-center font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <Button
                          onClick={() => removeLine(line.variantId)}
                          variant="ghost-danger"
                          size="icon"
                          className="p-1"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <TextArea
            label="Notas (Opcional)"
            rows={2}
            value={orderForm.notes}
            onChange={(e) => setOrderForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Comentarios..."
          />

          <div className="pt-4 border-t border-card-border flex justify-between items-center">
            <span className="text-[11px] font-black uppercase tracking-widest">
              Registrar Pagos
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
              {existingTransactions.length > 0 && (
                <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/[0.08]">
                  <p className="text-[10px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                    Pagos Detectados
                  </p>
                  <p className="text-xs text-foreground mt-1 leading-relaxed">
                    Este pedido ya tiene {existingTransactions.length} pago(s) registrado(s). Al
                    guardar, los pagos anteriores serán reemplazados.
                  </p>
                </div>
              )}

              {paymentRows.map((row, i) => {
                const account = allAccounts.find((a) => a.id === row.accountId);
                const selectedInOtherRows = new Set(
                  paymentRows.filter((_, idx) => idx !== i).map((r) => r.accountId),
                );
                const availableAccounts = allAccounts.filter((a) => !selectedInOtherRows.has(a.id));
                const parsedAmount = parseFloat(row.amount);
                let amountError: string | undefined;
                if (account) {
                  if (parsedAmount <= 0 || isNaN(parsedAmount)) {
                    amountError = "Requerido";
                  } else if (parsedAmount > account.balance) {
                    amountError = "Saldo insuficiente";
                  }
                }
                return (
                  <div key={i} className="flex gap-2 items-start">
                    <select
                      value={row.accountId}
                      onChange={(e) => updatePaymentRow(i, "accountId", e.target.value)}
                      className={STYLES.INPUT_FIELD + " flex-1 min-w-0 font-bold"}
                    >
                      <option value="none">Seleccionar cuenta...</option>
                      {availableAccounts.map((a) => (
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
                      className="w-24 font-bold"
                      containerClassName="w-24 shrink-0"
                      error={row.amount !== "" ? amountError : undefined}
                    />
                    {account && account.currency !== "EUR" && (
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.amountEur}
                        onChange={(e) => updatePaymentRow(i, "amountEur", e.target.value)}
                        placeholder="≈ EUR"
                        className="w-24 font-bold"
                        containerClassName="w-24 shrink-0"
                      />
                    )}
                    <Button
                      onClick={() => removePaymentRow(i)}
                      variant="ghost-danger"
                      size="icon"
                      className="p-1 shrink-0"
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
                      <p className="text-[9px] font-black uppercase opacity-60">Total Pedido</p>
                      <p className="text-lg font-black">
                        €{formatNumber(paymentsSummary.orderTotalEur)}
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

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="light" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSubmitOrder}
              isLoading={isPending}
              disabled={
                orderLines.length === 0 ||
                (registerPayments && paymentRows.length > 0 && !paymentsSummary?.isValid)
              }
              className="flex-1"
            >
              {(() => {
                if (isPending) return "Procesando...";
                if (editingOrder) return "Guardar Cambios";
                return "Registrar Pedido";
              })()}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

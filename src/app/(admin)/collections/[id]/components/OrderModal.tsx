"use client";

import { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XMarkIcon, ArchiveBoxIcon, PencilSquareIcon } from "@heroicons/react/20/solid";
import ProductSearch, { Variant } from "@/components/ProductSearch";
import { PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";
import { formatNumber } from "@/lib/utils/currency";
import { createPurchaseOrderAction, updatePurchaseOrderAction } from "../actions";
import { STYLES, formatVariantLabel, OrderLine } from "../utils";

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionId: string;
  allVariants: Variant[];
  allAccounts: AccountWithBalance[];
  editingOrder: PurchaseOrderWithItems | null;
  existingTransaction: FinancialTransaction | null;
}

export default function OrderModal({
  isOpen,
  onClose,
  collectionId,
  allVariants,
  allAccounts,
  editingOrder,
  existingTransaction,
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
    orderDate: editingOrder?.orderDate ?? new Date().toISOString().split("T")[0],
    exchangeRate: editingOrder?.exchangeRate.toString() ?? "",
    shippingEur: editingOrder?.shippingEur?.toString() ?? "",
    notes: editingOrder?.notes ?? "",
  });

  const [orderRegisterFinance, setOrderRegisterFinance] = useState(false);
  const [orderAccountId, setOrderAccountId] = useState<string>("none");
  const [orderCustomRate, setOrderCustomRate] = useState<string>("");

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

  const handleSubmitOrder = () => {
    if (orderLines.length === 0) {
      alert("Debes agregar al menos un producto al pedido.");
      return;
    }

    const exRate = parseFloat(orderForm.exchangeRate);
    if (isNaN(exRate) || exRate <= 0) {
      alert("La tasa de cambio es obligatoria y debe ser mayor a 0.");
      return;
    }

    const invalidLines = orderLines.filter((l) => l.costEur <= 0);
    if (invalidLines.length > 0) {
      alert("Todos los productos deben tener un costo en euros mayor a 0.");
      return;
    }

    const formData = new FormData();
    formData.set("supplier", orderForm.supplier);
    formData.set("orderDate", orderForm.orderDate);
    formData.set("exchangeRate", orderForm.exchangeRate);
    formData.set("shippingEur", orderForm.shippingEur);
    formData.set("notes", orderForm.notes);

    if (orderRegisterFinance && orderAccountId !== "none") {
      formData.set("registrarPago", "true");
      formData.set("accountId", orderAccountId);
      const acc = allAccounts.find((a) => a.id === orderAccountId);
      if (acc) formData.set("accountCurrency", acc.currency);
      if (orderCustomRate) formData.set("customRate", orderCustomRate);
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

  const orderFinancialPreview = useMemo(() => {
    if (!orderRegisterFinance || orderAccountId === "none" || !orderLines.length) return null;
    const account = allAccounts.find((a) => a.id === orderAccountId);
    if (!account) return null;

    const itemsTotalEur = orderLines.reduce(
      (sum, l) => sum + l.quantityOrdered * (Number(l.costEur) || 0),
      0,
    );
    const exRate = orderCustomRate
      ? parseFloat(orderCustomRate)
      : parseFloat(orderForm.exchangeRate) || 1;
    const amountInAccCurrency = account.currency === "EUR" ? itemsTotalEur : itemsTotalEur * exRate;
    const isInsufficient = amountInAccCurrency > (account.balance || 0);

    return {
      totalEur: itemsTotalEur,
      totalAcc: amountInAccCurrency,
      currency: account.currency,
      balance: account.balance || 0,
      isInsufficient,
    };
  }, [
    orderRegisterFinance,
    orderAccountId,
    orderCustomRate,
    orderLines,
    orderForm.exchangeRate,
    allAccounts,
  ]);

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
          <button onClick={onClose} className="text-muted hover:text-foreground transition-colors">
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={STYLES.LABEL_CAPS}>Proveedor</label>
              <input
                type="text"
                value={orderForm.supplier}
                onChange={(e) => setOrderForm((f) => ({ ...f, supplier: e.target.value }))}
                placeholder="Ej: AliExpress..."
                className={STYLES.INPUT_FIELD}
              />
            </div>
            <div>
              <label className={STYLES.LABEL_CAPS}>Fecha *</label>
              <input
                type="date"
                required
                value={orderForm.orderDate}
                onChange={(e) => setOrderForm((f) => ({ ...f, orderDate: e.target.value }))}
                className={STYLES.INPUT_FIELD}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={STYLES.LABEL_CAPS}>Tasa EUR→Bs. *</label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={orderForm.exchangeRate}
                onChange={(e) => setOrderForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                placeholder="42.50"
                className={STYLES.INPUT_FIELD}
              />
            </div>
            <div>
              <label className={STYLES.LABEL_CAPS}>Envío estimado (EUR)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={orderForm.shippingEur}
                onChange={(e) => setOrderForm((f) => ({ ...f, shippingEur: e.target.value }))}
                placeholder="0.00"
                className={STYLES.INPUT_FIELD}
              />
            </div>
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
                        <input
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
                          className={STYLES.INPUT_FIELD_SMALL}
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.costEur || ""}
                          onChange={(e) =>
                            updateLine(line.variantId, "costEur", parseFloat(e.target.value) || 0)
                          }
                          placeholder="0.00"
                          className={STYLES.INPUT_FIELD_SMALL}
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          onClick={() => removeLine(line.variantId)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div>
            <label className={STYLES.LABEL_CAPS}>Notas (Opcional)</label>
            <textarea
              rows={2}
              value={orderForm.notes}
              onChange={(e) => setOrderForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Comentarios..."
              className={STYLES.INPUT_FIELD}
            />
          </div>

          <div className="pt-4 border-t border-card-border flex justify-between items-center">
            <span className="text-[11px] font-black uppercase tracking-widest">
              Registrar Pago de Productos
            </span>
            <button
              onClick={() => setOrderRegisterFinance(!orderRegisterFinance)}
              className={`w-12 h-6 rounded-full p-1 transition-colors ${orderRegisterFinance ? STYLES.BG_FOREGROUND : STYLES.TOGGLE_BG_OFF}`}
            >
              <div
                className={`w-4 h-4 rounded-full transition-all shadow-sm ${orderRegisterFinance ? STYLES.TOGGLE_CIRCLE_ON : STYLES.TOGGLE_CIRCLE_OFF}`}
              />
            </button>
          </div>

          {orderRegisterFinance && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
              <select
                value={orderAccountId}
                onChange={(e) => setOrderAccountId(e.target.value)}
                className={STYLES.INPUT_FIELD + " font-bold opacity-80"}
              >
                <option value="none">Seleccionar cuenta...</option>
                {allAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency}) - Saldo: {formatNumber(a.balance)}
                  </option>
                ))}
              </select>

              {orderAccountId !== "none" &&
                allAccounts.find((a) => a.id === orderAccountId)?.currency !== "EUR" && (
                  <input
                    type="number"
                    step="0.01"
                    value={orderCustomRate}
                    onChange={(e) => setOrderCustomRate(e.target.value)}
                    placeholder={`Tasa EUR a ${allAccounts.find((a) => a.id === orderAccountId)?.currency} (Opcional)`}
                    className={STYLES.INPUT_FIELD + " font-bold"}
                  />
                )}

              {existingTransaction && (
                <div className="mt-4 p-5 rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/[0.08] flex items-start gap-4 animate-in fade-in slide-in-from-top-4">
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-amber-500/20 dark:bg-amber-500/30 flex items-center justify-center">
                    <ArchiveBoxIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <p
                      className={`text-[10px] font-black uppercase tracking-widest ${STYLES.TEXT_AMBER_HEAD}`}
                    >
                      Pago Detectado
                    </p>
                    <p className="text-xs text-foreground mt-1 leading-relaxed">
                      Este pedido ya tiene un pago registrado de{" "}
                      <span className="font-bold underline decoration-amber-500/40">
                        {existingTransaction.currency === "BOB"
                          ? "Bs."
                          : existingTransaction.currency}{" "}
                        {formatNumber(existingTransaction.amount)}
                      </span>
                      . Si editas los montos y marcas{" "}
                      <span className={`font-bold ${STYLES.TEXT_AMBER_HEAD} italic`}>
                        &quot;Registrar Pago&quot;
                      </span>
                      , el registro anterior será reemplazado automáticamente.
                    </p>
                  </div>
                </div>
              )}

              {orderFinancialPreview && (
                <div
                  className={`p-4 rounded-2xl shadow-lg transition-colors ${orderFinancialPreview.isInsufficient ? STYLES.ALERT_DANGER : STYLES.ALERT_NEUTRAL}`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-black uppercase opacity-60">Pago Productos</p>
                      <p className="text-lg font-black">
                        {orderFinancialPreview.currency === "BOB"
                          ? "Bs."
                          : orderFinancialPreview.currency}{" "}
                        {formatNumber(orderFinancialPreview.totalAcc)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-black uppercase opacity-60">Saldo Disp.</p>
                      <p className="text-xs font-bold">
                        {formatNumber(orderFinancialPreview.balance)}
                      </p>
                    </div>
                  </div>
                  <p className="mt-2 text-[10px] font-bold opacity-70 border-t border-current/10 pt-2">
                    Total en moneda original: €{formatNumber(orderFinancialPreview.totalEur)}
                  </p>
                  {orderFinancialPreview.isInsufficient && (
                    <p className="mt-2 text-[9px] font-black uppercase bg-white text-red-600 px-2 py-1 rounded inline-block">
                      Saldo Insuficiente
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmitOrder}
              disabled={
                isPending ||
                orderLines.length === 0 ||
                (orderRegisterFinance &&
                  (orderAccountId === "none" || orderFinancialPreview?.isInsufficient))
              }
              className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95 font-bold"
            >
              {(() => {
                if (isPending) return "Procesando...";
                if (editingOrder) return "Guardar Cambios";
                return "Registrar Pedido";
              })()}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

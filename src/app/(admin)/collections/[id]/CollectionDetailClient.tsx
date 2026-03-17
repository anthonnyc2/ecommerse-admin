"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PlusIcon,
  CheckIcon,
  XMarkIcon,
  ArchiveBoxIcon,
} from "@heroicons/react/20/solid";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import ProductSearch, { Variant } from "@/components/ProductSearch";
import { CollectionWithStats, PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import {
  createPurchaseOrderAction,
  receivePurchaseOrderAction,
  cancelPurchaseOrderAction,
} from "./actions";

// ─── ROI Bar ───────────────────────────────────────────────────────────────────
function RoiBar({ percent }: { percent: number }) {
  const clamped = Math.min(percent, 100);
  const color =
    clamped >= 100 ? "bg-green-500" : clamped >= 60 ? "bg-amber-400" : "bg-red-500";
  return (
    <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-3 overflow-hidden">
      <div
        className={`h-3 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

// ─── Status Badge ───────────────────────────────────────────────────────────────
function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
    PARTIAL: "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50",
    RECEIVED: "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50",
    CANCELLED: "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border",
  };
  const labels: Record<string, string> = {
    PENDING: "Pendiente",
    PARTIAL: "Parcial",
    RECEIVED: "Recibido",
    CANCELLED: "Cancelado",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${map[status] ?? ""}`}>
      {labels[status] ?? status}
    </span>
  );
}

// ─── Order Item line in the "receive" modal ─────────────────────────────────────
interface ReceiveItem {
  itemId: string;
  variantLabel: string;
  quantityOrdered: number;
  quantityReceived: number;
}

// ─── Cart item for new order ────────────────────────────────────────────────────
interface OrderLine {
  variantId: string;
  label: string;
  sku: string;
  costEur: number;
  quantityOrdered: number;
}

// ─── Main ───────────────────────────────────────────────────────────────────────
export default function CollectionDetailClient({
  collection,
  allVariants,
}: {
  collection: CollectionWithStats;
  allVariants: Variant[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // New order modal state
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderLines, setOrderLines] = useState<OrderLine[]>([]);
  const [orderForm, setOrderForm] = useState({
    supplier: "",
    orderDate: new Date().toISOString().split("T")[0],
    exchangeRate: "",
    shippingEur: "",
    notes: "",
  });

  // Receive modal state
  const [receivingOrder, setReceivingOrder] = useState<PurchaseOrderWithItems | null>(null);
  const [receiveItems, setReceiveItems] = useState<ReceiveItem[]>([]);
  const [receiveShipping, setReceiveShipping] = useState("");

  // ── New Order Handlers ─────────────────────────────────────────────────────
  const handleAddToOrder = (variant: Variant) => {
    setOrderLines((prev) => {
      if (prev.find((l) => l.variantId === variant.variantId)) return prev;
      return [
        ...prev,
        {
          variantId: variant.variantId,
          label: `${variant.name} ${variant.color ? `(${variant.color})` : ""} ${variant.size ? `[${variant.size}]` : ""}`.trim(),
          sku: variant.sku,
          costEur: 0,
          quantityOrdered: 1,
        },
      ];
    });
  };

  const updateLine = (variantId: string, field: "costEur" | "quantityOrdered", value: number) => {
    setOrderLines((prev) =>
      prev.map((l) => (l.variantId === variantId ? { ...l, [field]: value } : l))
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
    const formData = new FormData();
    formData.set("supplier", orderForm.supplier);
    formData.set("orderDate", orderForm.orderDate);
    formData.set("exchangeRate", orderForm.exchangeRate);
    formData.set("shippingEur", orderForm.shippingEur);
    formData.set("notes", orderForm.notes);
    formData.set(
      "items",
      JSON.stringify(
        orderLines.map((l) => ({
          variantId: l.variantId,
          quantityOrdered: l.quantityOrdered,
          costEur: l.costEur,
        }))
      )
    );

    startTransition(async () => {
      const result = await createPurchaseOrderAction(collection.id, formData);
      if (result?.success) {
        setIsOrderModalOpen(false);
        setOrderLines([]);
        setOrderForm({ supplier: "", orderDate: new Date().toISOString().split("T")[0], exchangeRate: "", shippingEur: "", notes: "" });
        router.refresh();
      } else {
        alert(result?.error || "Error al crear el pedido.");
      }
    });
  };

  // ── Receive Order Handlers ─────────────────────────────────────────────────
  const openReceiveModal = (order: PurchaseOrderWithItems) => {
    setReceivingOrder(order);
    setReceiveShipping(order.shippingEur?.toString() ?? "");
    setReceiveItems(
      order.items.map((item) => ({
        itemId: item.id,
        variantLabel: `${item.productName ?? ""} ${item.variantColor ? `(${item.variantColor})` : ""} ${item.variantSize ? `[${item.variantSize}]` : ""}`.trim(),
        quantityOrdered: item.quantityOrdered,
        quantityReceived: item.quantityOrdered, // default: all received
      }))
    );
  };

  const updateReceiveQty = (itemId: string, qty: number) => {
    setReceiveItems((prev) =>
      prev.map((ri) => (ri.itemId === itemId ? { ...ri, quantityReceived: qty } : ri))
    );
  };

  const handleSubmitReceive = () => {
    if (!receivingOrder) return;
    const formData = new FormData();
    formData.set("shippingEur", receiveShipping || "0");
    formData.set("receivedItems", JSON.stringify(receiveItems.map((ri) => ({ itemId: ri.itemId, quantityReceived: ri.quantityReceived }))));

    startTransition(async () => {
      const result = await receivePurchaseOrderAction(receivingOrder.id, collection.id, formData);
      if (result?.success) {
        setReceivingOrder(null);
        router.refresh();
      } else {
        alert(result?.error || "Error al recibir el pedido.");
      }
    });
  };

  const handleCancelOrder = (orderId: string) => {
    if (!confirm("¿Cancelar este pedido? Esta acción no actualiza el inventario.")) return;
    startTransition(async () => {
      const result = await cancelPurchaseOrderAction(orderId, collection.id);
      if (result?.error) alert(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Colecciones", href: "/collections" },
          { label: collection.name },
        ]}
      />

      {/* Header */}
      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/collections" className="text-muted hover:text-foreground transition-colors">
                <ArrowLeftIcon className="h-5 w-5" />
              </Link>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">{collection.name}</h1>
              <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${
                collection.status === "OPEN"
                  ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50"
                  : "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border"
              }`}>
                {collection.status === "OPEN" ? "Activa" : "Cerrada"}
              </span>
            </div>
            {collection.season && <p className="text-sm text-muted ml-8">{collection.season}</p>}
          </div>
          {collection.status === "OPEN" && (
            <button
              onClick={() => setIsOrderModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
            >
              <PlusIcon className="h-5 w-5" />
              Nuevo Pedido
            </button>
          )}
        </div>

        {/* ROI Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">Invertido</p>
            <p className="text-xl font-black text-foreground">
              Bs. {collection.totalInvestedBs.toFixed(2)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">Recuperado</p>
            <p className="text-xl font-black text-green-600 dark:text-green-400">
              Bs. {collection.totalRecoveredBs.toFixed(2)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">ROI</p>
            <p className={`text-xl font-black ${
              collection.roiPercent >= 100
                ? "text-green-600 dark:text-green-400"
                : collection.roiPercent >= 60
                ? "text-amber-600 dark:text-amber-400"
                : "text-red-600 dark:text-red-400"
            }`}>
              {collection.roiPercent.toFixed(1)}%
            </p>
          </div>
        </div>
        <RoiBar percent={collection.roiPercent} />
        <p className="text-xs text-muted text-right">
          Bs. {(collection.totalInvestedBs - collection.totalRecoveredBs).toFixed(2)} restante por recuperar
        </p>
      </div>

      {/* Purchase Orders List */}
      <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-card-border bg-neutral-50 dark:bg-neutral-900/50">
          <h2 className="text-[11px] font-black uppercase tracking-widest text-muted">
            Órdenes de Compra ({collection.orders?.length ?? 0})
          </h2>
        </div>

        {!collection.orders || collection.orders.length === 0 ? (
          <div className="p-12 text-center">
            <ArchiveBoxIcon className="mx-auto h-10 w-10 text-muted opacity-30 mb-3" />
            <p className="text-sm text-muted">No hay pedidos en esta colección.</p>
            {collection.status === "OPEN" && (
              <button
                onClick={() => setIsOrderModalOpen(true)}
                className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
              >
                Crear el primer pedido →
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-card-border/50">
            {collection.orders.map((order) => (
              <div key={order.id} className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <OrderStatusBadge status={order.status} />
                      <span className="text-sm font-bold text-foreground">
                        {order.supplier ?? "Proveedor sin nombre"}
                      </span>
                      <span className="text-xs text-muted">{order.orderDate}</span>
                    </div>

                    {/* Items summary */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {order.items.map((item) => (
                        <span
                          key={item.id}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-card-border px-2.5 py-1 text-[11px] font-bold text-foreground"
                        >
                          {item.productName}
                          {item.variantColor && <span className="text-muted">({item.variantColor})</span>}
                          {item.variantSize && <span className="text-muted">[{item.variantSize}]</span>}
                          <span className="text-muted">×{item.quantityOrdered}</span>
                          {order.status !== "PENDING" && (
                            <span className={`${item.quantityReceived < item.quantityOrdered ? "text-amber-600" : "text-green-600"}`}>
                              ✓{item.quantityReceived}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-4 text-xs text-muted">
                      <span>Tasa: {order.exchangeRate}</span>
                      {order.shippingEur != null && (
                        <span>Envío: €{order.shippingEur.toFixed(2)}</span>
                      )}
                      {order.receivedDate && (
                        <span>Recibido: {order.receivedDate}</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {order.status === "PENDING" && (
                      <>
                        <button
                          onClick={() => openReceiveModal(order)}
                          disabled={isPending}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900/50 text-green-700 dark:text-green-400 text-[11px] font-black uppercase tracking-widest hover:bg-green-100 dark:hover:bg-green-950/50 transition-all"
                        >
                          <CheckIcon className="h-4 w-4" />
                          Recibir
                        </button>
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={isPending}
                          className="p-2 rounded-xl border border-card-border text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                          title="Cancelar pedido"
                        >
                          <XMarkIcon className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════
          MODAL: NUEVO PEDIDO
      ═══════════════════════════════════════════════ */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-10 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300 overflow-y-auto">
          <div className="bg-card w-full max-w-2xl rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center">
                  <ArchiveBoxIcon className="w-5 h-5 text-foreground" />
                </div>
                <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                  Nuevo Pedido de Compra
                </h3>
              </div>
              <button onClick={() => { setIsOrderModalOpen(false); setOrderLines([]); }} className="text-muted hover:text-foreground transition-colors">
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Order metadata */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">Proveedor</label>
                  <input
                    type="text"
                    value={orderForm.supplier}
                    onChange={(e) => setOrderForm((f) => ({ ...f, supplier: e.target.value }))}
                    placeholder="Ej: AliExpress, Proveedor Turquía..."
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">Fecha de Pedido *</label>
                  <input
                    type="date"
                    required
                    value={orderForm.orderDate}
                    onChange={(e) => setOrderForm((f) => ({ ...f, orderDate: e.target.value }))}
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">Tasa de Cambio (EUR→Bs.) *</label>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    value={orderForm.exchangeRate}
                    onChange={(e) => setOrderForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                    placeholder="Ej: 42.50"
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                    Envío Estimado (EUR) <span className="normal-case text-muted font-normal">— opcional</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={orderForm.shippingEur}
                    onChange={(e) => setOrderForm((f) => ({ ...f, shippingEur: e.target.value }))}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                  />
                </div>
              </div>

              {/* Product search */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">Buscar y Agregar Productos</label>
                <ProductSearch variants={allVariants} onSelect={handleAddToOrder} />
              </div>

              {/* Order lines table */}
              {orderLines.length > 0 && (
                <div className="border border-card-border rounded-xl overflow-hidden">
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
                        <tr key={line.variantId}>
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-foreground text-xs">{line.label}</div>
                            <div className="font-mono text-[10px] text-muted opacity-50">{line.sku}</div>
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="number"
                              min="1"
                              value={line.quantityOrdered}
                              onChange={(e) => updateLine(line.variantId, "quantityOrdered", parseInt(e.target.value) || 1)}
                              className="w-full rounded-lg border border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-2 text-center text-sm font-bold text-foreground focus:ring-2 focus:ring-foreground"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.costEur || ""}
                              onChange={(e) => updateLine(line.variantId, "costEur", parseFloat(e.target.value) || 0)}
                              placeholder="0.00"
                              className="w-full rounded-lg border border-card-border bg-neutral-50 dark:bg-neutral-900 py-1 px-2 text-center text-sm font-bold text-foreground focus:ring-2 focus:ring-foreground"
                            />
                          </td>
                          <td className="py-2.5 px-4">
                            <button onClick={() => removeLine(line.variantId)} className="text-red-500 hover:text-red-700 p-1 transition-colors">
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
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">Notas (Opcional)</label>
                <textarea
                  rows={2}
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Comentarios del pedido..."
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsOrderModalOpen(false); setOrderLines([]); }}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  disabled={isPending || orderLines.length === 0}
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-40 transition-all active:scale-95"
                >
                  {isPending ? "Guardando..." : "Registrar Pedido"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          MODAL: RECIBIR PEDIDO
      ═══════════════════════════════════════════════ */}
      {receivingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-lg rounded-3xl border border-card-border shadow-2xl p-8 animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-50 dark:bg-green-950/30 rounded-xl flex items-center justify-center">
                  <CheckIcon className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-xl font-black tracking-tight text-foreground uppercase">Confirmar Recepción</h3>
              </div>
              <button onClick={() => setReceivingOrder(null)} className="text-muted hover:text-foreground transition-colors">
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            <p className="text-xs text-muted mb-5">
              Ingresa cuántas unidades <strong>llegaron realmente</strong> de cada ítem. El stock se actualizará automáticamente.
            </p>

            <div className="space-y-3 mb-5">
              {receiveItems.map((ri) => (
                <div key={ri.itemId} className="flex items-center gap-4 p-3 rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900/50">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-foreground truncate">{ri.variantLabel}</p>
                    <p className="text-xs text-muted">Pedido: {ri.quantityOrdered} uds.</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold uppercase text-muted">Recibido:</span>
                    <input
                      type="number"
                      min="0"
                      max={ri.quantityOrdered}
                      value={ri.quantityReceived}
                      onChange={(e) => updateReceiveQty(ri.itemId, parseInt(e.target.value) || 0)}
                      className="w-16 rounded-lg border border-card-border bg-card py-1.5 px-2 text-center text-sm font-black text-foreground focus:ring-2 focus:ring-foreground"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mb-6">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                Costo de Envío Real (EUR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={receiveShipping}
                onChange={(e) => setReceiveShipping(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-2.5 px-4 text-sm text-foreground focus:ring-2 focus:ring-foreground transition-all"
              />
              <p className="text-[10px] text-muted mt-1 ml-1">Se distribuirá proporcionalmente entre los productos.</p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReceivingOrder(null)}
                className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmitReceive}
                disabled={isPending}
                className="flex-1 px-4 py-3 rounded-xl bg-green-600 dark:bg-green-500 text-white text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
              >
                {isPending ? "Procesando..." : "Confirmar Recepción"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

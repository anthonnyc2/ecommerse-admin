"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  PlusIcon,
  ArchiveBoxIcon,
  ArrowUpTrayIcon,
  PencilSquareIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Variant } from "@/components/ProductSearch";
import { CollectionWithStats, PurchaseOrderWithItems } from "@/core/domain/entities/Collection";
import { AccountWithBalance } from "@/core/domain/entities/Account";
import { FinancialTransaction } from "@/core/domain/entities/Transaction";

import { cancelPurchaseOrderAction, getPurchaseOrderTransactionAction } from "./actions";
import { formatCurrency, formatNumber } from "@/lib/utils/currency";
import { STYLES } from "./utils";

// Components
import OrderModal from "./components/OrderModal";
import ReceiveOrderModal from "./components/ReceiveOrderModal";
import CsvImportModal from "./components/CsvImportModal";

// ─── ROI Bar ───────────────────────────────────────────────────────────────────
function RoiBar({ percent }: { percent: number }) {
  const clamped = Math.min(percent, 100);
  let color = "bg-red-500";
  if (clamped >= 100) color = "bg-green-500";
  else if (clamped >= 60) color = "bg-amber-400";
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
    PENDING: `bg-amber-50 dark:bg-amber-950/30 ${STYLES.TEXT_AMBER_HEAD} border-amber-200 dark:border-amber-900/50`,
    PARTIAL:
      "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50",
    RECEIVED:
      "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50",
    CANCELLED: "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border",
  };
  const labels: Record<string, string> = {
    PENDING: "Pendiente",
    PARTIAL: "Parcial",
    RECEIVED: "Recibido",
    CANCELLED: "Cancelado",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${map[status] ?? ""}`}
    >
      {labels[status] ?? status}
    </span>
  );
}

// ─── Helpers ───────────────────────────────────────────────────────────────────
function getRoiColorText(percent: number) {
  if (percent >= 100) return "text-green-600 dark:text-green-400";
  if (percent >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function getStatusBadgeClass(status: string) {
  if (status === "OPEN") {
    return "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50";
  }
  return "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border";
}

// ─── Main ───────────────────────────────────────────────────────────────────────
export default function CollectionDetailClient({
  collection,
  allVariants,
  allAccounts = [],
}: {
  collection: CollectionWithStats;
  allVariants: Variant[];
  allAccounts: AccountWithBalance[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Modal Control State
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<PurchaseOrderWithItems | null>(null);
  const [existingTransaction, setExistingTransaction] = useState<FinancialTransaction | null>(null);

  const [receivingOrder, setReceivingOrder] = useState<PurchaseOrderWithItems | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // ── Handlers ──────────────────────────────────────────────────────────
  const openEditOrder = async (order: PurchaseOrderWithItems) => {
    setEditingOrder(order);
    setIsOrderModalOpen(true);
    const tx = await getPurchaseOrderTransactionAction(order.id);
    setExistingTransaction(tx);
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
              <Link
                href="/collections"
                className="text-muted hover:text-foreground transition-colors"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </Link>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {collection.name}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${getStatusBadgeClass(collection.status)}`}
              >
                {collection.status === "OPEN" ? "Activa" : "Cerrada"}
              </span>
            </div>
            {collection.season && <p className="text-sm text-muted ml-8">{collection.season}</p>}
          </div>

          {collection.status === "OPEN" && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-card-border bg-card px-4 py-2.5 text-sm font-black uppercase tracking-widest text-foreground shadow-sm hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all active:scale-95"
              >
                <ArrowUpTrayIcon className="h-4 w-4" />
                Importar CSV
              </button>
              <button
                onClick={() => {
                  setEditingOrder(null);
                  setExistingTransaction(null);
                  setIsOrderModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
              >
                <PlusIcon className="h-5 w-5" />
                Nuevo Pedido
              </button>
            </div>
          )}
        </div>

        {/* ROI Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
              Invertido
            </p>
            <p className="text-xl font-black text-foreground">
              {formatCurrency(collection.totalInvestedBs)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">
              Recuperado
            </p>
            <p className="text-xl font-black text-green-600 dark:text-green-400">
              {formatCurrency(collection.totalRecoveredBs)}
            </p>
          </div>
          <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 border border-card-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-1">ROI</p>
            <p className={`text-xl font-black ${getRoiColorText(collection.roiPercent)}`}>
              {collection.roiPercent.toFixed(1)}%
            </p>
          </div>
        </div>
        <RoiBar percent={collection.roiPercent} />
        <p className="text-xs text-muted text-right">
          {formatCurrency(collection.totalInvestedBs - collection.totalRecoveredBs)} restante por
          recuperar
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
              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  onClick={() => setIsOrderModalOpen(true)}
                  className="text-sm font-bold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
                >
                  Crear el primer pedido →
                </button>
                <span className="text-muted">o</span>
                <button
                  onClick={() => setIsImportModalOpen(true)}
                  className="text-sm font-bold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
                >
                  Importar CSV →
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-card-border/50">
            {collection.orders.map((order) => {
              const subtotalEur = order.items.reduce(
                (sum, item) => sum + item.quantityOrdered * item.costEur,
                0,
              );
              const totalEur = subtotalEur + (order.shippingEur || 0);
              const totalInvertidoBs =
                order.status === "PENDING" || order.status === "CANCELLED"
                  ? totalEur * order.exchangeRate
                  : order.items.reduce(
                      (sum, item) => sum + item.quantityReceived * item.costPriceBs,
                      0,
                    );

              return (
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
                      <div className="flex items-center gap-4 mb-3 text-xs font-medium text-muted uppercase tracking-wider">
                        <span className="flex items-center gap-1.5">
                          <ArchiveBoxIcon className="h-3.5 w-3.5 opacity-50" />
                          {order.items.reduce((sum, item) => sum + item.quantityOrdered, 0)} piezas
                          en total
                        </span>
                        {order.status !== "PENDING" && (
                          <span className="text-green-600 dark:text-green-400">
                            ✓ {order.items.reduce((sum, item) => sum + item.quantityReceived, 0)}{" "}
                            recibidas
                          </span>
                        )}
                      </div>
                      {order.notes && (
                        <p
                          className="text-[11px] text-muted italic bg-neutral-50 dark:bg-neutral-900/50 p-2 rounded-lg border border-card-border/50 mb-3 line-clamp-2"
                          title={order.notes}
                        >
                          &quot;{order.notes}&quot;
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2 mb-3">
                        {order.items.map((item) => (
                          <span
                            key={item.id}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 border border-card-border px-2.5 py-1 text-[11px] font-bold text-foreground"
                          >
                            {item.productName}
                            {item.variantColor && (
                              <span className="text-muted">({item.variantColor})</span>
                            )}
                            {item.variantSize && (
                              <span className="text-muted">[{item.variantSize}]</span>
                            )}
                            <span className="text-muted">×{item.quantityOrdered}</span>
                            {order.status !== "PENDING" && (
                              <span
                                className={
                                  item.quantityReceived < item.quantityOrdered
                                    ? "text-amber-600"
                                    : "text-green-600"
                                }
                              >
                                ✓{item.quantityReceived}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-4 text-xs text-muted mt-2 border-t border-card-border/50 pt-2">
                        <span>Tasa: {order.exchangeRate}</span>
                        {order.shippingEur != null && (
                          <span>Envío: €{formatNumber(order.shippingEur)}</span>
                        )}
                        <span>Subtotal: €{formatNumber(subtotalEur)}</span>
                        <span className="font-bold text-foreground">
                          Total: €{formatNumber(totalEur)}
                        </span>
                        <span className="font-bold text-foreground">
                          Total Invertido: {formatCurrency(totalInvertidoBs)}
                        </span>
                        {order.receivedDate && <span>Recibido: {order.receivedDate}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {order.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => openEditOrder(order)}
                            disabled={isPending}
                            className="p-2 rounded-xl border border-card-border text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                            title="Editar pedido"
                          >
                            <PencilSquareIcon className="h-5 w-5" />
                          </button>
                          <button
                            onClick={() => setReceivingOrder(order)}
                            disabled={isPending}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900/50 text-green-700 dark:text-green-400 text-[11px] font-black uppercase tracking-widest hover:bg-green-100 transition-all"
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
              );
            })}
          </div>
        )}
      </div>

      <OrderModal
        key={editingOrder?.id ?? "new"}
        isOpen={isOrderModalOpen}
        onClose={() => {
          setIsOrderModalOpen(false);
          setEditingOrder(null);
          setExistingTransaction(null);
        }}
        collectionId={collection.id}
        allVariants={allVariants}
        allAccounts={allAccounts}
        editingOrder={editingOrder}
        existingTransaction={existingTransaction}
      />

      <ReceiveOrderModal
        key={receivingOrder?.id ?? "none"}
        receivingOrder={receivingOrder}
        onClose={() => setReceivingOrder(null)}
        collectionId={collection.id}
        allAccounts={allAccounts}
      />

      <CsvImportModal
        key={isImportModalOpen ? "import-open" : "import-closed"}
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        collectionId={collection.id}
        allAccounts={allAccounts}
      />
    </div>
  );
}

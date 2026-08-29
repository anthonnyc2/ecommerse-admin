"use client";

import { InventoryMovement, VariantDetail } from "@/core/domain/entities/Inventory";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import InventoryActionModal from "./InventoryActionModal";
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ShoppingBagIcon,
  ArrowsRightLeftIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatDate } from "@/lib/utils/date";
import { formatCurrency } from "@/lib/utils/currency";
import { Button } from "@/components/ui/Button";

interface Props {
  detail: VariantDetail;
  canManageStock?: boolean;
}

interface StockStatus {
  label: string;
  color: string;
}

const getStockStatus = (stock: number): StockStatus => {
  if (stock > 10) {
    return {
      label: "Disponible",
      color:
        "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900/50",
    };
  }
  if (stock > 0) {
    return {
      label: "Stock Bajo",
      color:
        "bg-yellow-50 dark:bg-yellow-950/30 text-yellow-800 dark:text-yellow-400 border border-yellow-100 dark:border-yellow-900/50",
    };
  }
  return {
    label: "Agotado",
    color:
      "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50",
  };
};

// inventory_movements.quantity is always stored as a positive magnitude
// (see adjust_inventory_lot_aware); direction must be derived from `type`,
// and for ADJUSTMENT specifically from whether a shrinkage reason was given
// (the modal only sends adjustmentReason when the entered quantity is negative).
const isStockReduction = (mov: InventoryMovement): boolean =>
  mov.type === "SALE" || (mov.type === "ADJUSTMENT" && mov.adjustmentReason != null);

export default function VariantDetailClient({ detail, canManageStock = true }: Props) {
  const [modalMode, setModalMode] = useState<"RESTOCK" | "ADJUSTMENT" | null>(null);

  const stockStatus = getStockStatus(detail.stock);

  const getMovementIcon = (type: string) => {
    switch (type) {
      case "SALE":
        return <ShoppingBagIcon className="h-4 w-4 text-neutral-400" />;
      case "RESTOCK":
        return <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />;
      case "RETURN":
        return <ArrowTrendingDownIcon className="h-4 w-4 text-blue-500" />;
      case "ADJUSTMENT":
        return <ArrowsRightLeftIcon className="h-4 w-4 text-neutral-400" />;
      default:
        return null;
    }
  };

  const getMovementLabel = (type: string) => {
    switch (type) {
      case "SALE":
        return "Venta";
      case "RESTOCK":
        return "Ingreso (Restock)";
      case "RETURN":
        return "Devolución";
      case "ADJUSTMENT":
        return "Ajuste Manual";
      default:
        return type;
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Control de Stock", href: "/inventory" },
          { label: "Variante: " + detail.variantData.sku },
        ]}
      />

      {/* Title */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Kardex de Variante</h1>
          <p className="text-sm text-muted">
            Gestiona y audita el stock de esta variante específica.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Product Info & Stock */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Info Card */}
          <div className="bg-card rounded-xl border border-card-border shadow-sm overflow-hidden">
            <div className="p-6 flex flex-col md:flex-row gap-6">
              {/* Product Image */}
              <div className="w-32 h-40 bg-neutral-100 dark:bg-neutral-900 rounded-lg overflow-hidden flex-shrink-0 border border-card-border">
                {detail.productData.imageUrl ? (
                  <Image
                    src={detail.productData.imageUrl}
                    alt={detail.productData.name}
                    width={128}
                    height={160}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-neutral-300">
                    S/I
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-muted uppercase tracking-wider">
                      {detail.productData.category || "General"}
                    </span>
                    <h2 className="text-xl font-bold text-foreground mt-1">
                      {detail.productData.name}
                    </h2>
                  </div>
                  <Link
                    href={`/products/${detail.productData.id}`}
                    className="flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground transition-colors"
                  >
                    <PencilSquareIcon className="h-4 w-4" />
                    Editar Producto
                  </Link>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y border-card-border/50">
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase">Variante (SKU)</p>
                    <p className="text-sm font-semibold text-foreground">
                      {detail.variantData.sku}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase">Talla</p>
                    <p className="text-sm font-semibold text-foreground">
                      {detail.variantData.size || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase">Color</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm font-semibold text-foreground">
                        {detail.variantData.color || "N/A"}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted uppercase">Precio</p>
                    <p className="text-sm font-bold text-foreground">
                      {formatCurrency(detail.variantData.price)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* History Card */}
          <div className="bg-card rounded-xl border border-card-border shadow-sm overflow-hidden text-foreground">
            <div className="px-6 py-4 border-b border-card-border/50 bg-neutral-50/50 dark:bg-neutral-900/50 flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted">
                Historial de Movimientos
              </h3>
            </div>
            <div className="divide-y divide-card-border/30 max-h-[500px] overflow-y-auto">
              {detail.movements.length > 0 ? (
                detail.movements.map((mov) => (
                  <div
                    key={mov.id}
                    className="p-4 flex items-center justify-between hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
                        {getMovementIcon(mov.type)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {getMovementLabel(mov.type)}
                        </p>
                        <p className="text-xs text-muted">{formatDate(mov.createdAt)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-black ${isStockReduction(mov) ? "text-red-600" : "text-green-600"}`}
                      >
                        {isStockReduction(mov) ? "-" : "+"}
                        {mov.quantity}
                      </p>
                      {mov.referenceId && (
                        <p className="text-[10px] text-muted font-mono">
                          Ref: {mov.referenceId.slice(0, 8)}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center">
                  <p className="text-sm text-muted font-medium">No hay movimientos registrados.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Actions & Huge Stock */}
        <div className="space-y-6">
          {/* Stock Big Display */}
          <div className="bg-card text-foreground rounded-2xl p-8 shadow-xl shadow-foreground/5 border border-card-border relative overflow-hidden group/stock">
            <div className="relative z-10">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted mb-2">
                Stock Disponible
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-black tabular-nums">{detail.stock}</span>
                <span className="text-xl font-medium opacity-70">unid.</span>
              </div>
              <div className="mt-6">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider ${stockStatus.color}`}
                >
                  {stockStatus.label}
                </span>
                <p className="mt-4 text-[10px] opacity-40 font-medium">
                  Actualizado el {formatDate(detail.updatedAt)}
                </p>
              </div>
            </div>
            {/* Background design element */}
            <div className="absolute -right-8 -bottom-8 h-40 w-40 bg-foreground/5 rounded-full blur-3xl pointer-events-none group-hover/stock:scale-110 transition-transform duration-700" />
          </div>

          {/* Quick Actions — solo admin puede mutar stock */}
          {canManageStock && (
            <div className="bg-card rounded-xl border border-card-border shadow-sm p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted mb-2">
                Acciones de Inventario
              </h3>

              <Button
                className="w-full"
                variant="primary"
                leftIcon={<ArrowTrendingUpIcon className="h-4 w-4 stroke-[3]" />}
                onClick={() => setModalMode("RESTOCK")}
              >
                Ingresar Mercadería
              </Button>

              <Button
                className="w-full"
                variant="secondary"
                leftIcon={<ArrowsRightLeftIcon className="h-4 w-4 stroke-[3]" />}
                onClick={() => setModalMode("ADJUSTMENT")}
              >
                Ajuste Manual
              </Button>
            </div>
          )}
        </div>
      </div>

      {modalMode && canManageStock && (
        <InventoryActionModal
          variantId={detail.variantId}
          sku={detail.variantData.sku}
          mode={modalMode}
          onClose={() => setModalMode(null)}
        />
      )}
    </div>
  );
}

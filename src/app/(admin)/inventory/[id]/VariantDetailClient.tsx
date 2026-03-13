"use client";

import { VariantDetail } from "@/core/domain/entities/Inventory";
import Link from "next/link";
import { useState } from "react";
import InventoryActionModal from "./InventoryActionModal";
import { 
  ArrowTrendingUpIcon, 
  ArrowTrendingDownIcon,
  ShoppingBagIcon,
  ArrowsRightLeftIcon,
  PencilSquareIcon
} from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";

interface Props {
  detail: VariantDetail;
}

export default function VariantDetailClient({ detail }: Props) {
  const [modalMode, setModalMode] = useState<'RESTOCK' | 'ADJUSTMENT' | null>(null);

  const stockStatus = 
    detail.stock > 10 ? { label: "Disponible", color: "bg-green-50 text-green-700 ring-green-600/20" } :
    detail.stock > 0 ? { label: "Stock Bajo", color: "bg-yellow-50 text-yellow-800 ring-yellow-600/20" } :
    { label: "Agotado", color: "bg-red-50 text-red-700 ring-red-600/10" };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'SALE': return <ShoppingBagIcon className="h-4 w-4 text-neutral-400" />;
      case 'RESTOCK': return <ArrowTrendingUpIcon className="h-4 w-4 text-green-500" />;
      case 'RETURN': return <ArrowTrendingDownIcon className="h-4 w-4 text-blue-500" />;
      case 'ADJUSTMENT': return <ArrowsRightLeftIcon className="h-4 w-4 text-neutral-400" />;
      default: return null;
    }
  };

  const getMovementLabel = (type: string) => {
    switch (type) {
      case 'SALE': return 'Venta';
      case 'RESTOCK': return 'Ingreso (Restock)';
      case 'RETURN': return 'Devolución';
      case 'ADJUSTMENT': return 'Ajuste Manual';
      default: return type;
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Inventario", href: "/inventory" },
          { label: detail.variantData.sku },
        ]}
      />

      {/* Title */}
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Detalle de Inventario
          </h1>
          <p className="text-sm text-neutral-500">
            Gestiona y audita el stock de esta variante específica.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Product Info & Stock */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Info Card */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
            <div className="p-6 flex flex-col md:flex-row gap-6">
              {/* Product Image */}
              <div className="w-32 h-40 bg-neutral-100 rounded-lg overflow-hidden flex-shrink-0 border border-neutral-100">
                {detail.productData.imageUrl ? (
                  <img 
                    src={detail.productData.imageUrl} 
                    alt={detail.productData.name} 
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
                    <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                      {detail.productData.category || "General"}
                    </span>
                    <h2 className="text-xl font-bold text-neutral-900 mt-1">
                      {detail.productData.name}
                    </h2>
                  </div>
                  <Link 
                    href={`/products/${detail.productData.id}`}
                    className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 hover:text-black transition-colors"
                  >
                    <PencilSquareIcon className="h-4 w-4" />
                    Editar Producto
                  </Link>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 border-y border-neutral-100">
                  <div>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase">Variante (SKU)</p>
                    <p className="text-sm font-semibold text-neutral-900">{detail.variantData.sku}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase">Talla</p>
                    <p className="text-sm font-semibold text-neutral-900">{detail.variantData.size || "N/A"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase">Color</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-sm font-semibold text-neutral-900">{detail.variantData.color || "N/A"}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-neutral-400 uppercase">Precio</p>
                    <p className="text-sm font-bold text-neutral-900">Bs. {detail.variantData.price.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* History Card */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden text-[#171717]">
            <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50/50 flex justify-between items-center">
              <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                Historial de Movimientos
              </h3>
            </div>
            <div className="divide-y divide-neutral-100 max-h-[500px] overflow-y-auto">
              {detail.movements.length > 0 ? (
                detail.movements.map((mov) => (
                  <div key={mov.id} className="p-4 flex items-center justify-between hover:bg-neutral-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-neutral-100 rounded-lg">
                        {getMovementIcon(mov.type)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-neutral-900">
                          {getMovementLabel(mov.type)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {new Date(mov.createdAt!).toLocaleString('es-BO')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-black ${mov.quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {mov.quantity > 0 ? '+' : ''}{mov.quantity}
                      </p>
                      {mov.referenceId && (
                        <p className="text-[10px] text-neutral-400 font-mono">
                          Ref: {mov.referenceId.slice(0, 8)}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center">
                  <p className="text-sm text-neutral-400 font-medium">No hay movimientos registrados.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Actions & Huge Stock */}
        <div className="space-y-6">
          {/* Stock Big Display */}
          <div className="bg-black rounded-2xl p-8 text-white shadow-xl shadow-black/10 relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50 mb-2">
                Stock Disponible
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-black tabular-nums">{detail.stock}</span>
                <span className="text-xl font-medium text-white/70">unid.</span>
              </div>
              <div className="mt-6">
                <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${stockStatus.color} ring-0`}>
                  {stockStatus.label}
                </span>
                <p className="mt-3 text-[10px] text-white/40">
                  Actualizado el {new Date(detail.updatedAt!).toLocaleDateString()}
                </p>
              </div>
            </div>
            {/* Background design element */}
            <div className="absolute -right-8 -bottom-8 h-40 w-40 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl border border-neutral-200 shadow-sm p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-500 mb-2">
              Acciones de Inventario
            </h3>
            
            <button
              className="w-full flex items-center justify-center gap-2 bg-neutral-900 hover:bg-black text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shadow-sm"
              onClick={() => setModalMode('RESTOCK')}
            >
              <ArrowTrendingUpIcon className="h-4 w-4" />
              Ingresar Mercadería
            </button>

            <button
              className="w-full flex items-center justify-center gap-2 bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-200 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all"
              onClick={() => setModalMode('ADJUSTMENT')}
            >
              <ArrowsRightLeftIcon className="h-4 w-4" />
              Ajuste Manual
            </button>
          </div>
        </div>
      </div>

      {modalMode && (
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

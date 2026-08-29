"use client";

import Link from "next/link";
import Image from "next/image";
import { ProductWithDetails } from "@/core/domain/entities/Product";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import Breadcrumbs from "@/components/Breadcrumbs";
import { formatDate } from "@/lib/utils/date";
import { formatCurrency, formatNumber } from "@/lib/utils/currency";

interface Props {
  product: ProductWithDetails;
  stockMap: Map<string, number>;
  kpis?: {
    totalStock: number;
    inventoryValue: number;
    expectedProfit: number;
    unitsSold: number;
    bestSellingVariantName: string;
  };
  movements?: {
    id: string;
    variantId: string;
    type: string;
    quantity: number;
    createdAt?: string;
  }[];
  showCost?: boolean;
}

export default function ProductDetailClient({
  product,
  stockMap,
  kpis,
  movements,
  showCost = true,
}: Props) {
  const displayId = product.id.split("-")[0].toUpperCase();

  const getStockStatusClass = (stock: number) => {
    if (stock > 10) {
      return "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-100 dark:border-green-900/50";
    }
    if (stock > 0) {
      return "bg-yellow-50 dark:bg-yellow-950/30 text-yellow-800 dark:text-yellow-400 border-yellow-100 dark:border-yellow-900/50";
    }
    return "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-100 dark:border-red-900/50";
  };

  const getMarginClass = (margin: number) => {
    if (margin > 40) return "text-green-600 dark:text-green-400";
    if (margin > 20) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getMovementTypeLabel = (type: string) => {
    if (type === "SALE") return "VENTA";
    if (type === "RESTOCK") return "REPOSICIÓN";
    if (type === "ADJUSTMENT") return "AJUSTE";
    return type;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Breadcrumbs
        items={[{ label: "Listado de Productos", href: "/products" }, { label: product.name }]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-3">
            {product.name}
            {product.active ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 text-[11px] font-bold border border-green-100 dark:border-green-900/50">
                <span className="h-1.5 w-1.5 rounded-full bg-green-600 animate-pulse"></span>
                ACTIVO
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-900/50 text-muted text-[11px] font-bold border border-card-border">
                <span className="h-1.5 w-1.5 rounded-full bg-muted"></span>
                INACTIVO
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-muted font-mono uppercase tracking-widest">
            ID: {displayId}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/products/${product.id}`}
            className="inline-flex items-center justify-center rounded-xl bg-foreground text-background px-4 py-2.5 text-sm font-bold shadow-sm hover:opacity-90 transition-all uppercase tracking-widest"
          >
            Editar Producto
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Basic Info */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-card p-6 rounded-2xl border border-card-border shadow-sm">
            <h2 className="text-sm font-black uppercase tracking-widest text-foreground mb-4">
              Imágenes
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {product.images.length > 0 ? (
                product.images.map((img, idx) => (
                  <div
                    key={img.id}
                    className={`rounded-xl overflow-hidden border border-card-border ${idx === 0 ? "col-span-2 aspect-square" : "aspect-square"}`}
                  >
                    <Image
                      src={img.url}
                      alt={`${product.name} - Imagen ${idx + 1}`}
                      width={idx === 0 ? 400 : 200}
                      height={idx === 0 ? 400 : 200}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))
              ) : (
                <div className="col-span-2 aspect-square rounded-xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center border border-card-border">
                  <Image
                    src={defaultProductImage}
                    alt="Sin imagen"
                    width={100}
                    height={100}
                    className="opacity-20 grayscale"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-card-border shadow-sm space-y-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-foreground mb-4">
              Detalles
            </h2>

            <div>
              <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                Categoría
              </p>
              <p className="text-sm font-bold text-foreground">{product.category || "Ninguna"}</p>
            </div>

            <div>
              <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                Marca
              </p>
              <p className="text-sm font-bold text-foreground">{product.brand || "Generíca"}</p>
            </div>

            <div>
              <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                Descripción
              </p>
              <p className="text-xs text-foreground bg-neutral-50 dark:bg-neutral-900/50 p-3 rounded-xl border border-card-border mt-1 whitespace-pre-wrap">
                {product.description || "Sin descripción."}
              </p>
            </div>

            <div className="pt-4 border-t border-card-border/50">
              <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                Creado
              </p>
              <p className="text-xs font-medium text-foreground">
                {formatDate(product.createdAt || new Date().toISOString())}
              </p>
            </div>
            {product.updatedAt && (
              <div>
                <p className="text-[10px] text-muted uppercase font-black mb-1 tracking-widest">
                  Última actualización
                </p>
                <p className="text-xs font-medium text-foreground">
                  {formatDate(product.updatedAt)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Variants & Pricing Info */}
        <div className="md:col-span-2 space-y-6">
          {/* KPIs Section */}
          {kpis && (
            <div
              className={`grid grid-cols-2 gap-4 ${showCost ? "lg:grid-cols-4" : "lg:grid-cols-2"}`}
            >
              <div className="bg-card p-4 rounded-2xl border border-card-border shadow-sm flex flex-col justify-center">
                <p className="text-[10px] uppercase font-black tracking-widest text-muted">
                  Stock Total
                </p>
                <p className="text-xl font-black text-foreground mt-1">{kpis.totalStock}</p>
              </div>
              {showCost && (
                <>
                  <div className="bg-card p-4 rounded-2xl border border-card-border shadow-sm flex flex-col justify-center">
                    <p className="text-[10px] uppercase font-black tracking-widest text-muted">
                      Valor Inventario
                    </p>
                    <p className="text-xl font-black text-foreground mt-1 text-blue-600 dark:text-blue-400">
                      {formatCurrency(kpis.inventoryValue)}
                    </p>
                  </div>
                  <div className="bg-card p-4 rounded-2xl border border-card-border shadow-sm flex flex-col justify-center">
                    <p className="text-[10px] uppercase font-black tracking-widest text-muted">
                      Ganancia Esperada
                    </p>
                    <p className="text-xl font-black text-foreground mt-1 text-green-600 dark:text-green-400">
                      {formatCurrency(kpis.expectedProfit)}
                    </p>
                  </div>
                </>
              )}
              <div className="bg-card p-4 rounded-2xl border border-card-border shadow-sm flex flex-col justify-center">
                <p className="text-[10px] uppercase font-black tracking-widest text-muted">
                  Unidades Vendidas
                </p>
                <p className="text-xl font-black text-foreground mt-1">{kpis.unitsSold}</p>
                <p
                  className="text-[9px] text-muted italic mt-0.5 truncate"
                  title={`Top: ${kpis.bestSellingVariantName}`}
                >
                  Top: {kpis.bestSellingVariantName}
                </p>
              </div>
            </div>
          )}

          <div className="bg-card rounded-2xl border border-card-border shadow-sm overflow-hidden flex flex-col">
            <div className="p-6 border-b border-card-border bg-neutral-50 dark:bg-neutral-900/50">
              <h2 className="text-sm font-black uppercase tracking-widest text-foreground">
                Variantes y Rentabilidad
              </h2>
              <p className="text-xs text-muted mt-1">
                Desglose de SKUs, stock actual, costos asociados y márgenes de ganancia.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-900/30 text-[10px] font-black uppercase tracking-widest text-muted border-b border-card-border/50">
                    <th className="px-5 py-4">SKU / Variante</th>
                    <th className="px-5 py-4 text-center">Stock</th>
                    {showCost && <th className="px-5 py-4 text-right">Costo (Bs.)</th>}
                    <th className="px-5 py-4 text-right">Precio (Bs.)</th>
                    {showCost && <th className="px-5 py-4 text-right">Margen</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {product.variants.length > 0 ? (
                    product.variants.map((v) => {
                      const stock = stockMap.get(v.id) || 0;
                      // Calculate margin: ((Price - Cost) / Price) * 100
                      // Handled zero division or negative values
                      const cost = v.costPriceBs || 0;
                      const price = v.price || 0;
                      let margin = 0;
                      if (price > 0) {
                        margin = ((price - cost) / price) * 100;
                      }

                      return (
                        <tr
                          key={v.id}
                          className="hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors group"
                        >
                          <td className="px-5 py-4">
                            <p className="font-bold text-foreground text-sm flex items-center gap-2">
                              {v.sku}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              {v.color && (
                                <span className="inline-flex items-center rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 text-[10px] font-bold text-muted border border-card-border">
                                  {v.color}
                                </span>
                              )}
                              {v.size && (
                                <span className="inline-flex items-center rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 text-[10px] font-bold text-muted border border-card-border">
                                  Talla: {v.size}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-center">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold border ${getStockStatusClass(stock)}`}
                            >
                              {stock}
                            </span>
                          </td>
                          {showCost && (
                            <td className="px-5 py-4 text-right align-middle font-medium text-muted">
                              {formatCurrency(cost)}
                              <div className="text-[10px] mt-0.5 opacity-50">
                                (€{formatNumber(v.costEur || 0)} + €
                                {formatNumber(v.shippingEur || 0)}) × {v.exchangeRate || 1}
                              </div>
                            </td>
                          )}
                          <td className="px-5 py-4 text-right align-middle">
                            <div className="font-black text-foreground">
                              {formatCurrency(price)}
                            </div>
                            {v.compareAtPrice && v.compareAtPrice > price && (
                              <div className="text-[10px] line-through text-muted mt-0.5">
                                {formatCurrency(v.compareAtPrice)}
                              </div>
                            )}
                          </td>
                          {showCost && (
                            <td className="px-5 py-4 text-right align-middle">
                              <span
                                className={`inline-flex items-center justify-center font-black ${getMarginClass(margin)}`}
                              >
                                {margin.toFixed(1)}%
                              </span>
                              <div className="text-[10px] text-muted font-medium mt-0.5">
                                Utilidad: {formatCurrency(price - cost)}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm text-muted italic">
                        No hay variantes registradas para este producto.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Movements Log */}
          {movements && movements.length > 0 && (
            <div className="bg-card rounded-2xl border border-card-border shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-card-border bg-neutral-50 dark:bg-neutral-900/50">
                <h2 className="text-sm font-black uppercase tracking-widest text-foreground">
                  Últimos Movimientos
                </h2>
                <p className="text-xs text-muted mt-1">
                  Registro reciente de entradas y salidas de inventario.
                </p>
              </div>
              <div className="divide-y divide-card-border/50 max-h-[300px] overflow-y-auto">
                {movements.map((m) => {
                  const variantInfo = product.variants.find((v) => v.id === m.variantId);

                  // Ensure SALE quantities are always shown as negative
                  const getDisplayQuantity = () => {
                    if (m.type === "SALE") return -Math.abs(m.quantity);
                    if (m.type === "RESTOCK") return Math.abs(m.quantity);
                    return m.quantity;
                  };
                  const displayQuantity = getDisplayQuantity();

                  const isPositive = displayQuantity > 0;

                  return (
                    <div
                      key={m.id}
                      className="p-4 flex items-center justify-between hover:bg-neutral-50 dark:hover:bg-neutral-900/40 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-8 w-8 rounded-full flex items-center justify-center font-black text-xs ${
                            isPositive
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          }`}
                        >
                          {isPositive ? "+" : ""}
                          {displayQuantity}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground">
                            {variantInfo ? `${variantInfo.sku}` : "Variante Desconocida"}
                            {variantInfo?.color && (
                              <span className="text-xs text-muted font-normal ml-2">
                                ({variantInfo.color})
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] uppercase tracking-widest text-muted mt-0.5">
                            {formatDate(m.createdAt || new Date().toISOString())}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2 py-1 text-[10px] font-bold text-muted border border-card-border uppercase tracking-widest">
                          {getMovementTypeLabel(m.type)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

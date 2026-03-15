"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { RestockForm } from "./RestockForm";
import { Variant as ProductVariantSearch } from "@/components/ProductSearch";

import { Inventory } from "@/core/domain/entities/Inventory";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import { ChevronRightIcon } from "@heroicons/react/24/outline";
import { formatDate } from "@/lib/utils/date";

type StockItem = Inventory & {
  variantData: {
    sku: string;
    size: string | null;
    color: string | null;
  } | null;
  productData: { name: string; imageUrl?: string | null } | null;
};

interface InventoryClientProps {
  initialStock: StockItem[];
  availableVariants: ProductVariantSearch[];
}

export default function InventoryClient({
  initialStock,
  availableVariants,
}: InventoryClientProps) {
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Control de Stock
          </h1>
          <p className="mt-2 text-sm text-muted">
            Revisa el stock actual de cada variante y registra ajustes u
            entradas nuevas.
          </p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsRestockModalOpen(true)}
            className="inline-flex items-center justify-center rounded-2xl bg-black dark:bg-neutral-800 px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-neutral-800 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            + Ingresar Stock
          </button>
        </div>
      </div>

      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg border border-card-border bg-card">
              <table className="min-w-full divide-y divide-card-border">
                <thead className="bg-neutral-100/50 dark:bg-neutral-900/50 text-muted uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th
                      scope="col"
                      className="py-4 pl-4 pr-3 text-left sm:pl-6"
                    >
                      Producto
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-4 text-left border-l border-card-border/50"
                    >
                      Variante (SKU)
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-4 text-left border-l border-card-border/50"
                    >
                      Stock Actual
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-4 text-left border-l border-card-border/50"
                    >
                      Última Actualización
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Historial</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {initialStock.map((item) => (
                    <tr
                      key={item.variantId}
                      className="hover:bg-neutral-100/50 dark:hover:bg-neutral-900/40 transition-colors group"
                    >
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-foreground sm:pl-6">
                        <div className="flex items-center gap-3">
                          <Image
                            src={
                              item.productData?.imageUrl || defaultProductImage
                            }
                            alt={item.productData?.name || "Producto"}
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded-xl object-cover border border-card-border shadow-sm"
                          />
                          {item.productData?.name || "Desconocido"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted">
                        <span className="font-semibold text-foreground/80">
                          {item.variantData?.sku || "N/A"}
                        </span>
                        <span className="text-xs ml-2 text-muted/60">
                          ({item.variantData?.color || "N/A"} /{" "}
                          {item.variantData?.size || "N/A"})
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                            item.stock > 10
                              ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-100 dark:border-green-900/50"
                              : item.stock > 0
                                ? "bg-yellow-50 dark:bg-yellow-950/30 text-yellow-800 dark:text-yellow-400 border-yellow-100 dark:border-yellow-900/50"
                                : "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-100 dark:border-red-900/50"
                          }`}
                        >
                          {item.stock} unidades
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted font-medium">
                        {formatDate(item.updatedAt)}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link
                          href={`/inventory/${item.variantId}`}
                          className="text-muted hover:text-foreground transition-colors p-2 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg inline-block"
                        >
                          <ChevronRightIcon className="h-5 w-5" />
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {initialStock.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-sm text-neutral-500"
                      >
                        No hay inventario registrado. Crea productos y sus
                        variantes primero.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {isRestockModalOpen && (
        <RestockForm
          variants={availableVariants}
          onClose={() => setIsRestockModalOpen(false)}
        />
      )}
    </div>
  );
}

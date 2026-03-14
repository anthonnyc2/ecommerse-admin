"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { RestockForm } from "./RestockForm";
import { Variant as ProductVariantSearch } from "@/components/ProductSearch";

import { Inventory } from "@/core/domain/entities/Inventory";
import defaultProductImage from "@/assets/imgs/default-product-image.png";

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
            Control de Inventario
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
            className="block rounded-md bg-black px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 transition-colors"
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
                <thead className="bg-neutral-50 dark:bg-neutral-900/50">
                  <tr>
                    <th
                      scope="col"
                      className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-foreground sm:pl-6"
                    >
                      Producto
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold text-foreground"
                    >
                      Variante (SKU)
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold text-foreground"
                    >
                      Stock Actual
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-3.5 text-left text-sm font-semibold text-foreground"
                    >
                      Última Actualización
                    </th>
                    <th
                      scope="col"
                      className="relative py-3.5 pl-3 pr-4 sm:pr-6"
                    >
                      <span className="sr-only">Historial</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {initialStock.map((item) => (
                    <tr
                      key={item.variantId}
                      className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors group"
                    >
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-foreground sm:pl-6">
                        <div className="flex items-center gap-3">
                          <Image
                            src={item.productData?.imageUrl || defaultProductImage}
                            alt={item.productData?.name || "Producto"}
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded-md object-cover border border-neutral-200"
                          />
                          {item.productData?.name || "Desconocido"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted">
                        <span className="font-semibold text-foreground/80">{item.variantData?.sku || "N/A"}</span>
                        <span className="text-xs ml-2 text-muted/60">
                          ({item.variantData?.color || "N/A"} /{" "}
                          {item.variantData?.size || "N/A"})
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                            item.stock > 10
                              ? "bg-green-50 text-green-700 ring-green-600/20"
                              : item.stock > 0
                                ? "bg-yellow-50 text-yellow-800 ring-yellow-600/20"
                                : "bg-red-50 text-red-700 ring-red-600/10"
                          }`}
                        >
                          {item.stock} unidades
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted font-medium">
                        {new Date(item.updatedAt!).toLocaleDateString()}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link
                          href={`/inventory/${item.variantId}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Detalles
                          <span className="sr-only">
                            , {item.variantData?.sku}
                          </span>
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

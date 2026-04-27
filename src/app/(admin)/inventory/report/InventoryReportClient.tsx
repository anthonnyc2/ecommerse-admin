"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import Breadcrumbs from "@/components/Breadcrumbs";
import ReportFilters, { ReportFilterState } from "./ReportFilters";
import { Inventory } from "@/core/domain/entities/Inventory";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import { formatCurrency } from "@/lib/utils/currency";
import {
  DocumentChartBarIcon,
  ArchiveBoxIcon,
  Square2StackIcon,
  ChevronRightIcon,
  CurrencyDollarIcon,
} from "@heroicons/react/24/outline";

type StockItem = Inventory & {
  variantData: {
    sku: string;
    size: string | null;
    color: string | null;
    price: number;
  } | null;
  productData: { name: string; imageUrl?: string | null; category?: string | null } | null;
};

interface InventoryReportClientProps {
  initialStock: StockItem[];
}

export default function InventoryReportClient({ initialStock }: InventoryReportClientProps) {
  const [filters, setFilters] = useState<ReportFilterState>({
    search: "",
    category: "all",
    size: "all",
    color: "all",
  });

  // Extract unique filter options from initialStock
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    initialStock.forEach((i) => {
      if (i.productData?.category) cats.add(i.productData.category);
    });
    return Array.from(cats).sort();
  }, [initialStock]);

  const availableSizes = useMemo(() => {
    const sizes = new Set<string>();
    initialStock.forEach((i) => {
      if (i.variantData?.size) sizes.add(i.variantData.size);
    });
    return Array.from(sizes).sort();
  }, [initialStock]);

  const availableColors = useMemo(() => {
    const colors = new Set<string>();
    initialStock.forEach((i) => {
      if (i.variantData?.color) colors.add(i.variantData.color);
    });
    return Array.from(colors).sort();
  }, [initialStock]);

  // Apply filters
  const filteredStock = useMemo(() => {
    return initialStock.filter((item) => {
      // Text Search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesSearch =
          item.productData?.name.toLowerCase().includes(query) ||
          item.variantData?.sku.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Category
      if (filters.category !== "all" && item.productData?.category !== filters.category) {
        return false;
      }

      // Size
      if (filters.size !== "all" && item.variantData?.size !== filters.size) {
        return false;
      }

      // Color
      if (filters.color !== "all" && item.variantData?.color !== filters.color) {
        return false;
      }

      return true;
    });
  }, [initialStock, filters]);

  // Calculate totals
  const totalVariants = filteredStock.length;
  const totalItemsInStock = filteredStock.reduce((acc, item) => acc + item.stock, 0);
  const totalInventoryValue = filteredStock.reduce(
    (acc, item) => acc + item.stock * (item.variantData?.price || 0),
    0,
  );

  const getStockStatusClass = (stock: number) => {
    if (stock > 10) {
      return "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-100 dark:border-green-900/50";
    }
    if (stock > 0) {
      return "bg-yellow-50 dark:bg-yellow-950/30 text-yellow-800 dark:text-yellow-400 border-yellow-100 dark:border-yellow-900/50";
    }
    return "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-100 dark:border-red-900/50";
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[{ label: "Inventario", href: "/inventory" }, { label: "Reporte Stock" }]}
      />
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <DocumentChartBarIcon className="w-8 h-8 text-primary" />
            Fotografía de Inventario
          </h1>
          <p className="mt-2 text-sm text-muted">
            Reporte detallado del stock actual con filtros cruzados por categoría, talla y color.
          </p>
        </div>
      </div>

      <ReportFilters
        filters={filters}
        setFilters={setFilters}
        availableCategories={availableCategories}
        availableSizes={availableSizes}
        availableColors={availableColors}
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-card-border shadow-sm rounded-2xl p-6 flex items-center">
          <div className="p-4 bg-primary/10 rounded-xl mr-5">
            <Square2StackIcon className="w-8 h-8 text-primary" />
          </div>
          <div className="flex flex-col justify-between p-2">
            <p className="text-sm font-medium text-muted">Total de Variantes Listadas</p>
            <p className="text-3xl font-bold text-foreground">{totalVariants}</p>
          </div>
        </div>

        <div className="bg-card border border-card-border shadow-sm rounded-2xl p-6 flex items-center">
          <div className="p-4 bg-green-500/10 rounded-xl mr-5">
            <ArchiveBoxIcon className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <div className="flex flex-col justify-between p-2">
            <p className="text-sm font-medium text-muted">Unidades Totales en Stock</p>
            <p className="text-3xl font-bold text-foreground">{totalItemsInStock}</p>
          </div>
        </div>

        <div className="bg-card border border-card-border shadow-sm rounded-2xl p-6 flex items-center">
          <div className="p-4 bg-yellow-500/10 rounded-xl mr-5">
            <CurrencyDollarIcon className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
          </div>
          <div className="flex flex-col justify-between p-2">
            <p className="text-sm font-medium text-muted">Valor del Inventario</p>
            <p className="text-3xl font-bold text-foreground">
              {formatCurrency(totalInventoryValue)}
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg border border-card-border bg-card">
              <table className="min-w-full divide-y divide-card-border">
                <thead className="bg-neutral-100/50 dark:bg-neutral-900/50 text-muted uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th scope="col" className="py-4 pl-4 pr-3 text-left sm:pl-6">
                      Producto
                    </th>
                    <th scope="col" className="px-3 py-4 text-left border-l border-card-border/50">
                      Categoría
                    </th>
                    <th scope="col" className="px-3 py-4 text-left border-l border-card-border/50">
                      Variante
                    </th>
                    <th scope="col" className="px-3 py-4 text-left border-l border-card-border/50">
                      Stock
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Detalle</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {filteredStock.map((item) => (
                    <tr
                      key={item.variantId}
                      className="hover:bg-neutral-100/50 dark:hover:bg-neutral-900/40 transition-colors group"
                    >
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-foreground sm:pl-6">
                        <div className="flex items-center gap-3">
                          <Image
                            src={item.productData?.imageUrl || defaultProductImage}
                            alt={item.productData?.name || "Producto"}
                            width={40}
                            height={40}
                            className="h-10 w-10 rounded-xl object-cover border border-card-border shadow-sm"
                          />
                          {item.productData?.name || "Desconocido"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted">
                        <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ring-neutral-500/20 bg-neutral-50 dark:bg-neutral-800/50">
                          {item.productData?.category || "Sin categoría"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-muted">
                        <span className="font-semibold text-foreground/80">
                          {item.variantData?.sku || "N/A"}
                        </span>
                        <div className="text-xs mt-0.5 text-muted/60">
                          Color: {item.variantData?.color || "-"} | Talla:{" "}
                          {item.variantData?.size || "-"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold border ${getStockStatusClass(item.stock)}`}
                        >
                          {item.stock} unidades
                        </span>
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

                  {filteredStock.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-neutral-500">
                        No se encontraron resultados con los filtros actuales.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

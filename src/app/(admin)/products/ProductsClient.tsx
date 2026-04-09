"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import ProductFilters, { FilterState } from "./ProductFilters";
import { ProductWithDetails } from "@/core/domain/entities/Product";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import {
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";

interface ProductsClientProps {
  products: ProductWithDetails[];
  stock: { variantId: string; stock: number }[];
}

const calculateTotalStock = (product: ProductWithDetails, stockMap: Map<string, number>) => {
  return product.variants.reduce((acc, v) => acc + (stockMap.get(v.id) || 0), 0);
};

export default function ProductsClient({ products: initialProducts, stock }: ProductsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [filters, setFilters] = useState<FilterState>({
    search: searchParams.get("q") || "",
    category: searchParams.get("category") || "",
    color: searchParams.get("color") || "",
    status: (searchParams.get("status") as FilterState["status"]) || "all",
    stock: (searchParams.get("stock") as FilterState["stock"]) || "all",
    sortBy: (searchParams.get("sort") as FilterState["sortBy"]) || "recent",
  });
  const [currentPage, setCurrentPage] = useState(Number(searchParams.get("page")) || 1);
  const itemsPerPage = 10;

  const stockMap = useMemo(() => {
    return new Map(stock.map((s) => [s.variantId, s.stock]));
  }, [stock]);

  // Sync state to URL
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set("q", filters.search);
    if (filters.category) params.set("category", filters.category);
    if (filters.color) params.set("color", filters.color);
    if (filters.status !== "all") params.set("status", filters.status);
    if (filters.stock !== "all") params.set("stock", filters.stock);
    if (filters.sortBy !== "recent") params.set("sort", filters.sortBy);
    if (currentPage > 1) params.set("page", currentPage.toString());

    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;

    router.replace(url, { scroll: false });
  }, [filters, currentPage, pathname, router]);

  const handleSetFilters = (newVal: FilterState) => {
    setFilters(newVal);
    setCurrentPage(1);
  };

  // Extract unique categories and colors for filters
  const categories = useMemo(() => {
    const cats = new Set(initialProducts.map((p) => p.category).filter(Boolean));
    return Array.from(cats) as string[];
  }, [initialProducts]);

  const colors = useMemo(() => {
    const cols = new Set<string>();
    initialProducts.forEach((p) => {
      p.variants.forEach((v) => {
        if (v.color) cols.add(v.color);
      });
    });
    return Array.from(cols);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let result = [...initialProducts];

    // Search
    if (filters.search) {
      const query = filters.search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(query)),
      );
    }

    // Category
    if (filters.category) {
      result = result.filter((p) => p.category === filters.category);
    }

    // Color
    if (filters.color) {
      result = result.filter((p) => p.variants.some((v) => v.color === filters.color));
    }

    // Status
    if (filters.status !== "all") {
      result = result.filter((p) => p.active === (filters.status === "active"));
    }

    // Stock Level
    if (filters.stock !== "all") {
      result = result.filter((p) => {
        const productStock = calculateTotalStock(p, stockMap);

        if (filters.stock === "out") return productStock === 0;
        if (filters.stock === "low") return productStock > 0 && productStock <= 10;
        return true;
      });
    }

    // Sort
    result.sort((a, b) => {
      if (filters.sortBy === "name") return a.name.localeCompare(b.name);
      if (filters.sortBy === "price-asc") {
        const priceA = a.variants[0]?.price || 0;
        const priceB = b.variants[0]?.price || 0;
        return priceA - priceB;
      }
      if (filters.sortBy === "price-desc") {
        const priceA = a.variants[0]?.price || 0;
        const priceB = b.variants[0]?.price || 0;
        return priceB - priceA;
      }
      // Default: recent (by createdAt)
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    return result;
  }, [initialProducts, filters, stockMap]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <div className="space-y-2">
      <ProductFilters
        filters={filters}
        setFilters={handleSetFilters}
        categories={categories}
        colors={colors}
      />

      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-2xl border border-card-border bg-card">
              <table className="min-w-full divide-y divide-card-border">
                <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-muted uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th scope="col" className="py-4 pl-4 pr-3 text-left sm:pl-6">
                      Producto
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Categoría
                    </th>
                    <th scope="col" className="px-3 py-4 text-left border-l border-card-border/50">
                      Variantes
                    </th>
                    <th scope="col" className="px-3 py-4 text-left border-l border-card-border/50">
                      Estado
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {paginatedProducts.map((product) => (
                    <tr
                      key={product.id}
                      onClick={() => router.push(`/products/${product.id}/detail`)}
                      className="hover:bg-neutral-100/50 dark:hover:bg-neutral-900/40 transition-colors group cursor-pointer"
                    >
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 flex-shrink-0 animate-in zoom-in-90 duration-300">
                            {product.images?.length > 0 ? (
                              <Image
                                src={product.images[0].url}
                                alt={product.name}
                                width={48}
                                height={48}
                                className="h-full w-full rounded-xl object-cover border border-card-border shadow-sm"
                              />
                            ) : (
                              <div className="h-full w-full rounded-xl bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center border border-card-border">
                                <Image
                                  src={defaultProductImage}
                                  alt="Sin imagen"
                                  width={32}
                                  height={32}
                                  className="opacity-40 grayscale"
                                />
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground group-hover:text-foreground transition-colors">
                              {product.name}
                            </span>
                            <span className="text-xs text-muted">
                              {product.variants[0]?.sku || "Sin SKU"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <span className="px-2.5 py-1 bg-neutral-100 dark:bg-neutral-900 text-foreground rounded-full text-[11px] font-medium border border-card-border">
                          {product.category || "General"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm border-l border-card-border/30">
                        <div className="flex flex-col">
                          {product.variants.length > 0 ? (
                            <>
                              <span className="text-foreground font-medium">
                                {product.variants.length}{" "}
                                <span className="text-muted font-normal">variantes</span>
                              </span>
                              <span className="text-[10px] text-muted">
                                Stock total: {calculateTotalStock(product, stockMap)}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted italic">Sin variantes</span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm border-l border-card-border/30">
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
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/products/${product.id}/detail`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-muted hover:text-foreground transition-colors p-2 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg inline-block"
                            title="Ver Detalles"
                          >
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                          </Link>
                          <Link
                            href={`/products/${product.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-muted hover:text-foreground transition-colors p-2 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg inline-block"
                            title="Editar"
                          >
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-16 w-16 bg-neutral-100/50 dark:bg-neutral-900/50 rounded-full flex items-center justify-center border border-card-border">
                            <MagnifyingGlassIcon className="h-8 w-8 text-muted" />
                          </div>
                          <p className="text-sm font-medium text-muted">
                            No encontramos productos que coincidan con tus filtros.
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setFilters({
                                search: "",
                                category: "",
                                color: "",
                                status: "all",
                                stock: "all",
                                sortBy: "recent",
                              })
                            }
                            className="text-xs font-bold text-foreground"
                          >
                            Ver todos los productos
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border border-t-0 border-card-border bg-card mt-2 px-4 py-3 sm:px-6 sm:rounded-b-2xl shadow-sm">
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-end">
                  <div className="mr-6">
                    <p className="text-sm text-muted uppercase tracking-tighter font-medium">
                      Mostrando{" "}
                      <span className="font-black text-foreground">
                        {(currentPage - 1) * itemsPerPage + 1}
                      </span>{" "}
                      a{" "}
                      <span className="font-black text-foreground">
                        {Math.min(currentPage * itemsPerPage, filteredProducts.length)}
                      </span>{" "}
                      de{" "}
                      <span className="font-black text-foreground">{filteredProducts.length}</span>{" "}
                      productos
                    </p>
                  </div>
                  <div>
                    <nav
                      className="isolate inline-flex -space-x-px rounded-xl shadow-sm"
                      aria-label="Pagination"
                    >
                      <button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="relative inline-flex items-center rounded-l-xl px-2 py-2 text-muted ring-1 ring-inset ring-card-border hover:bg-neutral-50 dark:hover:bg-neutral-800 focus:z-20 disabled:opacity-50 transition-colors"
                      >
                        <span className="sr-only">Anterior</span>
                        <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
                      </button>

                      {[...Array(totalPages)].map((_, i) => {
                        if (
                          i === 0 ||
                          i === totalPages - 1 ||
                          (i >= currentPage - 2 && i <= currentPage)
                        ) {
                          return (
                            <button
                              key={i + 1}
                              onClick={() => setCurrentPage(i + 1)}
                              className={`relative inline-flex items-center px-4 py-2 text-sm font-bold ring-1 ring-inset ring-card-border focus:z-20 transition-colors ${
                                currentPage === i + 1
                                  ? "z-10 bg-foreground text-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                                  : "text-muted hover:bg-neutral-50 dark:hover:bg-neutral-800"
                              }`}
                            >
                              {i + 1}
                            </button>
                          );
                        }

                        if (i === 1 && currentPage > 3) {
                          return (
                            <span
                              key="ellipsis-1"
                              className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-muted ring-1 ring-inset ring-card-border"
                            >
                              ...
                            </span>
                          );
                        }
                        if (i === totalPages - 2 && currentPage < totalPages - 2) {
                          return (
                            <span
                              key="ellipsis-2"
                              className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-muted ring-1 ring-inset ring-card-border"
                            >
                              ...
                            </span>
                          );
                        }

                        return null;
                      })}

                      <button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="relative inline-flex items-center rounded-r-xl px-2 py-2 text-muted ring-1 ring-inset ring-card-border hover:bg-neutral-50 dark:hover:bg-neutral-800 focus:z-20 disabled:opacity-50 transition-colors"
                      >
                        <span className="sr-only">Siguiente</span>
                        <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

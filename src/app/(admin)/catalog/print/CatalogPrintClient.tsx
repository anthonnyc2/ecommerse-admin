"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Image from "next/image";
import { PublicProductWithDetails } from "@/core/domain/entities/Product";
import { PrinterIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import brandLogo from "@/assets/imgs/rb_logo.svg";

interface CatalogPrintClientProps {
  products: PublicProductWithDetails[];
  total: number;
  filters: {
    categories: string[];
    colors: string[];
    sizes: string[];
  };
  currentFilters: {
    category: string;
    color: string;
    size: string;
  };
}

export default function CatalogPrintClient({
  products,
  total,
  filters,
  currentFilters,
}: CatalogPrintClientProps) {
  const router = useRouter();
  const [category, setCategory] = useState(currentFilters.category);
  const [color, setColor] = useState(currentFilters.color);
  const [size, setSize] = useState(currentFilters.size);

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (color) params.set("color", color);
    if (size) params.set("size", size);
    const qs = params.toString();
    router.push(`/catalog/print${qs ? `?${qs}` : ""}`);
  };

  const clearFilters = () => {
    setCategory("");
    setColor("");
    setSize("");
    router.push("/catalog/print");
  };

  const handlePrint = () => {
    window.print();
  };

  // Build subtitle for the print header
  const activeFilters: string[] = [];
  if (currentFilters.category) activeFilters.push(currentFilters.category);
  if (currentFilters.size) activeFilters.push(`Talla ${currentFilters.size}`);
  if (currentFilters.color) activeFilters.push(currentFilters.color);

  const selectClass =
    "block w-full rounded-xl border border-card-border bg-card py-2.5 px-3 text-foreground focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all";

  return (
    <div className="catalog-print-page">
      {/* ── Controls (Hidden when printing) ── */}
      <div className="print:hidden space-y-6">
        <Breadcrumbs
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Catálogo PDF" },
          ]}
        />

        <div className="sm:flex sm:items-center sm:justify-between px-1">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Catálogo PDF
            </h1>
            <p className="mt-1 text-sm text-muted">
              Filtra tus productos y genera un catálogo listo para imprimir o
              guardar como PDF.
            </p>
          </div>
          <button
            onClick={handlePrint}
            disabled={products.length === 0}
            className="mt-4 sm:mt-0 inline-flex items-center gap-2 rounded-2xl bg-foreground text-background px-6 py-3 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
          >
            <PrinterIcon className="h-5 w-5" />
            Imprimir / Guardar PDF
          </button>
        </div>

        {/* Filters bar */}
        <div className="bg-card px-4 py-5 shadow-sm sm:rounded-2xl sm:p-6 border border-card-border animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={selectClass}
              >
                <option value="">Todas</option>
                {filters.categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                Color
              </label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className={selectClass}
              >
                <option value="">Todos</option>
                {filters.colors.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                Talla
              </label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className={selectClass}
              >
                <option value="">Todas</option>
                {filters.sizes.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                onClick={applyFilters}
                className="flex-1 rounded-xl bg-foreground text-background px-4 py-2.5 text-[10px] font-black uppercase tracking-widest shadow-md hover:opacity-90 transition-all active:scale-95"
              >
                Aplicar
              </button>
              <button
                onClick={clearFilters}
                className="rounded-xl bg-neutral-100 dark:bg-neutral-900 px-4 py-2.5 text-[10px] font-black uppercase tracking-widest text-foreground border border-card-border hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all active:scale-95"
              >
                Limpiar
              </button>
            </div>
          </div>

          <p className="mt-4 text-xs text-muted ml-1">
            Mostrando{" "}
            <span className="font-bold text-foreground">{products.length}</span>{" "}
            de <span className="font-bold text-foreground">{total}</span>{" "}
            productos
          </p>
        </div>
      </div>

      {/* ── Products List (Magazine Layout) ── */}
      {products.length === 0 ? (
        <div className="print:hidden text-center py-16">
          <PrinterIcon className="mx-auto h-12 w-12 text-muted/30" />
          <h3 className="mt-4 text-sm font-bold text-foreground">
            No hay productos para mostrar
          </h3>
          <p className="mt-1 text-sm text-muted">
            Intenta ajustar los filtros para encontrar resultados.
          </p>
        </div>
      ) : (
        <div className="mt-6 print:mt-0 space-y-4 print:space-y-3">
          {products.map((product) => (
            <CatalogProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Magazine-Style Product Card ── */
function CatalogProductCard({
  product,
}: {
  product: PublicProductWithDetails;
}) {
  const images = product.images.sort((a, b) => a.position - b.position);
  const mainImage = images.length > 0 ? images[0].url : null;
  const secondImage = images.length > 1 ? images[1].url : null;

  // Get min price and compare at price
  const prices = product.variants.map((v) => v.price);
  const minPrice = Math.min(...prices);
  const compareAtPrices = product.variants
    .map((v) => v.compareAtPrice)
    .filter((p): p is number => p !== null && p > minPrice);
  const maxCompareAt =
    compareAtPrices.length > 0 ? Math.max(...compareAtPrices) : null;

  // Get unique sizes and colors
  const uniqueSizes = [
    ...new Set(product.variants.map((v) => v.size).filter(Boolean)),
  ] as string[];
  const uniqueColors = [
    ...new Set(product.variants.map((v) => v.color).filter(Boolean)),
  ] as string[];

  return (
    <div className="catalog-card border border-card-border print:border-gray-200 rounded-xl print:rounded-lg overflow-hidden bg-card print:bg-white break-inside-avoid">
      <div className="grid grid-cols-[3fr_2fr] print:grid-cols-[3fr_2fr]">
        {/* Left: Main Image */}
        <div className="relative aspect-[3/4] print:aspect-[4/5] bg-neutral-100 print:bg-gray-50 row-span-2">
          {mainImage ? (
            <Image
              src={mainImage}
              alt={product.name}
              fill
              className="object-cover"
              sizes="50vw"
            />
          ) : (
            <Image
              src={defaultProductImage}
              alt={product.name}
              fill
              className="object-cover opacity-20"
            />
          )}
        </div>

        {/* Right Top: Product Details (compact) */}
        <div className="flex flex-col items-center justify-center p-3 print:p-2.5 text-center space-y-1.5 print:space-y-1 bg-white dark:bg-neutral-950 print:bg-white">
          {/* Brand Logo */}
          <Image
            src={brandLogo}
            alt="Raquel Boutique"
            width={100}
            height={60}
            className="print:w-[80px] opacity-80 print:opacity-100 mb-2"
          />

          {/* Product Name */}
          <h3 className="text-sm print:text-[11px] font-medium italic text-foreground print:text-black leading-tight">
            {product.name}
          </h3>

          {/* Price */}
          <div className="flex flex-col items-center">
            {maxCompareAt && (
              <span className="text-[10px] print:text-[9px] text-muted print:text-gray-400 line-through">
                Bs. {maxCompareAt.toFixed(0)}
              </span>
            )}
            <span className="text-lg print:text-base font-black text-foreground print:text-black">
              Bs. {minPrice.toFixed(0)}
            </span>
          </div>

          {/* Sizes */}
          {uniqueSizes.length > 0 && (
            <p className="text-xs print:text-[10px] text-muted print:text-gray-600 font-medium">
              Talla {uniqueSizes.join(" y ")}
            </p>
          )}

          {/* Colors */}
          {uniqueColors.length > 0 && (
            <p className="text-xs print:text-[10px] text-muted print:text-gray-600 font-medium capitalize">
              Colores disponibles: {uniqueColors.join(", ")}
            </p>
          )}
        </div>

        {/* Right Bottom: Second Image (larger) */}
        <div className="relative aspect-[4/3] bg-neutral-100 print:bg-gray-50">
          {secondImage ? (
            <Image
              src={secondImage}
              alt={`${product.name} - vista 2`}
              fill
              className="object-contain"
              sizes="25vw"
            />
          ) : mainImage ? (
            <Image
              src={mainImage}
              alt={product.name}
              fill
              className="object-contain scale-x-[-1]"
              sizes="25vw"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-muted/30 text-xs">Sin imagen</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

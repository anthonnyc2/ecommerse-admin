"use client";

import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import Image from "next/image";
import { PublicProductWithDetails } from "@/core/domain/entities/Product";
import { PrinterIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import defaultProductImage from "@/assets/imgs/default-product-image.png";
import brandLogo from "@/assets/imgs/rb_logo.svg";

interface CatalogPrintClientProps {
  products: PublicProductWithDetails[];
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
    const url = qs ? `/catalog/print?${qs}` : "/catalog/print";
    router.push(url);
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

  // Flatten products into color variants
  const colorVariants = useMemo(() => {
    const flattened: { product: PublicProductWithDetails; color: string | null }[] = [];

    products.forEach((product) => {
      const colors = [...new Set(product.variants.map((v) => v.color).filter(Boolean))] as string[];

      if (colors.length === 0) {
        flattened.push({ product, color: null });
      } else {
        colors.forEach((c) => {
          flattened.push({ product, color: c });
        });
      }
    });

    return flattened;
  }, [products]);

  // Group variants into pages (2 items per page)
  const pages = useMemo(() => {
    const p: { product: PublicProductWithDetails; color: string | null }[][] = [];
    for (let i = 0; i < colorVariants.length; i += 2) {
      p.push(colorVariants.slice(i, i + 2));
    }
    return p;
  }, [colorVariants]);

  const selectClass =
    "block w-full rounded-xl border border-card-border bg-card py-2.5 px-3 text-foreground focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all";

  return (
    <div className="catalog-print-page">
      {/* ── Controls (Hidden when printing) ── */}
      <div className="print:hidden space-y-6">
        <Breadcrumbs
          items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Catálogo PDF" }]}
        />

        <div className="sm:flex sm:items-center sm:justify-between px-1">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Catálogo PDF</h1>
            <p className="mt-1 text-sm text-muted">
              Filtra tus productos y genera un catálogo listo para imprimir o guardar como PDF.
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
            Encontrados <span className="font-bold text-foreground">{products.length}</span>{" "}
            productos (<span className="font-bold text-foreground">{colorVariants.length}</span>{" "}
            variantes de color)
          </p>
        </div>
      </div>

      {/* ── Products List (Magazine Layout Grouped by Page) ── */}
      {products.length === 0 ? (
        <div className="print:hidden text-center py-24 bg-card/30 rounded-3xl border border-dashed border-card-border mt-6">
          <PrinterIcon className="mx-auto h-16 w-16 text-muted/20" />
          <h3 className="mt-6 text-lg font-bold text-foreground">Listo para generar tu catálogo</h3>
          <p className="mt-2 text-sm text-muted max-w-xs mx-auto">
            Selecciona una categoría, color o talla arriba y haz clic en <strong>Aplicar</strong>{" "}
            para ver los productos.
          </p>
        </div>
      ) : (
        <div className="mt-6 print:mt-0 space-y-4 print:space-y-0">
          {pages.map((pageItems, pageIdx) => (
            <div key={pageIdx} className="print:break-after-page print:page-break-after-always">
              {pageItems.map((item, idx) => {
                const globalIndex = pageIdx * 2 + idx + 1;
                return (
                  <div key={`${item.product.id}-${item.color || idx}`} className="print:mt-0">
                    <CatalogProductCard
                      index={globalIndex}
                      product={item.product}
                      targetColor={item.color}
                      isPageStart={idx === 0 && pageIdx !== 0}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Magazine-Style Product Card ── */
function CatalogProductCard({
  index,
  product,
  targetColor,
  isPageStart,
}: {
  index: number;
  product: PublicProductWithDetails;
  targetColor: string | null;
  isPageStart?: boolean;
}) {
  // Filter images by color if targetColor is provided
  const imagesForColor = targetColor
    ? product.images
        .filter((img) => img.color === targetColor)
        .sort((a, b) => a.position - b.position)
    : product.images.sort((a, b) => a.position - b.position);

  let mainImage = null;
  if (imagesForColor.length > 0) mainImage = imagesForColor[0].url;
  else if (product.images.length > 0) mainImage = product.images[0].url;

  let secondImage = null;
  if (imagesForColor.length > 1) secondImage = imagesForColor[1].url;
  else if (product.images.length > 1) secondImage = product.images[1].url;

  // Get min price and compare at price for the target color or product
  const targetVariants = targetColor
    ? product.variants.filter((v) => v.color === targetColor)
    : product.variants;

  const prices = targetVariants.map((v) => v.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const compareAtPrices = targetVariants
    .map((v) => v.compareAtPrice)
    .filter((p): p is number => p !== null && p > minPrice);
  const maxCompareAt = compareAtPrices.length > 0 ? Math.max(...compareAtPrices) : null;

  // Get unique sizes for the target color
  const uniqueSizes = [...new Set(targetVariants.map((v) => v.size).filter(Boolean))] as string[];

  const renderSecondImage = () => {
    if (secondImage) {
      return (
        <Image
          src={secondImage}
          alt={`${product.name} - vista 2`}
          fill
          className="object-contain"
          sizes="25vw"
        />
      );
    }
    if (mainImage) {
      return (
        <Image
          src={mainImage}
          alt={product.name}
          fill
          className="object-contain scale-x-[-1]"
          sizes="25vw"
        />
      );
    }
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-muted/30 text-[8px]">Sin imagen</span>
      </div>
    );
  };

  return (
    <div
      className={`catalog-card border border-card-border print:border-gray-200 rounded-xl print:rounded-lg overflow-hidden bg-card print:bg-white break-inside-avoid ${isPageStart ? "print:mt-[2cm]" : ""}`}
    >
      <div className="grid grid-cols-[3fr_2fr] print:grid-cols-[3fr_2fr]">
        {/* Left: Main Image */}
        <div className="relative aspect-[3/4] print:aspect-[4/5] bg-neutral-100 print:bg-gray-50 row-span-2">
          {/* Reference Badge */}
          <div className="absolute top-4 left-3 print:top-4 print:left-2 z-10 w-8 h-8 print:w-7 print:h-7 bg-black text-white flex items-center justify-center rounded-lg text-[10px] print:text-[10px] font-black shadow-lg border border-white/20">
            {index}
          </div>

          {mainImage ? (
            <Image src={mainImage} alt={product.name} fill className="object-cover" sizes="50vw" />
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
        <div className="flex flex-col items-center justify-center p-3 print:p-1.5 text-center space-y-1.5 print:space-y-0.5 bg-white dark:bg-neutral-950 print:bg-white min-h-[100px] print:min-h-0">
          {/* Brand Logo */}
          <Image
            src={brandLogo}
            alt="Raquel Boutique"
            width={70}
            height={40}
            className="print:w-[50px] opacity-80 print:opacity-100 mb-1"
          />

          {/* Product Name */}
          <h3 className="text-sm print:text-[10px] font-medium italic text-foreground print:text-black leading-tight">
            {product.name}
          </h3>

          {/* Price */}
          <div className="flex flex-col items-center">
            {maxCompareAt && (
              <span className="text-[10px] print:text-[8px] text-muted print:text-gray-400 line-through">
                Bs. {maxCompareAt.toFixed(0)}
              </span>
            )}
            <span className="text-lg print:text-sm font-black text-foreground print:text-black">
              Bs. {minPrice.toFixed(0)}
            </span>
          </div>

          {/* Sizes */}
          {uniqueSizes.length > 0 && (
            <p className="text-xs print:text-[8px] text-muted print:text-gray-600 font-medium">
              Talla {uniqueSizes.join(" y ")}
            </p>
          )}

          {/* Selected Color */}
          {targetColor && (
            <p className="text-xs print:text-[8px] text-muted print:text-gray-600 font-medium capitalize">
              Color: {targetColor}
            </p>
          )}

          {/* WhatsApp Command */}
          {(() => {
            const colorText = targetColor ? ` en color ${targetColor}` : "";
            const waText = encodeURIComponent(
              `Hola! Quería consultar disponibilidad del producto #${index}: ${product.name}${colorText}`,
            );
            const waUrl = `https://wa.me/59165864255?text=${waText}`;
            return (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 print:mt-1 inline-flex items-center gap-1 px-2.5 py-1 bg-[#25D366] text-white rounded-full text-[9px] print:text-[7px] font-black uppercase tracking-wider hover:opacity-90 transition-all shadow-sm print:shadow-none no-underline"
              >
                <svg className="w-2.5 h-2.5 print:w-2 print:h-2 fill-current" viewBox="0 0 24 24">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.246 2.248 3.484 5.232 3.484 8.412 0 6.556-5.338 11.892-11.893 11.892-1.997 0-3.951-.5-5.688-1.448l-6.309 1.656zm6.224-3.669c1.524.905 3.307 1.381 5.122 1.382 5.463 0 9.904-4.442 9.906-9.905 1-2.651-.032-5.147-1.907-7.022-1.875-1.875-4.37-2.907-7.021-2.908-5.463 0-9.905 4.443-9.907 9.905 0 2.129.617 4.148 1.785 5.892l-.398 1.455.42.111zm11.516-7.792c-.314-.158-1.854-.915-2.142-1.018-.289-.105-.499-.158-.709.158-.209.315-.813 1.018-.996 1.227-.183.21-.366.237-.679.081-.313-.158-1.324-.488-2.522-1.556-.931-.83-1.559-1.856-1.742-2.172-.183-.315-.02-.486.137-.643.141-.141.314-.366.471-.551.157-.185.209-.315.314-.526.105-.211.052-.395-.026-.552-.079-.158-.709-1.708-.971-2.339-.255-.615-.515-.531-.709-.541-.183-.009-.393-.011-.603-.011s-.551.079-.839.395c-.289.315-1.102 1.078-1.102 2.628s1.128 3.05 1.285 3.26c.157.21 2.219 3.389 5.375 4.752.751.325 1.336.518 1.792.663.753.239 1.438.205 1.979.124.603-.092 1.854-.757 2.116-1.493.263-.735.263-1.366.183-1.493-.079-.125-.289-.209-.603-.367z" />
                </svg>
                Comprar
              </a>
            );
          })()}
        </div>

        {/* Right Bottom: Second Image (larger) */}
        <div className="relative aspect-[1/1] print:aspect-square bg-neutral-100 print:bg-gray-50">
          {renderSecondImage()}
        </div>
      </div>
    </div>
  );
}

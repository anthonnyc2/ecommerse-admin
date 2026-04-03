"use client";

import { useState, useActionState } from "react";
import { createProductAction } from "./actions";
import Link from "next/link";
import { Category } from "@/core/domain/entities/Product";
import ColorSelect from "@/components/ColorSelect";
import CategorySelect from "@/components/CategorySelect";
import SizeSelect from "@/components/SizeSelect";
import ImageUpload, { ImageMetadata } from "@/components/ImageUpload";
import { generateProductCode, formatSKU } from "@/lib/sku";
import Breadcrumbs from "@/components/Breadcrumbs";

interface NewProductClientProps {
  action?: (
    prevState: { error?: string } | null,
    formData: FormData,
  ) => Promise<{ error?: string } | null>;
}

export default function NewProductClient({ action = createProductAction }: NewProductClientProps) {
  const [state, formAction, pending] = useActionState(action, null as { error?: string } | null);

  const [productCode] = useState(() => generateProductCode());
  const [category, setCategory] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categoryCode, setCategoryCode] = useState("");
  const [variants, setVariants] = useState([
    {
      id: 1,
      sku: "",
      price: "",
      size: "",
      color: "",
      colorId: "",
      costEur: "",
      shippingEur: "",
      exchangeRate: "",
      costPriceBs: "",
    },
  ]);
  const [images, setImages] = useState<ImageMetadata[]>([]);

  const updateVariant = (id: number, updates: Record<string, string>) => {
    setVariants((prev) =>
      prev.map((v) => {
        if (v.id === id) {
          const updated = { ...v, ...updates };
          // If any SKU-related field changed, re-format the SKU
          if ("color" in updates || "size" in updates || "category" in updates) {
            updated.sku = formatSKU(
              categoryCode || category.substring(0, 3).toUpperCase(),
              productCode,
              updated.color,
              updated.size,
            );
          }
          return updated;
        }
        return v;
      }),
    );
  };

  const addVariant = () => {
    setVariants([
      ...variants,
      {
        id: Date.now(),
        sku: "",
        price: "",
        size: "",
        color: "",
        colorId: "",
        costEur: "",
        shippingEur: "",
        exchangeRate: "",
        costPriceBs: "",
      },
    ]);
  };

  const removeVariant = (id: number) => {
    if (variants.length > 1) {
      setVariants(variants.filter((v) => v.id !== id));
    }
  };

  const handleCategoryChange = (cat: Category | null) => {
    const val = cat?.name || "";
    const id = cat?.id || "";
    const code = cat?.code || val.substring(0, 3).toUpperCase();
    setCategory(val);
    setCategoryId(id);
    setCategoryCode(code);
    setVariants((prev) =>
      prev.map((v) => ({
        ...v,
        sku: formatSKU(code, productCode, v.color, v.size),
      })),
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Listado de Productos", href: "/products" },
          { label: "Registro de Nuevo Producto" },
        ]}
      />
      <div className="sm:flex sm:items-center sm:justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Registro de Nuevo Producto
          </h1>
          <p className="mt-1 text-sm text-muted">
            Ingresa los detalles básicos para crear un nuevo producto en el catálogo.
          </p>
        </div>
      </div>

      <div className="bg-card px-4 py-5 shadow-sm sm:rounded-2xl sm:p-8 border border-card-border animate-in fade-in slide-in-from-bottom-2 duration-500">
        <form action={formAction} className="space-y-8" aria-label="product-form">
          {state?.error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-4 border border-red-100 dark:border-red-900/50">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-bold text-red-800 dark:text-red-400 uppercase tracking-widest text-[10px]">
                    Error al guardar
                  </h3>
                  <div className="mt-1 text-sm text-red-700 dark:text-red-300">
                    <p>{state.error}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
            <div className="sm:col-span-4">
              <label
                htmlFor="name"
                className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
              >
                Nombre del Producto *
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  name="name"
                  id="name"
                  required
                  className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="category"
                className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
              >
                Categoría *
              </label>
              <div className="mt-1">
                <CategorySelect
                  id="category"
                  value={categoryId || category}
                  onSelect={handleCategoryChange}
                  required
                />
                <input type="hidden" name="category" value={category} />
                <input type="hidden" name="categoryId" value={categoryId} />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="brand"
                className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
              >
                Marca
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  name="brand"
                  id="brand"
                  className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all"
                />
              </div>
            </div>

            <div className="col-span-full">
              <label
                htmlFor="description"
                className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
              >
                Descripción
              </label>
              <div className="mt-1">
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all resize-none"
                />
              </div>
            </div>

            <div className="sm:col-span-6 relative flex items-start">
              <div className="flex h-6 items-center">
                <input
                  id="active"
                  name="active"
                  type="checkbox"
                  value="true"
                  defaultChecked
                  className="h-4 w-4 rounded border-card-border bg-card text-foreground focus:ring-foreground"
                />
              </div>
              <div className="ml-3 text-sm leading-6">
                <label htmlFor="active" className="font-bold text-foreground">
                  Producto Activo
                </label>
                <p className="text-muted text-[11px]">
                  El producto será visible en el catálogo de inmediato.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-card-border/50 pt-8">
            <div className="md:flex md:items-center md:justify-between mb-6">
              <h2 className="text-sm font-black uppercase tracking-widest text-muted">
                Configuración de Variantes
              </h2>
              <button
                type="button"
                onClick={addVariant}
                className="mt-4 md:mt-0 inline-flex items-center gap-x-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-900 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-foreground shadow-sm border border-card-border hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all active:scale-95"
              >
                + Agregar Variante
              </button>
            </div>

            <div className="space-y-4">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="bg-neutral-100/50 dark:bg-neutral-900/40 p-6 rounded-2xl border border-card-border grid grid-cols-1 gap-6 sm:grid-cols-12 relative group animate-in slide-in-from-left-2 duration-300"
                >
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVariant(variant.id)}
                      className="absolute top-2 right-2 text-neutral-400 hover:text-red-500"
                    >
                      <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                    </button>
                  )}

                  <div className="sm:col-span-4">
                    <label
                      htmlFor={`sku-${variant.id}`}
                      className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                    >
                      SKU *
                    </label>
                    <input
                      readOnly
                      type="text"
                      id={`sku-${variant.id}`}
                      name="variant_sku"
                      value={variant.sku}
                      onChange={(e) => updateVariant(variant.id, { sku: e.target.value })}
                      required
                      className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`size-${variant.id}`}
                      className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                    >
                      Talla
                    </label>
                    <SizeSelect
                      id={`size-${variant.id}`}
                      name="variant_size"
                      value={variant.size}
                      onChange={(val) => updateVariant(variant.id, { size: val })}
                      required
                    />
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1">
                      Color *
                    </label>
                    <ColorSelect
                      value={variant.colorId || variant.color}
                      onSelect={(clr) =>
                        updateVariant(variant.id, {
                          color: clr?.name.toUpperCase() || "",
                          colorId: clr?.id || "",
                        })
                      }
                      required
                    />
                    <input type="hidden" name="variant_color" value={variant.color} />
                    <input type="hidden" name="variant_color_id" value={variant.colorId} />
                  </div>
                  <div className="sm:col-span-6">
                    <label
                      htmlFor={`price-${variant.id}`}
                      className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                    >
                      Precio de Venta *
                    </label>
                    <input
                      type="number"
                      id={`price-${variant.id}`}
                      min={1}
                      name="variant_price"
                      required
                      placeholder="Bs. 0.00"
                      className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-black transition-all"
                    />
                  </div>

                  <div className="sm:col-span-6">
                    <label
                      htmlFor={`compare-price-${variant.id}`}
                      className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
                    >
                      Precio Original
                    </label>
                    <input
                      type="number"
                      id={`compare-price-${variant.id}`}
                      min={0}
                      step="0.01"
                      name="variant_compare_at_price"
                      placeholder="Bs. 0.00 (tachado)"
                      className="block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all"
                    />
                  </div>

                  {/* Calculator Section */}
                  <div className="sm:col-span-12 mt-4 pt-6 border-t border-card-border/30">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="bg-amber-100 dark:bg-amber-950/30 p-1 rounded-lg">
                        <svg
                          className="w-4 h-4 text-amber-600"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-muted">
                        Calculadora Tasa de Cambio (Euros)
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-neutral-50 dark:bg-neutral-900/40 p-5 rounded-xl border border-card-border/50">
                      <div>
                        <label
                          htmlFor={`cost-eur-${variant.id}`}
                          className="block text-[9px] font-bold uppercase text-muted/80 mb-1.5 ml-1"
                        >
                          Costo en proveedor(€)
                        </label>
                        <input
                          type="number"
                          id={`cost-eur-${variant.id}`}
                          step="0.01"
                          name="variant_cost_eur"
                          value={variant.costEur}
                          onChange={(e) => {
                            const val = e.target.value;
                            const eur = Number(val) || 0;
                            const ship = Number(variant.shippingEur) || 0;
                            const rate = Number(variant.exchangeRate) || 0;
                            const totalBs = (eur + ship) * rate;
                            updateVariant(variant.id, {
                              costEur: val,
                              costPriceBs: totalBs ? totalBs.toFixed(2) : "",
                            });
                          }}
                          placeholder="0.00"
                          className="block w-full rounded-lg border border-card-border/60 bg-card py-2 px-3 text-xs text-foreground focus:ring-1 focus:ring-foreground transition-all"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`ship-eur-${variant.id}`}
                          className="block text-[9px] font-bold uppercase text-muted/80 mb-1.5 ml-1"
                        >
                          Envío (€)
                        </label>
                        <input
                          type="number"
                          id={`ship-eur-${variant.id}`}
                          step="0.01"
                          name="variant_shipping_eur"
                          value={variant.shippingEur}
                          onChange={(e) => {
                            const val = e.target.value;
                            const eur = Number(variant.costEur) || 0;
                            const ship = Number(val) || 0;
                            const rate = Number(variant.exchangeRate) || 0;
                            const totalBs = (eur + ship) * rate;
                            updateVariant(variant.id, {
                              shippingEur: val,
                              costPriceBs: totalBs ? totalBs.toFixed(2) : "",
                            });
                          }}
                          placeholder="0.00"
                          className="block w-full rounded-lg border border-card-border/60 bg-card py-2 px-3 text-xs text-foreground focus:ring-1 focus:ring-foreground transition-all"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`rate-eur-${variant.id}`}
                          className="block text-[9px] font-bold uppercase text-muted/80 mb-1.5 ml-1"
                        >
                          Cambio (Bs/€)
                        </label>
                        <input
                          type="number"
                          id={`rate-eur-${variant.id}`}
                          step="0.01"
                          name="variant_exchange_rate"
                          value={variant.exchangeRate}
                          onChange={(e) => {
                            const val = e.target.value;
                            const eur = Number(variant.costEur) || 0;
                            const ship = Number(variant.shippingEur) || 0;
                            const rate = Number(val) || 0;
                            const totalBs = (eur + ship) * rate;
                            updateVariant(variant.id, {
                              exchangeRate: val,
                              costPriceBs: totalBs ? totalBs.toFixed(2) : "",
                            });
                          }}
                          placeholder="7.50"
                          className="block w-full rounded-lg border border-card-border/60 bg-card py-2 px-3 text-xs text-foreground focus:ring-1 focus:ring-foreground transition-all"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`total-bs-${variant.id}`}
                          className="block text-[9px] font-bold uppercase text-amber-700 dark:text-amber-500 mb-1.5 ml-1"
                        >
                          Costo Total (Bs)
                        </label>
                        <input
                          type="number"
                          id={`total-bs-${variant.id}`}
                          name="variant_cost_price_bs"
                          value={variant.costPriceBs}
                          readOnly
                          className="block w-full rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/10 py-2 px-3 text-xs font-black text-foreground cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-card-border/50 pt-8">
            <h2 className="text-sm font-black uppercase tracking-widest text-muted mb-6">
              Galería de Imágenes
            </h2>

            <input type="hidden" name="images_json" value={JSON.stringify(images)} />

            <ImageUpload onChange={setImages} />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-card-border/50 pt-8">
            <Link
              href="/products"
              className="rounded-xl bg-neutral-100 dark:bg-neutral-900 px-6 py-3 text-sm font-bold text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all uppercase tracking-widest border border-card-border"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-foreground text-background px-8 py-3 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
            >
              {pending ? (
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                  <span>Guardando...</span>
                </div>
              ) : (
                "Crear Producto"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

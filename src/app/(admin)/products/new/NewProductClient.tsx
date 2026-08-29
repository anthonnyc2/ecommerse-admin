"use client";

import { useState, useActionState, useEffect } from "react";
import { createProductAction } from "./actions";
import { Category } from "@/core/domain/entities/Product";
import ColorSelect from "@/components/ColorSelect";
import CategorySelect from "@/components/CategorySelect";
import SizeSelect from "@/components/SizeSelect";
import ImageUpload, { ImageMetadata } from "@/components/ImageUpload";
import { generateProductCode, formatSKU } from "@/lib/sku";
import Breadcrumbs from "@/components/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextArea } from "@/components/ui/TextArea";
import { XMarkIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useExchangeRatePrefill } from "@/lib/hooks/useExchangeRatePrefill";
import { RATE_DECIMALS } from "@/lib/exchange-rate-constants";

interface NewProductClientProps {
  showCost?: boolean;
  action?: (
    prevState: { error?: string } | null,
    formData: FormData,
  ) => Promise<{ error?: string } | null>;
}

export default function NewProductClient({
  showCost = true,
  action = createProductAction,
}: NewProductClientProps) {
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

  const { suggestedRate } = useExchangeRatePrefill("EUR");
  const suggestedRateFormatted =
    suggestedRate !== null ? suggestedRate.toFixed(RATE_DECIMALS) : null;

  useEffect(() => {
    if (suggestedRateFormatted === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time prefill when the async suggestion arrives, only for rows still empty
    setVariants((prev) =>
      prev.map((v) => (v.exchangeRate ? v : { ...v, exchangeRate: suggestedRateFormatted })),
    );
  }, [suggestedRateFormatted]);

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
        exchangeRate: suggestedRateFormatted ?? "",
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
            <Input
              label="Nombre del Producto *"
              type="text"
              name="name"
              id="name"
              required
              containerClassName="sm:col-span-4"
            />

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

            <Input
              label="Marca"
              type="text"
              name="brand"
              id="brand"
              containerClassName="sm:col-span-3"
            />

            <TextArea
              label="Descripción"
              id="description"
              name="description"
              rows={3}
              containerClassName="col-span-full"
            />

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
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addVariant}
                leftIcon={<PlusIcon className="h-3.5 w-3.5" />}
              >
                Agregar Variante
              </Button>
            </div>

            <div className="space-y-4">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="bg-neutral-100/50 dark:bg-neutral-900/40 p-6 rounded-2xl border border-card-border grid grid-cols-1 gap-6 sm:grid-cols-12 relative group animate-in slide-in-from-left-2 duration-300"
                >
                  {variants.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeVariant(variant.id)}
                      className="absolute top-2 right-2 text-neutral-400 hover:text-red-500 hover:bg-transparent"
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </Button>
                  )}

                  <Input
                    label="SKU *"
                    readOnly
                    type="text"
                    id={`sku-${variant.id}`}
                    name="variant_sku"
                    value={variant.sku}
                    onChange={(e) => updateVariant(variant.id, { sku: e.target.value })}
                    required
                    containerClassName="sm:col-span-4"
                  />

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
                  <Input
                    label="Precio de Venta *"
                    type="number"
                    id={`price-${variant.id}`}
                    min={1}
                    name="variant_price"
                    required
                    placeholder="Bs. 0.00"
                    containerClassName="sm:col-span-6"
                  />

                  <Input
                    label="Precio Original"
                    type="number"
                    id={`compare-price-${variant.id}`}
                    min={0}
                    step="0.01"
                    name="variant_compare_at_price"
                    placeholder="Bs. 0.00 (tachado)"
                    containerClassName="sm:col-span-6"
                  />

                  {/* Calculator Section — solo admin ve/edita costos */}
                  {showCost && (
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
                        <Input
                          label="Costo en proveedor(€)"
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
                          className="text-xs"
                          labelClassName="text-[9px] text-muted/80 mb-1.5"
                        />
                        <Input
                          label="Envío (€)"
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
                          className="text-xs"
                          labelClassName="text-[9px] text-muted/80 mb-1.5"
                        />
                        <div>
                          <Input
                            label="Cambio (Bs/€)"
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
                            className="text-xs"
                            labelClassName="text-[9px] text-muted/80 mb-1.5"
                          />
                          {suggestedRateFormatted !== null &&
                            variant.exchangeRate !== suggestedRateFormatted && (
                              <p className="mt-1 text-[9px] text-muted">
                                Sugerida: {suggestedRateFormatted}{" "}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const eur = Number(variant.costEur) || 0;
                                    const ship = Number(variant.shippingEur) || 0;
                                    const totalBs = (eur + ship) * Number(suggestedRateFormatted);
                                    updateVariant(variant.id, {
                                      exchangeRate: suggestedRateFormatted,
                                      costPriceBs: totalBs ? totalBs.toFixed(2) : "",
                                    });
                                  }}
                                  className="underline font-bold text-foreground"
                                >
                                  Usar
                                </button>
                              </p>
                            )}
                        </div>
                        <Input
                          label="Costo Total (Bs)"
                          type="number"
                          id={`total-bs-${variant.id}`}
                          name="variant_cost_price_bs"
                          value={variant.costPriceBs}
                          readOnly
                          className="font-black text-xs cursor-not-allowed"
                          labelClassName="text-[9px] text-amber-700 dark:text-amber-500 mb-1.5"
                        />
                      </div>
                    </div>
                  )}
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
            <Button variant="secondary" className="px-8" onClick={() => window.history.back()}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={pending} className="px-10">
              Crear Producto
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

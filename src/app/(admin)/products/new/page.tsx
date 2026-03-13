"use client";

import { useState } from "react";
import { useActionState } from "react";
import { createProductAction } from "./actions";
import Link from "next/link";
import ColorSelect from "@/components/ColorSelect";
import ImageUpload, { ImageMetadata } from "@/components/ImageUpload";
import { generateProductCode, formatSKU } from "@/lib/sku";

export default function NewProductForm() {
  const [state, formAction, pending] = useActionState(
    createProductAction,
    null as { error?: string } | null,
  );
  
  const [productCode] = useState(() => generateProductCode());
  const [category, setCategory] = useState("");
  const [variants, setVariants] = useState([
    { id: 1, sku: "", price: "", size: "", color: "" },
  ]);
  const [images, setImages] = useState<ImageMetadata[]>([]);

  const updateVariant = (id: number, field: string, value: string) => {
    setVariants(
      variants.map((v) => {
        if (v.id === id) {
          const updated = { ...v, [field]: value };
          // Auto-generate SKU if it's empty or was previously auto-generated
          // For simplicity, we'll update it whenever category, color or size changes
          // unless the user manually typed something different? 
          // Let's just update it if the user isn't focused on the SKU field
          if (field === "color" || field === "size" || field === "category") {
             updated.sku = formatSKU(category, productCode, updated.color, updated.size);
          }
          return updated;
        }
        return v;
      }),
    );
  };

  // We remove the useEffect to avoid cascading renders and handle category change in its own handler

  const addVariant = () => {
    setVariants([
      ...variants,
      { id: Date.now(), sku: "", price: "", size: "", color: "" },
    ]);
  };

  const removeVariant = (id: number) => {
    if (variants.length > 1) {
      setVariants(variants.filter((v) => v.id !== id));
    }
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setVariants(prev => prev.map(v => ({
      ...v,
      sku: formatSKU(val, productCode, v.color, v.size)
    })));
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Nuevo Producto
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Ingresa los detalles básicos para crear un nuevo producto en el
            catálogo.
          </p>
        </div>
      </div>

      <div className="bg-white px-4 py-5 shadow sm:rounded-lg sm:p-6 border border-neutral-200">
        <form action={formAction} className="space-y-6">
          {state?.error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Error al guardar
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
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
                className="block text-sm font-medium leading-6 text-neutral-900"
              >
                Nombre del Producto *
              </label>
              <div className="mt-2">
                <input
                  type="text"
                  name="name"
                  id="name"
                  required
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                />
              </div>
            </div>            <div className="sm:col-span-3">
              <label
                htmlFor="category"
                className="block text-sm font-medium leading-6 text-neutral-900"
              >
                Categoría *
              </label>
              <div className="mt-2">
                <select
                  name="category"
                  id="category"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  required
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white"
                >
                  <option value="">Selecciona una categoría</option>
                  <option value="Blusas">Blusas</option>
                  <option value="Vestidos">Vestidos</option>
                  <option value="Pantalones">Pantalones</option>
                  <option value="Faldas">Faldas</option>
                  <option value="Accesorios">Accesorios</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="brand"
                className="block text-sm font-medium leading-6 text-neutral-900"
              >
                Marca
              </label>
              <div className="mt-2">
                <input
                  type="text"
                  name="brand"
                  id="brand"
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="col-span-full">
              <label
                htmlFor="description"
                className="block text-sm font-medium leading-6 text-neutral-900"
              >
                Descripción
              </label>
              <div className="mt-2">
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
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
                  className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black"
                />
              </div>
              <div className="ml-3 text-sm leading-6">
                <label
                  htmlFor="active"
                  className="font-medium text-neutral-900"
                >
                  Producto Activo
                </label>
                <p className="text-neutral-500">
                  El producto será visible en el catálogo de inmediato.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-900/10 pt-8">
            <div className="md:flex md:items-center md:justify-between mb-4">
              <h2 className="text-base font-semibold leading-7 text-neutral-900">
                Variantes
              </h2>
              <button
                type="button"
                onClick={addVariant}
                className="mt-2 md:mt-0 inline-flex items-center gap-x-1.5 rounded-md bg-white px-3 py-2 text-sm font-semibold text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 hover:bg-neutral-50"
              >
                + Agregar Variante
              </button>
            </div>

            <div className="space-y-4">
              {variants.map((variant) => (
                <div
                  key={variant.id}
                  className="bg-neutral-50 p-4 rounded-lg border border-neutral-200 grid grid-cols-1 gap-4 sm:grid-cols-12 relative"
                >
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeVariant(variant.id)}
                      className="absolute top-2 right-2 text-neutral-400 hover:text-red-500"
                    >
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                    </button>
                  )}

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-neutral-700">
                      SKU *
                    </label>
                    <input
                      type="text"
                      name="variant_sku"
                      value={variant.sku}
                      onChange={(e) => updateVariant(variant.id, "sku", e.target.value)}
                      required
                      className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-neutral-700">
                      Talla
                    </label>
                    <select
                      name="variant_size"
                      value={variant.size}
                      onChange={(e) => updateVariant(variant.id, "size", e.target.value)}
                      className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white"
                    >
                      <option value="">— Sin talla —</option>
                      <option value="S">S</option>
                      <option value="M">M</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                      <option value="UNICA">ÚNICA</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-neutral-700">
                      Color
                    </label>
                    <ColorSelect 
                      value={variant.color}
                      onChange={(val) => updateVariant(variant.id, "color", val || "")}
                    />
                    <input type="hidden" name="variant_color" value={variant.color} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-neutral-700">
                      Precio *
                    </label>
                    <input
                      type="number"
                      min={1}
                      name="variant_price"
                      required
                      className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-neutral-700">
                      Precio Original (opcional)
                      <span className="ml-1 font-normal text-neutral-400">
                        — dejar vacío si no hay rebaja
                      </span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      name="variant_compare_at_price"
                      placeholder="Ej. 100.00"
                      className="mt-1 block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-neutral-900/10 pt-8">
            <h2 className="text-base font-semibold leading-7 text-neutral-900 mb-4">
              Galería de Imágenes
            </h2>
            
            {/* Hidden field for all images data */}
            <input type="hidden" name="images_json" value={JSON.stringify(images)} />
            
            <ImageUpload onChange={setImages} />
          </div>

          <div className="flex items-center justify-end gap-x-6 border-t border-neutral-900/10 pt-6">
            <Link
              href="/products"
              className="text-sm font-semibold leading-6 text-neutral-900"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-black px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50 transition-colors"
            >
              {pending ? "Guardando..." : "Crear Producto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

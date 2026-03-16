"use client";

import { useActionState, useState } from "react";
import { updateProductAction } from "./actions";
import Link from "next/link";
import { ProductWithDetails, Category } from "@/core/domain/entities/Product";
import VariantEditRow from "./VariantEditRow";
import CategorySelect from "@/components/CategorySelect";
import ImageUpload, { ImageMetadata } from "@/components/ImageUpload";
import AddVariantForm from "./AddVariantForm";
import Breadcrumbs from "@/components/Breadcrumbs";

export default function ProductEditClient({
  product,
}: {
  product: ProductWithDetails;
}) {
  const [state, formAction, pending] = useActionState(
    updateProductAction,
    null as { error?: string } | null,
  );
  const [category, setCategory] = useState(product.category || "");
  const [categoryId, setCategoryId] = useState(product.categoryId || "");
  const [images, setImages] = useState<ImageMetadata[]>(
    product.images.map(img => ({
      url: img.url,
      color: img.color,
      colorId: img.colorId || null,
      position: img.position
    }))
  );

  const handleCategoryChange = (cat: Category | null) => {
    setCategory(cat?.name || "");
    setCategoryId(cat?.id || "");
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Listado de Productos", href: "/products" },
          { label: "Editar: " + product.name },
        ]}
      />
      <div className="sm:flex sm:items-center sm:justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Gestión de Producto
          </h1>
          <p className="mt-1 text-sm text-muted">
            Actualiza los detalles básicos de {product.name}.
          </p>
        </div>
      </div>

      {/* ── Section 1: Product details ── */}
      <div className="bg-card px-4 py-5 shadow-sm sm:rounded-2xl sm:p-8 border border-card-border animate-in fade-in slide-in-from-bottom-2 duration-500">
        <form action={formAction} className="space-y-8">
          <input type="hidden" name="id" value={product.id} />

          {state?.error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-4 border border-red-100 dark:border-red-900/50">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-bold text-red-800 dark:text-red-400 uppercase tracking-widest text-[10px]">
                    Error al actualizar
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
                  defaultValue={product.name}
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
                  defaultValue={product.brand || ""}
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
                  defaultValue={product.description || ""}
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
                  defaultChecked={product.active}
                  className="h-4 w-4 rounded border-card-border bg-card text-foreground focus:ring-foreground"
                />
              </div>
              <div className="ml-3 text-sm leading-6">
                <label
                  htmlFor="active"
                  className="font-bold text-foreground"
                >
                  Producto Activo
                </label>
                <p className="text-muted text-[11px]">
                  Si se desmarca, el producto dejará de verse en el catálogo.
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-card-border/50 pt-8 mt-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-muted mb-6">
              Galería de Imágenes
            </h2>

            {/* Hidden field for all images data */}
            <input
              type="hidden"
              name="images_json"
              value={JSON.stringify(images)}
            />
            <ImageUpload 
              initialImages={product.images.map(img => ({
                url: img.url,
                color: img.color,
                colorId: img.colorId || null,
                position: img.position
              }))} 
              onChange={setImages} 
            />

            <p className="mt-4 text-[11px] text-muted ml-1">
              {
                'Las imágenes se guardarán solo al pulsar el botón "Guardar Cambios" del producto.'
              }
            </p>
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
              className="rounded-xl bg-foreground text-background px-10 py-3 text-sm font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-30 transition-all active:scale-[0.98]"
            >
              {pending ? (
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                  <span>Guardando...</span>
                </div>
              ) : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </div>

      {/* ── Section 2: Variant editor ── */}
      <div className="bg-card px-4 py-5 shadow-sm sm:rounded-2xl sm:p-8 border border-card-border">
        <h2 className="text-sm font-black uppercase tracking-widest text-muted mb-1">
          Variantes
        </h2>
        <p className="text-[11px] text-muted mb-6">
          Cada fila se guarda de forma independiente. Deja &quot;Precio
          Original&quot; vacío si no hay rebaja activa.
        </p>

        {product.variants.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No hay variantes registradas para este producto.
          </p>
        ) : (
          <div className="space-y-3">
            {product.variants.map((v) => (
              <VariantEditRow
                key={`${v.id}-${v.updatedAt}`}
                variant={v}
                productId={product.id}
              />
            ))}
          </div>
        )}

        <div className="mt-6 pt-6 border-t border-neutral-100">
          <AddVariantForm productId={product.id} product={product} />
        </div>
      </div>
    </div>
  );
}

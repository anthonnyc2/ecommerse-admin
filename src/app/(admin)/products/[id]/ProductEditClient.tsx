"use client";

import { useActionState } from "react";
import { updateProductAction } from "./actions";
import Link from "next/link";
import { ProductWithDetails } from "@/core/domain/entities/Product";
import VariantEditRow from "./VariantEditRow";
import AddVariantForm from "./AddVariantForm";

interface ProductEditClientProps {
  product: ProductWithDetails;
}

export default function ProductEditClient({ product }: ProductEditClientProps) {
  const [state, formAction, pending] = useActionState(
    updateProductAction,
    null as { error?: string } | null,
  );

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Editar Producto
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Actualiza los detalles básicos de {product.name}.
          </p>
        </div>
      </div>

      {/* ── Section 1: Product details ── */}
      <div className="bg-white px-4 py-5 shadow sm:rounded-lg sm:p-6 border border-neutral-200">
        <form action={formAction} className="space-y-6">
          <input type="hidden" name="id" value={product.id} />

          {state?.error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Error al actualizar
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
                  defaultValue={product.name}
                  required
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="category"
                className="block text-sm font-medium leading-6 text-neutral-900"
              >
                Categoría
              </label>
              <div className="mt-2">
                <select
                  name="category"
                  id="category"
                  defaultValue={product.category || ""}
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6 bg-white"
                >
                  <option value="">Selecciona una categoría</option>
                  <option value="Blusas">Blusas</option>
                  <option value="Vestidos">Vestidos</option>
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
                  defaultValue={product.brand || ""}
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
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
                  defaultValue={product.description || ""}
                  className="block w-full rounded-md border-0 py-1.5 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6"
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
                  Si se desmarca, el producto dejará de verse en el catálogo.
                </p>
              </div>
            </div>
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
              {pending ? "Guardando..." : "Guardar Cambios"}
            </button>
          </div>
        </form>
      </div>

      {/* ── Section 2: Variant editor ── */}
      <div className="bg-white px-4 py-5 shadow sm:rounded-lg sm:p-6 border border-neutral-200">
        <h2 className="text-base font-semibold leading-7 text-neutral-900 mb-1">
          Variantes
        </h2>
        <p className="text-xs text-neutral-500 mb-4">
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
          <AddVariantForm productId={product.id} />
        </div>
      </div>
    </div>
  );
}

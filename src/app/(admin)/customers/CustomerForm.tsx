"use client";

import { useActionState } from "react";
import Link from "next/link";
import Breadcrumbs from "../../../components/Breadcrumbs";

interface CustomerFormProps {
  action: (
    prevState: unknown,
    formData: FormData,
  ) => Promise<{ error?: string } | undefined>;
  defaultValues?: {
    id?: string;
    name?: string;
    email?: string | null;
    phone?: string | null;
    note?: string | null;
  };
  title: string;
  submitLabel: string;
  breadcrumbs?: { label: string; href?: string }[];
}

/**
 * Reusable Customer form used for both creating and editing customers.
 * The `action` prop allows injecting the correct Server Action depending on context.
 */
export default function CustomerForm({
  action,
  defaultValues,
  title,
  submitLabel,
  breadcrumbs,
}: CustomerFormProps) {
  const [state, formAction, pending] = useActionState(
    action,
    null as { error?: string } | null,
  );

  const inputClass =
    "block w-full rounded-md border-0 py-2 px-3 text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 placeholder:text-neutral-400 focus:ring-2 focus:ring-inset focus:ring-black sm:text-sm sm:leading-6";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
          {title}
        </h1>
      </div>

      <div className="bg-white px-6 py-8 shadow sm:rounded-lg border border-neutral-200">
        <form action={formAction} className="space-y-6">
          {/* Hidden ID for edit mode */}
          {defaultValues?.id && (
            <input type="hidden" name="id" value={defaultValues.id} />
          )}

          {state?.error && (
            <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {state.error}
            </div>
          )}

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium leading-6 text-neutral-900"
            >
              Nombre <span className="text-red-500">*</span>
            </label>
            <div className="mt-2">
              <input
                type="text"
                id="name"
                name="name"
                required
                defaultValue={defaultValues?.name || ""}
                placeholder="Ej. María González"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium leading-6 text-neutral-900"
            >
              Email
            </label>
            <div className="mt-2">
              <input
                type="email"
                id="email"
                name="email"
                defaultValue={defaultValues?.email || ""}
                placeholder="ejemplo@correo.com"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-medium leading-6 text-neutral-900"
            >
              Teléfono <span className="text-red-500">*</span>
            </label>
            <div className="mt-2">
              <input
                type="tel"
                id="phone"
                name="phone"
                defaultValue={defaultValues?.phone || ""}
                placeholder="+1 (809) 000-0000"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="note"
              className="block text-sm font-medium leading-6 text-neutral-900"
            >
              Nota Interna
            </label>
            <p className="mt-1 text-xs text-neutral-500">
              Una nota privada de referencia. Por ejemplo: &quot;Amiga de
              Raquel&quot; o &quot;Prefiere tallas M&quot;.
            </p>
            <div className="mt-2">
              <textarea
                id="note"
                name="note"
                rows={3}
                defaultValue={defaultValues?.note || ""}
                placeholder="Escribe una nota interna..."
                className={inputClass + " resize-none"}
              />
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-2">
            <Link
              href="/customers"
              className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-neutral-900 shadow-sm ring-1 ring-inset ring-neutral-300 hover:bg-neutral-50"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-black px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 disabled:opacity-50"
            >
              {pending ? "Guardando..." : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

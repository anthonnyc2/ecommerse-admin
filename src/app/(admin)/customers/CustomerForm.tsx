"use client";

import { useActionState } from "react";
import Link from "next/link";
import Breadcrumbs from "../../../components/Breadcrumbs";
import { Button } from "@/components/ui/Button";

interface CustomerFormProps {
  action: (prevState: unknown, formData: FormData) => Promise<{ error?: string } | undefined>;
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
  const [state, formAction, pending] = useActionState(action, null as { error?: string } | null);

  const inputClass =
    "block w-full rounded-xl border border-card-border bg-card py-3 px-4 text-foreground placeholder:text-muted/40 focus:ring-2 focus:ring-foreground sm:text-sm font-medium transition-all";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="px-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      </div>

      <div className="bg-card px-6 py-8 shadow-sm sm:rounded-2xl border border-card-border animate-in fade-in slide-in-from-bottom-2 duration-500">
        <form action={formAction} className="space-y-6">
          {/* Hidden ID for edit mode */}
          {defaultValues?.id && <input type="hidden" name="id" value={defaultValues.id} />}

          {state?.error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-4 text-sm text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/50">
              <span className="font-bold uppercase text-[10px] block mb-1 tracking-widest">
                Error
              </span>
              {state.error}
            </div>
          )}

          <div>
            <label
              htmlFor="name"
              className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
            >
              Nombre <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="text"
                id="name"
                name="name"
                required
                defaultValue={defaultValues?.name || ""}
                onChange={(e) => {
                  e.target.value = e.target.value.replace(/[^a-zA-Z0-9\sñÑáéíóúÁÉÍÓÚ]/g, "");
                }}
                placeholder="Ej. María González"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
            >
              Email
            </label>
            <div className="mt-1">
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
              className="block text-[10px] font-black uppercase text-muted mb-2 tracking-widest ml-1"
            >
              Teléfono <span className="text-red-500">*</span>
            </label>
            <div className="mt-1">
              <input
                type="tel"
                id="phone"
                name="phone"
                defaultValue={defaultValues?.phone || ""}
                onChange={(e) => {
                  e.target.value = e.target.value.replace(/[^+0-9]/g, "");
                }}
                placeholder="+59178436728"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="note"
              className="block text-[10px] font-black uppercase text-muted mb-1 tracking-widest ml-1"
            >
              Nota Interna
            </label>
            <p className="mb-2 text-[10px] text-muted ml-1">
              Una nota privada de referencia. Por ejemplo: &quot;Amiga de Raquel&quot; o
              &quot;Prefiere tallas M&quot;.
            </p>
            <div className="mt-1">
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

          <div className="flex justify-end gap-3 pt-4 border-t border-card-border/50">
            <Link href="/customers">
              <Button type="button" variant="secondary">
                Cancelar
              </Button>
            </Link>
            <Button type="submit" isLoading={pending} variant="primary">
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

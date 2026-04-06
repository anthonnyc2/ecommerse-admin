"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PlusIcon, ArchiveBoxIcon } from "@heroicons/react/20/solid";
import { LockClosedIcon, LockOpenIcon, TrashIcon } from "@heroicons/react/24/outline";
import Breadcrumbs from "@/components/Breadcrumbs";
import { CollectionWithStats } from "@/core/domain/entities/Collection";
import {
  createCollectionAction,
  updateCollectionStatusAction,
  deleteCollectionAction,
} from "./actions";
import { formatCurrency } from "@/lib/utils/currency";

function RoiBar({ percent }: { percent: number }) {
  const clamped = Math.min(percent, 100);
  let color = "bg-red-500";
  if (clamped >= 100) color = "bg-green-500";
  else if (clamped >= 60) color = "bg-amber-400";
  return (
    <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export default function CollectionsClient({
  initialCollections,
}: {
  initialCollections: CollectionWithStats[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleToggleStatus = (id: string, current: "OPEN" | "CLOSED") => {
    startTransition(async () => {
      const next = current === "OPEN" ? "CLOSED" : "OPEN";
      const result = await updateCollectionStatusAction(id, next);
      if (result?.error) alert(result.error);
      else router.refresh();
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("¿Eliminar esta colección? Esta acción no se puede deshacer.")) return;
    startTransition(async () => {
      const result = await deleteCollectionAction(id);
      if (result?.error) alert(result.error);
      else router.refresh();
    });
  };

  const getRoiColorText = (percent: number) => {
    if (percent >= 100) return "text-green-600 dark:text-green-400";
    if (percent >= 60) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Breadcrumbs items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Colecciones" }]} />

      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between bg-card p-6 rounded-2xl border border-card-border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Colecciones</h1>
          <p className="mt-2 text-sm text-muted">
            Agrupa tus pedidos de ropa por temporada y monitorea el retorno de inversión.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="mt-4 sm:mt-0 inline-flex items-center justify-center rounded-xl bg-foreground px-4 py-2.5 text-sm font-black uppercase tracking-widest text-background shadow-lg hover:opacity-90 transition-all active:scale-95"
        >
          <PlusIcon className="-ml-1 mr-2 h-5 w-5" />
          Nueva Colección
        </button>
      </div>

      {/* Collections Grid */}
      {initialCollections.length === 0 ? (
        <div className="bg-card border border-card-border rounded-2xl p-16 text-center">
          <ArchiveBoxIcon className="mx-auto h-12 w-12 text-muted opacity-30 mb-4" />
          <p className="text-sm text-muted font-medium">No hay colecciones aún.</p>
          <p className="text-xs text-muted mt-1">
            Crea una colección para empezar a registrar tus pedidos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {initialCollections.map((col) => (
            <div
              key={col.id}
              className="bg-card border border-card-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-base font-black text-foreground truncate">{col.name}</h2>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest border ${
                        col.status === "OPEN"
                          ? "bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-900/50"
                          : "bg-neutral-100 dark:bg-neutral-800 text-muted border-card-border"
                      }`}
                    >
                      {col.status === "OPEN" ? "Activa" : "Cerrada"}
                    </span>
                  </div>
                  {col.season && (
                    <p className="text-xs text-muted font-medium mb-4">{col.season}</p>
                  )}

                  {/* Stats row */}
                  <div className="grid grid-cols-3 gap-4 mb-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-0.5">
                        Invertido
                      </p>
                      <p className="text-sm font-black text-foreground">
                        {formatCurrency(col.totalInvestedBs)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-0.5">
                        Recuperado
                      </p>
                      <p className="text-sm font-black text-green-600 dark:text-green-400">
                        {formatCurrency(col.totalRecoveredBs)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-0.5">
                        ROI
                      </p>
                      <p className={`text-sm font-black ${getRoiColorText(col.roiPercent)}`}>
                        {col.roiPercent.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <RoiBar percent={col.roiPercent} />
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/collections/${col.id}`}
                    className="inline-flex items-center px-3 py-2 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                  >
                    Ver Pedidos →
                  </Link>
                  <button
                    onClick={() => handleToggleStatus(col.id, col.status)}
                    disabled={isPending}
                    className="p-2 rounded-xl border border-card-border text-muted hover:text-foreground hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                    title={col.status === "OPEN" ? "Cerrar colección" : "Reabrir colección"}
                  >
                    {col.status === "OPEN" ? (
                      <LockClosedIcon className="h-5 w-5" />
                    ) : (
                      <LockOpenIcon className="h-5 w-5" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(col.id)}
                    disabled={isPending}
                    className="p-2 rounded-xl border border-card-border text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                    title="Eliminar colección"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Collection Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-md rounded-3xl border border-card-border shadow-2xl p-8 transform animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-neutral-100 dark:bg-neutral-800 rounded-xl flex items-center justify-center text-foreground">
                <ArchiveBoxIcon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black tracking-tight text-foreground uppercase">
                Nueva Colección
              </h3>
            </div>

            <form
              action={async (formData) => {
                startTransition(async () => {
                  const result = await createCollectionAction(formData);
                  if (result?.success) {
                    setIsModalOpen(false);
                    router.refresh();
                  } else {
                    alert(result?.error || "Error al crear la colección.");
                  }
                });
              }}
              className="space-y-5"
            >
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Nombre *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Ej: Colección Verano 2026"
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Temporada (Opcional)
                </label>
                <input
                  type="text"
                  name="season"
                  placeholder="Ej: 2026-VERANO"
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-2 ml-1">
                  Notas (Opcional)
                </label>
                <textarea
                  name="notes"
                  rows={2}
                  placeholder="Descripción o comentarios de la colección..."
                  className="w-full rounded-xl border border-card-border bg-neutral-50 dark:bg-neutral-900 py-3 px-4 text-foreground focus:ring-2 focus:ring-foreground transition-all"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-3 rounded-xl border border-card-border text-[11px] font-black uppercase tracking-widest text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex-1 px-4 py-3 rounded-xl bg-foreground text-background text-[11px] font-black uppercase tracking-widest shadow-lg hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
                >
                  {isPending ? "Creando..." : "Crear Colección"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useActionState, useState, useTransition } from "react";
import { Category, Color } from "@/core/domain/entities/Product";
import { 
  createCategoryAction, 
  updateCategoryAction, 
  deleteCategoryAction,
  createColorAction,
  updateColorAction,
  deleteColorAction 
} from "./actions";
import { 
  SwatchIcon, 
  TagIcon, 
  TrashIcon, 
  PencilSquareIcon,
  PlusIcon,
  CheckIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";

interface AttributesClientProps {
  initialCategories: Category[];
  initialColors: Color[];
}

export default function AttributesClient({ 
  initialCategories, 
  initialColors 
}: AttributesClientProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "colors">("categories");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isPending, startTransition] = useTransition();

  // --- Category Handlers ---
  const handleDeleteCategory = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar esta categoría? Esto podría afectar a los productos asociados.")) return;
    startTransition(async () => {
      const res = await deleteCategoryAction(id);
      if (res?.error) alert(res.error);
    });
  };

  const [catState, catAction, catPending] = useActionState(
    async (prev: unknown, formData: FormData) => {
      const res = editingId ? await updateCategoryAction(prev, formData) : await createCategoryAction(prev, formData);
      if (res.success) {
        setEditingId(null);
        setIsAdding(false);
      }
      return res;
    },
    null
  );

  // --- Color Handlers ---
  const handleDeleteColor = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar este color?")) return;
    startTransition(async () => {
      const res = await deleteColorAction(id);
      if (res?.error) alert(res.error);
    });
  };

  const [colorState, colorAction, colorPending] = useActionState(
    async (prev: unknown, formData: FormData) => {
      const res = editingId ? await updateColorAction(prev, formData) : await createColorAction(prev, formData);
      if (res.success) {
        setEditingId(null);
        setIsAdding(false);
      }
      return res;
    },
    null
  );

  const isAnyPending = catPending || colorPending || isPending;

  return (
    <div className="space-y-6">
      {/* Tab Switcher */}
      <div className="flex p-1 bg-neutral-100 dark:bg-neutral-900/50 rounded-2xl w-fit border border-card-border overflow-hidden">
        <button
          onClick={() => { setActiveTab("categories"); setEditingId(null); setIsAdding(false); }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
            activeTab === "categories" 
              ? "bg-foreground text-background shadow-lg" 
              : "text-muted hover:text-foreground"
          }`}
        >
          <TagIcon className="w-4 h-4" />
          Categorías
        </button>
        <button
          onClick={() => { setActiveTab("colors"); setEditingId(null); setIsAdding(false); }}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${
            activeTab === "colors" 
              ? "bg-foreground text-background shadow-lg" 
              : "text-muted hover:text-foreground"
          }`}
        >
          <SwatchIcon className="w-4 h-4" />
          Colores
        </button>
      </div>

      {(catState?.error || colorState?.error) && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 p-4 rounded-xl text-red-800 dark:text-red-300 text-sm font-medium animate-in fade-in slide-in-from-top-2">
          {catState?.error || colorState?.error}
        </div>
      )}

      <div className="bg-card shadow-sm sm:rounded-2xl border border-card-border overflow-hidden">
        <div className="px-6 py-4 border-b border-card-border/50 flex items-center justify-between bg-neutral-50/50 dark:bg-neutral-900/10">
          <h2 className="text-sm font-black uppercase tracking-widest text-muted">
            {activeTab === "categories" ? "Listado de Categorías" : "Listado de Colores"}
          </h2>
          {!isAdding && !editingId && (
            <button
              onClick={() => setIsAdding(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all active:scale-95 shadow-md"
            >
              <PlusIcon className="w-4 h-4 stroke-[3]" />
              Nuevo {activeTab === "categories" ? "Categoría" : "Color"}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-card-border/50">
            <thead className="bg-neutral-50/50 dark:bg-neutral-900/10">
              <tr>
                <th className="px-6 py-3 text-left text-[10px] font-black uppercase tracking-widest text-muted">Nombre</th>
                {activeTab === "categories" ? (
                  <>
                    <th className="px-6 py-3 text-left text-[10px] font-black uppercase tracking-widest text-muted">Slug</th>
                    <th className="px-6 py-3 text-left text-[10px] font-black uppercase tracking-widest text-muted">Código</th>
                  </>
                ) : (
                  <th className="px-6 py-3 text-left text-[10px] font-black uppercase tracking-widest text-muted">Hex</th>
                )}
                <th className="px-6 py-3 text-right text-[10px] font-black uppercase tracking-widest text-muted">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/50">
              {/* Adding Row */}
              {isAdding && (
                <tr className="bg-neutral-50/30 dark:bg-neutral-900/5 animate-in slide-in-from-top-1 duration-300">
                  <td colSpan={activeTab === "categories" ? 4 : 3} className="px-6 py-4">
                    <form action={activeTab === "categories" ? catAction : colorAction} className="flex items-center gap-4">
                      {activeTab === "categories" ? (
                        <>
                          <input
                            required
                            name="name"
                            placeholder="Nombre..."
                            className="flex-1 min-w-[120px] bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                          <input
                            required
                            name="slug"
                            placeholder="Slug (p.e. blusas-top)..."
                            className="flex-1 min-w-[120px] bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                          <input
                            name="code"
                            placeholder="Cod..."
                            className="w-24 bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                        </>
                      ) : (
                        <>
                          <input
                            required
                            name="name"
                            placeholder="Nombre..."
                            className="flex-1 bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                          <input
                            name="hexCode"
                            placeholder="#FFFFFF..."
                            className="w-32 bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                        </>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={isAnyPending}
                          className="p-2 rounded-xl bg-foreground text-background hover:opacity-90 transition-all active:scale-90"
                        >
                          <CheckIcon className="w-5 h-5 stroke-[2.5]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsAdding(false)}
                          className="p-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-foreground hover:opacity-90 transition-all active:scale-90 border border-card-border"
                        >
                          <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
                        </button>
                      </div>
                    </form>
                  </td>
                </tr>
              )}

              {/* List Rows */}
              {activeTab === "categories" ? (
                initialCategories.length === 0 && !isAdding ? (
                  <tr><td colSpan={4} className="px-6 py-10 text-center text-muted text-sm italic">No hay categorías registradas.</td></tr>
                ) : initialCategories.map((cat) => (
                  <tr key={cat.id} className="group hover:bg-neutral-50/50 dark:hover:bg-neutral-900/10 transition-colors">
                    <td className="px-6 py-4">
                      {editingId === cat.id ? (
                        <form id={`edit-cat-${cat.id}`} action={catAction}>
                          <input type="hidden" name="id" value={cat.id} />
                          <input
                            required
                            name="name"
                            defaultValue={cat.name}
                            className="w-full bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                          />
                        </form>
                      ) : (
                        <span className="text-sm font-bold text-foreground">{cat.name}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === cat.id ? (
                        <input
                          form={`edit-cat-${cat.id}`}
                          required
                          name="slug"
                          defaultValue={cat.slug}
                          className="w-full bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                        />
                      ) : (
                        <span className="text-xs font-medium text-muted/60 font-mono">{cat.slug}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === cat.id ? (
                        <input
                          form={`edit-cat-${cat.id}`}
                          name="code"
                          defaultValue={cat.code || ""}
                          className="w-full bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                        />
                      ) : (
                        <span className="text-xs font-black text-muted">{cat.code || "-"}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {editingId === cat.id ? (
                        <div className="flex justify-end gap-2">
                          <button
                            form={`edit-cat-${cat.id}`}
                            type="submit"
                            disabled={isAnyPending}
                            className="p-2 rounded-xl bg-foreground text-background hover:opacity-90 transition-all active:scale-95 shadow-md"
                          >
                            <CheckIcon className="w-5 h-5 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-foreground hover:opacity-90 transition-all active:scale-95 border border-card-border"
                          >
                            <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setEditingId(cat.id)}
                            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-muted hover:text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all border border-card-border"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-card-border"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                initialColors.length === 0 && !isAdding ? (
                  <tr><td colSpan={3} className="px-6 py-10 text-center text-muted text-sm italic">No hay colores registrados.</td></tr>
                ) : initialColors.map((clr) => (
                  <tr key={clr.id} className="group hover:bg-neutral-50/50 dark:hover:bg-neutral-900/10 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-5 h-5 rounded-full border border-card-border/50 shadow-sm shrink-0"
                          style={{ backgroundColor: clr.hexCode || "transparent" }}
                        />
                        {editingId === clr.id ? (
                          <form id={`edit-clr-${clr.id}`} action={colorAction} className="w-full">
                            <input type="hidden" name="id" value={clr.id} />
                            <input
                              required
                              name="name"
                              defaultValue={clr.name}
                              className="w-full bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                            />
                          </form>
                        ) : (
                          <span className="text-sm font-bold text-foreground">{clr.name}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-muted/60 uppercase">
                      {editingId === clr.id ? (
                        <input
                          form={`edit-clr-${clr.id}`}
                          name="hexCode"
                          defaultValue={clr.hexCode || ""}
                          placeholder="#000000"
                          className="w-full bg-card border border-card-border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-foreground transition-all"
                        />
                      ) : (
                        clr.hexCode || "-"
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {editingId === clr.id ? (
                        <div className="flex justify-end gap-2">
                          <button
                            form={`edit-clr-${clr.id}`}
                            type="submit"
                            disabled={isAnyPending}
                            className="p-2 rounded-xl bg-foreground text-background hover:opacity-90 transition-all active:scale-95 shadow-md"
                          >
                            <CheckIcon className="w-5 h-5 stroke-[2.5]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-foreground hover:opacity-90 transition-all active:scale-95 border border-card-border"
                          >
                            <XMarkIcon className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setEditingId(clr.id)}
                            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-muted hover:text-foreground hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-all border border-card-border"
                          >
                            <PencilSquareIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteColor(clr.id)}
                            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 text-muted hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-card-border"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-neutral-50 dark:bg-neutral-900/20 border border-card-border rounded-2xl p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-foreground mb-1">Nota sobre Eliminación</h3>
          <p className="text-xs text-muted leading-relaxed font-medium">
            Si intentas eliminar un atributo que ya está siendo usado por algún producto o variante, la base de datos podría bloquear la operación para proteger la integridad de tus datos.
          </p>
        </div>
      </div>
    </div>
  );
}

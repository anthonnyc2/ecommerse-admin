"use client";

import { MagnifyingGlassIcon, FunnelIcon, ArrowsUpDownIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";

export interface FilterState {
  search: string;
  category: string;
  color: string;
  status: "all" | "active" | "inactive";
  stock: "all" | "low" | "out";
  sortBy: "recent" | "name" | "price-asc" | "price-desc";
}

interface ProductFiltersProps {
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  categories: string[];
  colors: string[];
}

export default function ProductFilters({
  filters,
  setFilters,
  categories,
  colors,
}: ProductFiltersProps) {
  const updateFilter = (key: keyof FilterState, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  return (
    <div className="bg-card p-6 rounded-2xl border border-card-border shadow-sm space-y-6 mb-8 mt-2 animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Bar */}
        <div className="relative flex-1 group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-muted group-focus-within:text-foreground transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nombre o descripción..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="block w-full pl-11 pr-4 py-3 bg-neutral-100/5 dark:bg-neutral-900/40 border border-transparent rounded-xl text-sm text-foreground placeholder:text-muted/60 focus:ring-2 focus:ring-foreground focus:bg-card focus:border-card-border transition-all"
          />
        </div>

        {/* Sort By */}
        <div className="relative lg:w-48 group">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <ArrowsUpDownIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value as FilterState["sortBy"])}
            className="block w-full pl-10 pr-4 py-3 bg-neutral-100/5 dark:bg-neutral-900/40 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="recent">Más recientes</option>
            <option value="name">Nombre (A-Z)</option>
            <option value="price-asc">Precio: Menor a Mayor</option>
            <option value="price-desc">Precio: Mayor a Menor</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-card-border">
        {/* Category */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted ml-1">
            Categoría
          </label>
          <select
            value={filters.category}
            onChange={(e) => updateFilter("category", e.target.value)}
            className="block w-full px-4 py-2.5 bg-neutral-100/5 dark:bg-neutral-900/40 border border-card-border/50 rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Color */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted ml-1">
            Color
          </label>
          <select
            value={filters.color}
            onChange={(e) => updateFilter("color", e.target.value)}
            className="block w-full px-4 py-2.5 bg-neutral-100/5 dark:bg-neutral-900/40 border border-card-border/50 rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="">Todos los colores</option>
            {colors.map((color) => (
              <option key={color} value={color}>
                {color}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted ml-1">
            Estado
          </label>
          <select
            value={filters.status}
            onChange={(e) => updateFilter("status", e.target.value as FilterState["status"])}
            className="block w-full px-4 py-2.5 bg-neutral-100/5 dark:bg-neutral-900/40 border border-card-border/50 rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todos los estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </div>

        {/* Stock Level */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted ml-1">
            Inventario
          </label>
          <select
            value={filters.stock}
            onChange={(e) => updateFilter("stock", e.target.value as FilterState["stock"])}
            className="block w-full px-4 py-2.5 bg-neutral-100/5 dark:bg-neutral-900/40 border border-card-border/50 rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todo el stock</option>
            <option value="low">Bajo stock (≤10)</option>
            <option value="out">Sin stock (0)</option>
          </select>
        </div>
      </div>

      {(filters.search ||
        filters.category ||
        filters.color ||
        filters.status !== "all" ||
        filters.stock !== "all") && (
        <div className="flex justify-start">
          <Button
            onClick={() =>
              setFilters({
                search: "",
                category: "",
                color: "",
                status: "all",
                stock: "all",
                sortBy: "recent",
              })
            }
            variant="ghost"
            size="sm"
            leftIcon={<FunnelIcon className="h-3.5 w-3.5" />}
            className="text-xs font-semibold text-muted hover:text-foreground"
          >
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
}

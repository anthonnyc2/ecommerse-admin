"use client";

import { MagnifyingGlassIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface ReportFilterState {
  search: string;
  category: string;
  size: string;
  color: string;
}

interface ReportFiltersProps {
  filters: ReportFilterState;
  setFilters: (filters: ReportFilterState) => void;
  availableCategories: string[];
  availableSizes: string[];
  availableColors: string[];
}

export default function ReportFilters({
  filters,
  setFilters,
  availableCategories,
  availableSizes,
  availableColors,
}: ReportFiltersProps) {
  const updateFilter = (key: keyof ReportFilterState, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const hasActiveFilters =
    filters.search ||
    filters.category !== "all" ||
    filters.size !== "all" ||
    filters.color !== "all";

  return (
    <div className="bg-card p-6 rounded-2xl border border-card-border shadow-sm space-y-6 mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Search Bar */}
        <Input
          type="text"
          placeholder="Buscar producto o SKU..."
          value={filters.search}
          onChange={(e) => updateFilter("search", e.target.value)}
          leftIcon={<MagnifyingGlassIcon className="h-5 w-5" />}
          containerClassName="col-span-1 md:col-span-2 lg:col-span-1"
        />

        {/* Category Filter */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <FunnelIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.category}
            onChange={(e) => updateFilter("category", e.target.value)}
            className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todas las Categorías</option>
            {availableCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Size Filter */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <FunnelIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.size}
            onChange={(e) => updateFilter("size", e.target.value)}
            className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todas las Tallas</option>
            {availableSizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Color Filter */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <FunnelIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.color}
            onChange={(e) => updateFilter("color", e.target.value)}
            className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todos los Colores</option>
            {availableColors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex justify-start">
          <Button
            onClick={() =>
              setFilters({
                search: "",
                category: "all",
                size: "all",
                color: "all",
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

"use client";

import { MagnifyingGlassIcon, ArrowsUpDownIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";

export interface CustomerFilterState {
  search: string;
  sortBy: "recent" | "name";
}

interface CustomerFiltersProps {
  filters: CustomerFilterState;
  setFilters: (filters: CustomerFilterState) => void;
}

export default function CustomerFilters({ filters, setFilters }: CustomerFiltersProps) {
  const updateFilter = (key: keyof CustomerFilterState, value: string) => {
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
            placeholder="Buscar por nombre, email o teléfono..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="block w-full pl-11 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground placeholder:text-muted/60 focus:ring-2 focus:ring-foreground focus:bg-card focus:border-card-border transition-all"
          />
        </div>

        {/* Sort By */}
        <div className="relative lg:w-48 group">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <ArrowsUpDownIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.sortBy}
            onChange={(e) => updateFilter("sortBy", e.target.value as "recent" | "name")}
            className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="recent">Más recientes</option>
            <option value="name">Nombre (A-Z)</option>
          </select>
        </div>
      </div>

      {filters.search && (
        <div className="flex justify-start">
          <Button
            onClick={() =>
              setFilters({
                search: "",
                sortBy: "recent",
              })
            }
            variant="ghost"
            size="sm"
            leftIcon={<FunnelIcon className="h-4 w-4" />}
            className="h-auto p-0 hover:bg-transparent"
          >
            Limpiar búsqueda
          </Button>
        </div>
      )}
    </div>
  );
}

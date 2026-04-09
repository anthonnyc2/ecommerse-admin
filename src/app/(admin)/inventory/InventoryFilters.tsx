"use client";

import { MagnifyingGlassIcon, FunnelIcon } from "@heroicons/react/24/outline";
import { Button } from "@/components/ui/Button";

export interface InventoryFilterState {
  search: string;
  stockStatus: "all" | "in-stock" | "out-of-stock";
}

interface InventoryFiltersProps {
  filters: InventoryFilterState;
  setFilters: (filters: InventoryFilterState) => void;
}

export default function InventoryFilters({ filters, setFilters }: InventoryFiltersProps) {
  const updateFilter = (key: keyof InventoryFilterState, value: string) => {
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
            placeholder="Buscar por producto o SKU..."
            value={filters.search}
            onChange={(e) => updateFilter("search", e.target.value)}
            className="block w-full pl-11 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground placeholder:text-muted/60 focus:ring-2 focus:ring-foreground focus:bg-card focus:border-card-border transition-all"
          />
        </div>

        {/* Stock Status Filter */}
        <div className="relative lg:w-48 group">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <FunnelIcon className="h-4 w-4 text-muted" />
          </div>
          <select
            value={filters.stockStatus}
            onChange={(e) =>
              updateFilter("stockStatus", e.target.value as InventoryFilterState["stockStatus"])
            }
            className="block w-full pl-10 pr-4 py-3 bg-neutral-50 dark:bg-neutral-900/50 border border-transparent rounded-xl text-sm text-foreground focus:ring-2 focus:ring-foreground focus:bg-card transition-all appearance-none"
          >
            <option value="all">Todos los estados</option>
            <option value="in-stock">En Stock</option>
            <option value="out-of-stock">Sin Stock</option>
          </select>
        </div>
      </div>

      {(filters.search || filters.stockStatus !== "all") && (
        <div className="flex justify-start">
          <Button
            onClick={() =>
              setFilters({
                search: "",
                stockStatus: "all",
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

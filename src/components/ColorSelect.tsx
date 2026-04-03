"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { Color } from "@/core/domain/entities/Product";

interface ColorSelectProps {
  name?: string;
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (value: string) => void;
  onSelect?: (color: Color | null) => void;
  className?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  required?: boolean;
  id?: string;
}

/**
 * A reusable select for product colors.
 */
export default function ColorSelect({
  name,
  defaultValue,
  value,
  onChange,
  onSelect,
  className = "",
  size = "md",
  disabled = false,
  required = false,
  id,
}: ColorSelectProps) {
  const [colors, setColors] = useState<Color[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadColors() {
      try {
        const supabase = createClient();
        const repo = new SupabaseProductRepository(supabase);
        const data = await repo.getAllColors();
        setColors(data);
      } catch (error) {
        console.error("Error loading colors:", error);
      } finally {
        setLoading(false);
      }
    }
    loadColors();
  }, []);

  const padding = size === "sm" ? "py-1 px-2" : "py-2 px-3";
  const baseClass = `block w-full rounded-xl border border-card-border ${padding} text-foreground shadow-sm focus:ring-2 focus:ring-foreground sm:text-sm transition-all`;

  const finalValue = value || defaultValue || "";
  const selectedColor = colors.find(
    (c) => c.id === finalValue || c.name.toUpperCase() === finalValue.toUpperCase(),
  );

  return (
    <select
      id={id || name}
      name={name}
      value={selectedColor?.id || ""}
      onChange={(e) => {
        const val = e.target.value;
        const color = colors.find((c) => c.id === val) || null;
        onChange?.(val);
        onSelect?.(color);
      }}
      disabled={disabled || loading}
      required={required}
      className={`${baseClass} ${className} ${disabled || loading ? "opacity-60 cursor-not-allowed bg-neutral-100/50 dark:bg-neutral-900/50" : "bg-card"}`}
    >
      <option value="">
        {loading ? "Cargando colores..." : required ? "— Seleccionar color * —" : "— Sin color —"}
      </option>
      {colors.map((color) => {
        const isPrint = color.name.toUpperCase() === "PRINT";
        return (
          <option key={color.id} value={color.id}>
            {isPrint ? "Print / Animal print" : color.name}
          </option>
        );
      })}
    </select>
  );
}

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { Category } from "@/core/domain/entities/Product";

interface CategorySelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSelect?: (category: Category | null) => void;
  required?: boolean;
  id?: string;
}

export default function CategorySelect({
  name,
  value,
  onChange,
  onSelect,
  required = false,
  id,
}: CategorySelectProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCategories() {
      try {
        const supabase = createClient();
        const repo = new SupabaseProductRepository(supabase);
        const data = await repo.getAllCategories();
        setCategories(data);
      } catch (error) {
        console.error("Error loading categories:", error);
      } finally {
        setLoading(false);
      }
    }
    loadCategories();
  }, []);

  return (
    <select
      name={name}
      id={id || name}
      value={categories.find((c) => c.id === value || c.name === value)?.id || ""}
      onChange={(e) => {
        const val = e.target.value;
        const cat = categories.find((c) => c.id === val) || null;
        onChange?.(val);
        onSelect?.(cat);
      }}
      required={required}
      disabled={loading}
      className="block w-full rounded-xl border border-card-border bg-card py-2 px-3 text-foreground shadow-sm focus:ring-2 focus:ring-foreground sm:text-sm transition-all disabled:opacity-50"
    >
      <option value="">{loading ? "Cargando categorías..." : "Selecciona una categoría"}</option>
      {categories.map((cat) => (
        <option key={cat.id} value={cat.id}>
          {cat.name}
        </option>
      ))}
    </select>
  );
}

"use client";

import { useEffect, useState, Fragment } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { Category } from "@/core/domain/entities/Product";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Transition,
} from "@headlessui/react";
import { CheckIcon, ChevronUpDownIcon, PlusCircleIcon } from "@heroicons/react/20/solid";
import Link from "next/link";

interface CategorySelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSelect?: (category: Category | null) => void;
  required?: boolean;
  id?: string;
  className?: string;
}

export default function CategorySelect({
  name,
  value,
  defaultValue,
  onChange,
  onSelect,
  required = false,
  id,
  className = "",
}: CategorySelectProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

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

  const finalValue = value || defaultValue || "";
  const selectedCategory =
    categories.find((c) => c.id === finalValue || c.name === finalValue) || null;

  const filteredCategories =
    query === ""
      ? categories
      : categories.filter((category) =>
          category.name
            .toLowerCase()
            .replace(/\s+/g, "")
            .includes(query.toLowerCase().replace(/\s+/g, "")),
        );

  const baseInputClass = `w-full rounded-xl border border-card-border bg-card py-2.5 pl-4 pr-10 text-sm leading-5 text-foreground focus:border-foreground focus:outline-none transition-all`;

  return (
    <div className={`w-full ${className}`}>
      <Combobox
        value={selectedCategory}
        onChange={(category: Category | null) => {
          if (category) {
            onChange?.(category.id);
            onSelect?.(category);
          } else {
            onChange?.("");
            onSelect?.(null);
          }
        }}
        disabled={loading}
        nullable
      >
        <div className="relative">
          <div className="relative w-full cursor-default overflow-hidden text-left sm:text-sm">
            <ComboboxInput
              id={id || name}
              className={`${baseInputClass} ${
                loading ? "opacity-60 cursor-not-allowed bg-neutral-100/50" : ""
              }`}
              displayValue={(category: Category | null) => category?.name || ""}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={loading ? "Cargando categorías..." : "Seleccionar categoría"}
              autoComplete="off"
            />
            <ComboboxButton className="absolute inset-y-0 right-0 flex items-center pr-2">
              <ChevronUpDownIcon
                className="h-5 w-5 text-muted hover:text-foreground transition-colors"
                aria-hidden="true"
              />
            </ComboboxButton>
          </div>

          <Transition
            as={Fragment}
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery("")}
          >
            <ComboboxOptions className="absolute mt-2 max-h-60 w-full overflow-auto rounded-2xl bg-card py-2 text-base shadow-xl border border-card-border ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm z-50 animate-in fade-in zoom-in-95 duration-200">
              {filteredCategories.length === 0 && query !== "" ? (
                <div className="relative cursor-default select-none py-4 px-4 text-muted flex flex-col items-center gap-2">
                  <p>No se encontró &quot;{query}&quot;</p>
                  <Link
                    href="/attributes"
                    className="flex items-center gap-1.5 text-xs font-bold text-foreground hover:underline decoration-2 underline-offset-4"
                  >
                    <PlusCircleIcon className="w-4 h-4" />
                    Gestionar categorías en Atributos
                  </Link>
                </div>
              ) : (
                <>
                  {!required && !query && (
                    <ComboboxOption
                      value={null}
                      className={({ focus }) =>
                        `relative cursor-default select-none py-2.5 pl-10 pr-4 transition-colors ${
                          focus
                            ? "bg-neutral-100 dark:bg-neutral-800 text-foreground"
                            : "text-muted"
                        }`
                      }
                    >
                      Selecciona una categoría
                    </ComboboxOption>
                  )}
                  {filteredCategories.map((category) => (
                    <ComboboxOption
                      key={category.id}
                      className={({ focus }) =>
                        `relative cursor-default select-none py-2.5 pl-10 pr-4 transition-colors ${
                          focus
                            ? "bg-neutral-100 dark:bg-neutral-800 text-foreground"
                            : "text-foreground"
                        }`
                      }
                      value={category}
                    >
                      {({ selected, focus }) => (
                        <>
                          <span
                            className={`block truncate ${selected ? "font-black" : "font-medium"}`}
                          >
                            {category.name}
                          </span>
                          {selected ? (
                            <span
                              className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                                focus ? "text-foreground" : "text-foreground"
                              }`}
                            >
                              <CheckIcon className="h-5 w-5" aria-hidden="true" />
                            </span>
                          ) : null}
                        </>
                      )}
                    </ComboboxOption>
                  ))}
                </>
              )}
            </ComboboxOptions>
          </Transition>
        </div>
      </Combobox>
    </div>
  );
}

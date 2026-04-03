"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/infrastructure/supabase/client";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { Color } from "@/core/domain/entities/Product";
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
import { Fragment } from "react";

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
 * A reusable searchable select for product colors using Headless UI Combobox.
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
  const [query, setQuery] = useState("");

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

  const finalValue = value || defaultValue || "";
  const selectedColor =
    colors.find((c) => c.id === finalValue || c.name.toUpperCase() === finalValue.toUpperCase()) ||
    null;

  const filteredColors =
    query === ""
      ? colors
      : colors.filter((color) =>
          color.name
            .toLowerCase()
            .replace(/\s+/g, "")
            .includes(query.toLowerCase().replace(/\s+/g, "")),
        );

  const padding = size === "sm" ? "py-1.5 pl-3 pr-10" : "py-2.5 pl-4 pr-10";
  const baseInputClass = `w-full rounded-xl border border-card-border bg-card ${padding} text-sm leading-5 text-foreground focus:border-foreground focus:outline-none transition-all`;

  return (
    <div className={`w-full ${className}`}>
      <Combobox
        value={selectedColor}
        onChange={(color: Color | null) => {
          if (color) {
            onChange?.(color.id);
            onSelect?.(color);
          } else {
            onChange?.("");
            onSelect?.(null);
          }
        }}
        disabled={disabled || loading}
        nullable
      >
        <div className="relative">
          <div className="relative w-full cursor-default overflow-hidden text-left sm:text-sm">
            <div className="flex items-center">
              {selectedColor?.hexCode && (
                <div
                  className="absolute left-3 w-3 h-3 rounded-full border border-black/10 z-10"
                  style={{ backgroundColor: selectedColor.hexCode }}
                />
              )}
              <ComboboxInput
                id={id || name}
                className={`${baseInputClass} ${selectedColor?.hexCode ? "pl-8" : ""} ${
                  disabled || loading ? "opacity-60 cursor-not-allowed bg-neutral-100/50" : ""
                }`}
                displayValue={(color: Color | null) => color?.name || ""}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  loading ? "Cargando colores..." : required ? "Seleccionar color *" : "Sin color"
                }
                autoComplete="off"
              />
            </div>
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
              {filteredColors.length === 0 && query !== "" ? (
                <div className="relative cursor-default select-none py-4 px-4 text-muted flex flex-col items-center gap-2">
                  <p>No se encontró &quot;{query}&quot;</p>
                  <Link
                    href="/attributes"
                    className="flex items-center gap-1.5 text-xs font-bold text-foreground hover:underline decoration-2 underline-offset-4"
                  >
                    <PlusCircleIcon className="w-4 h-4" />
                    Añadir color en Atributos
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
                      — Sin color —
                    </ComboboxOption>
                  )}
                  {filteredColors.map((color) => (
                    <ComboboxOption
                      key={color.id}
                      className={({ focus }) =>
                        `relative cursor-default select-none py-2.5 pl-10 pr-4 transition-colors ${
                          focus
                            ? "bg-neutral-100 dark:bg-neutral-800 text-foreground text-bold"
                            : "text-foreground"
                        }`
                      }
                      value={color}
                    >
                      {({ selected, focus }) => (
                        <>
                          <div className="flex items-center gap-3">
                            {color.hexCode && (
                              <div
                                className="w-4 h-4 rounded-full border border-black/10 shrink-0 shadow-sm"
                                style={{ backgroundColor: color.hexCode }}
                              />
                            )}
                            <span
                              className={`block truncate ${selected ? "font-black" : "font-medium"}`}
                            >
                              {color.name.toUpperCase() === "PRINT"
                                ? "Print / Animal print"
                                : color.name}
                            </span>
                          </div>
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

"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Transition,
} from "@headlessui/react";
import { CheckIcon, MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import { formatCurrency } from "@/lib/utils/currency";

export interface Variant {
  variantId: string;
  productId: string;
  name: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  color: string | null;
  size: string | null;
  imageUrl: string | null;
}

interface ProductSearchProps {
  variants: Variant[];
  onSelect: (variant: Variant) => void;
  id?: string;
}

export default function ProductSearch({ variants, onSelect, id }: ProductSearchProps) {
  const [query, setQuery] = useState("");

  const filteredVariants =
    query === ""
      ? []
      : variants
          .filter((v) => {
            const searchStr = `${v.name} ${v.sku} ${v.color || ""} ${v.size || ""}`.toLowerCase();
            return searchStr.includes(query.toLowerCase());
          })
          .slice(0, 10); // Limit results for performance

  return (
    <div className="w-full">
      <Combobox
        onChange={(variant: Variant | null) => {
          if (variant) {
            onSelect(variant);
            setQuery("");
          }
        }}
      >
        <div className="relative mt-1">
          <div className="relative w-full cursor-default overflow-hidden rounded-xl bg-card text-left shadow-sm border border-card-border focus-within:ring-2 focus-within:ring-foreground sm:text-sm transition-all">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <MagnifyingGlassIcon className="h-4 w-4 text-muted" aria-hidden="true" />
            </div>
            <ComboboxInput
              id={id}
              className="w-full border-none py-2.5 pl-10 pr-10 text-sm leading-5 text-foreground bg-card focus:ring-0 placeholder:text-muted/50 font-medium"
              displayValue={(v: Variant) => v?.name || ""}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Escribe SKU, nombre o color del producto..."
              autoComplete="off"
            />
          </div>
          <Transition
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery("")}
          >
            <ComboboxOptions className="absolute mt-2 max-h-60 w-full overflow-auto rounded-xl bg-card py-2 text-base shadow-2xl border border-card-border focus:outline-none sm:text-sm z-[70] animate-in fade-in zoom-in-95 duration-100">
              {filteredVariants.length === 0 && query !== "" ? (
                <div className="relative cursor-default select-none py-4 px-4 text-muted text-center italic text-xs">
                  No se encontraron productos.
                </div>
              ) : (
                filteredVariants.map((variant) => (
                  <ComboboxOption
                    key={variant.variantId}
                    className={({ focus }) =>
                      `relative cursor-default select-none py-3 pl-10 pr-4 transition-colors ${
                        focus
                          ? "bg-neutral-100 dark:bg-neutral-900 text-foreground"
                          : "text-foreground"
                      }`
                    }
                    value={variant}
                  >
                    {({ selected }) => (
                      <>
                        <div className="flex items-center gap-3">
                          {variant.imageUrl ? (
                            <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-lg border border-card-border">
                              <Image
                                src={variant.imageUrl}
                                alt=""
                                width={40}
                                height={40}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="h-10 w-10 flex-shrink-0 rounded-lg bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center border border-card-border">
                              <MagnifyingGlassIcon className="h-4 w-4 text-muted" />
                            </div>
                          )}
                          <div className="flex-1 overflow-hidden">
                            <div className="flex justify-between items-center">
                              <span
                                className={`block truncate ${selected ? "font-bold" : "font-medium"}`}
                              >
                                <span className="font-black mr-2 text-[10px] opacity-40 uppercase tracking-tighter">
                                  [{variant.sku}]
                                </span>
                                {variant.name} {variant.color ? `(${variant.color})` : ""}{" "}
                                {variant.size ? `[${variant.size}]` : ""}
                              </span>
                              <span className="ml-2 text-[10px] font-black uppercase text-muted tracking-widest">
                                {formatCurrency(variant.price)} | Stock: {variant.stock}
                              </span>
                            </div>
                          </div>
                        </div>
                        {selected ? (
                          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-foreground">
                            <CheckIcon className="h-5 w-5" aria-hidden="true" />
                          </span>
                        ) : null}
                      </>
                    )}
                  </ComboboxOption>
                ))
              )}
            </ComboboxOptions>
          </Transition>
        </div>
      </Combobox>
    </div>
  );
}

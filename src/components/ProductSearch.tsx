"use client";

import { useState } from "react";
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, MagnifyingGlassIcon } from "@heroicons/react/20/solid";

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
}

export default function ProductSearch({ variants, onSelect }: ProductSearchProps) {
  const [query, setQuery] = useState("");

  const filteredVariants =
    query === ""
      ? []
      : variants.filter((v) => {
          const searchStr = `${v.name} ${v.sku} ${v.color || ""} ${v.size || ""}`.toLowerCase();
          return searchStr.includes(query.toLowerCase());
        }).slice(0, 10); // Limit results for performance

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
          <div className="relative w-full cursor-default overflow-hidden rounded-lg bg-white text-left shadow-sm border border-neutral-300 focus-within:ring-2 focus-within:ring-black sm:text-sm">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <MagnifyingGlassIcon className="h-4 w-4 text-neutral-400" aria-hidden="true" />
            </div>
            <ComboboxInput
              className="w-full border-none py-2 pl-10 pr-10 text-sm leading-5 text-neutral-900 focus:ring-0"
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
            <ComboboxOptions className="absolute mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm z-50">
              {filteredVariants.length === 0 && query !== "" ? (
                <div className="relative cursor-default select-none py-2 px-4 text-neutral-700">
                  No se encontraron productos.
                </div>
              ) : (
                filteredVariants.map((variant) => (
                  <ComboboxOption
                    key={variant.variantId}
                    className={({ focus }) =>
                      `relative cursor-default select-none py-2 pl-10 pr-4 ${
                        focus ? "bg-black text-white" : "text-neutral-900"
                      }`
                    }
                    value={variant}
                  >
                    {({ selected, focus }) => (
                      <>
                        <div className="flex items-center gap-3">
                          {variant.imageUrl ? (
                            <img src={variant.imageUrl} alt="" className="h-8 w-8 flex-shrink-0 rounded-md object-cover" />
                          ) : (
                            <div className="h-8 w-8 flex-shrink-0 rounded-md bg-neutral-100 flex items-center justify-center">
                              <MagnifyingGlassIcon className="h-4 w-4 text-neutral-400" />
                            </div>
                          )}
                          <div className="flex-1 overflow-hidden">
                            <div className="flex justify-between items-center">
                              <span className={`block truncate ${selected ? "font-medium" : "font-normal"}`}>
                                <span className="font-bold mr-2 text-xs opacity-70">[{variant.sku}]</span>
                                {variant.name} {variant.color ? `(${variant.color})` : ""} {variant.size ? `[${variant.size}]` : ""}
                              </span>
                              <span className={`ml-2 text-xs ${focus ? "text-neutral-200" : "text-neutral-500"}`}>
                                Bs. {variant.price.toFixed(2)} | Stock: {variant.stock}
                              </span>
                            </div>
                          </div>
                        </div>
                        {selected ? (
                          <span
                            className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                              focus ? "text-white" : "text-black"
                            }`}
                          >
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

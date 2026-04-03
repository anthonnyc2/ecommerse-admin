"use client";

import { useState, Fragment } from "react";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Transition,
} from "@headlessui/react";
import { CheckIcon, ChevronUpDownIcon } from "@heroicons/react/20/solid";

export const PRODUCT_SIZES = ["S", "M", "L", "XL", "XXL", "UNICA"];

interface SizeSelectProps {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
}

export default function SizeSelect({
  name,
  value,
  defaultValue,
  onChange,
  className = "",
  disabled = false,
  required = false,
  id,
}: SizeSelectProps) {
  const [query, setQuery] = useState("");

  const finalValue = value || defaultValue || "";

  const filteredSizes =
    query === ""
      ? PRODUCT_SIZES
      : PRODUCT_SIZES.filter((size) =>
          size.toLowerCase().replace(/\s+/g, "").includes(query.toLowerCase().replace(/\s+/g, "")),
        );

  const baseInputClass = `w-full rounded-xl border border-card-border bg-card py-2.5 pl-4 pr-10 text-sm leading-5 text-foreground focus:border-foreground focus:outline-none transition-all`;

  return (
    <div className={`w-full ${className}`}>
      <Combobox
        value={finalValue}
        onChange={(val: string | null) => {
          onChange?.(val || "");
        }}
        disabled={disabled}
        nullable
      >
        <div className="relative">
          <div className="relative w-full cursor-default overflow-hidden text-left sm:text-sm">
            <ComboboxInput
              id={id || name}
              className={`${baseInputClass} ${
                disabled ? "opacity-60 cursor-not-allowed bg-neutral-100/50" : ""
              }`}
              displayValue={(val: string) => val}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={required ? "Seleccionar talla *" : "Sin talla"}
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
              {filteredSizes.length === 0 && query !== "" ? (
                <div className="relative cursor-default select-none py-4 px-4 text-muted flex flex-col items-center gap-2">
                  <p>No se encontró &quot;{query}&quot;</p>
                </div>
              ) : (
                <>
                  {!required && !query && (
                    <ComboboxOption
                      value={""}
                      className={({ focus }) =>
                        `relative cursor-default select-none py-2.5 pl-10 pr-4 transition-colors ${
                          focus
                            ? "bg-neutral-100 dark:bg-neutral-800 text-foreground"
                            : "text-muted"
                        }`
                      }
                    >
                      — Ninguna —
                    </ComboboxOption>
                  )}
                  {filteredSizes.map((size) => (
                    <ComboboxOption
                      key={size}
                      className={({ focus }) =>
                        `relative cursor-default select-none py-2.5 pl-10 pr-4 transition-colors ${
                          focus
                            ? "bg-neutral-100 dark:bg-neutral-800 text-foreground text-bold"
                            : "text-foreground"
                        }`
                      }
                      value={size}
                    >
                      {({ selected, focus }) => (
                        <>
                          <span
                            className={`block truncate ${selected ? "font-black" : "font-medium"}`}
                          >
                            {size}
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

"use client";

import { useState } from "react";
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Transition } from "@headlessui/react";
import { CheckIcon, UserIcon } from "@heroicons/react/20/solid";

interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

interface CustomerSearchProps {
  customers: Customer[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function CustomerSearch({ customers, selectedId, onSelect }: CustomerSearchProps) {
  const [query, setQuery] = useState("");

  const filteredCustomers =
    query === ""
      ? customers
      : customers.filter((c) => {
          const searchStr = `${c.name} ${c.phone || ""}`.toLowerCase();
          return searchStr.includes(query.toLowerCase());
        });

  const selectedCustomer = customers.find(c => c.id === selectedId) || null;

  return (
    <div className="w-full">
      <Combobox 
        value={selectedCustomer} 
        onChange={(customer: Customer | null) => {
          onSelect(customer?.id || "");
        }}
      >
        <div className="relative mt-1">
          <div className="relative w-full cursor-default overflow-hidden rounded-xl bg-card text-left shadow-sm border border-card-border focus-within:ring-2 focus-within:ring-foreground sm:text-sm transition-all">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <UserIcon className="h-4 w-4 text-muted" aria-hidden="true" />
            </div>
            <ComboboxInput
              className="w-full border-none py-2.5 pl-10 pr-10 text-sm leading-5 text-foreground bg-card focus:ring-0 placeholder:text-muted/50 font-medium"
              displayValue={(c: Customer) => c?.name || "Consumidor Final (Anónimo)"}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar cliente por nombre..."
            />
          </div>
          <Transition
            leave="transition ease-in duration-100"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
            afterLeave={() => setQuery("")}
          >
            <ComboboxOptions className="absolute mt-2 max-h-60 w-full overflow-auto rounded-xl bg-card py-2 text-base shadow-2xl border border-card-border focus:outline-none sm:text-sm z-[70] animate-in fade-in zoom-in-95 duration-100">
              <ComboboxOption
                key="anonymous"
                className={({ focus }) =>
                  `relative cursor-default select-none py-3 pl-10 pr-4 transition-colors ${
                    focus ? "bg-neutral-100 dark:bg-neutral-900 text-foreground" : "text-foreground"
                  }`
                }
                value={{ id: "", name: "Consumidor Final (Anónimo)" }}
              >
                {({ selected }) => (
                  <>
                    <span className={`block truncate ${selected ? "font-bold" : "font-medium"}`}>
                      Consumidor Final (Anónimo)
                    </span>
                    {selected ? (
                      <span
                        className="absolute inset-y-0 left-0 flex items-center pl-3 text-foreground"
                      >
                        <CheckIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    ) : null}
                  </>
                )}
              </ComboboxOption>
              
                {filteredCustomers.map((customer) => (
                  <ComboboxOption
                    key={customer.id}
                    className={({ focus }) =>
                      `relative cursor-default select-none py-3 pl-10 pr-4 transition-colors ${
                        focus ? "bg-neutral-100 dark:bg-neutral-900 text-foreground" : "text-foreground"
                      }`
                    }
                    value={customer}
                  >
                    {({ selected }) => (
                      <>
                        <div className="flex justify-between items-center">
                          <span className={`block truncate ${selected ? "font-bold" : "font-medium"}`}>
                            {customer.name}
                          </span>
                          {customer.phone && (
                            <span className="text-[10px] font-black uppercase text-muted tracking-widest">
                              {customer.phone}
                            </span>
                          )}
                        </div>
                        {selected ? (
                          <span
                            className="absolute inset-y-0 left-0 flex items-center pl-3 text-foreground"
                          >
                            <CheckIcon className="h-5 w-5" aria-hidden="true" />
                          </span>
                        ) : null}
                      </>
                    )}
                  </ComboboxOption>
                ))}
            </ComboboxOptions>
          </Transition>
        </div>
      </Combobox>
    </div>
  );
}

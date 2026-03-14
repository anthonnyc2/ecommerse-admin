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
          <div className="relative w-full cursor-default overflow-hidden rounded-md bg-white text-left shadow-sm ring-1 ring-inset ring-neutral-300 focus-within:ring-2 focus-within:ring-inset focus-within:ring-black sm:text-sm">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <UserIcon className="h-4 w-4 text-neutral-400" aria-hidden="true" />
            </div>
            <ComboboxInput
              className="w-full border-0 py-2 pl-10 pr-10 text-sm leading-5 text-neutral-900 focus:ring-0"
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
            <ComboboxOptions className="absolute mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black/5 focus:outline-none sm:text-sm z-40">
              <ComboboxOption
                key="anonymous"
                className={({ focus }) =>
                  `relative cursor-default select-none py-2 pl-10 pr-4 ${
                    focus ? "bg-black text-white" : "text-neutral-900"
                  }`
                }
                value={{ id: "", name: "Consumidor Final (Anónimo)" }}
              >
                {({ selected, focus }) => (
                  <>
                    <span className={`block truncate ${selected ? "font-medium" : "font-normal"}`}>
                      Consumidor Final (Anónimo)
                    </span>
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
              
                {filteredCustomers.map((customer) => (
                  <ComboboxOption
                    key={customer.id}
                    className={({ focus }) =>
                      `relative cursor-default select-none py-2 pl-10 pr-4 ${
                        focus ? "bg-black text-white" : "text-neutral-900"
                      }`
                    }
                    value={customer}
                  >
                    {({ selected, focus }) => (
                      <>
                        <div className="flex justify-between items-center">
                          <span className={`block truncate ${selected ? "font-medium" : "font-normal"}`}>
                            {customer.name}
                          </span>
                          {customer.phone && (
                            <span className={`text-xs ${focus ? "text-neutral-200" : "text-neutral-500"}`}>
                              {customer.phone}
                            </span>
                          )}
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
                ))}
            </ComboboxOptions>
          </Transition>
        </div>
      </Combobox>
    </div>
  );
}

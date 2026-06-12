"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  UserIcon,
  PhoneIcon,
  EnvelopeIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { Customer } from "@/core/domain/entities/Sale";
import CustomerFilters, { CustomerFilterState } from "./CustomerFilters";
import { Button } from "@/components/ui/Button";

interface CustomersClientProps {
  customers: Customer[];
  total: number;
  currentPage: number;
  search: string;
  sortBy: string;
  itemsPerPage: number;
}

export default function CustomersClient({
  customers,
  total,
  currentPage,
  search,
  sortBy,
  itemsPerPage,
}: CustomersClientProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [filters, setFilters] = useState<CustomerFilterState>({
    search,
    sortBy: sortBy as "name" | "recent",
  });

  const handleSetFilters = (newVal: CustomerFilterState) => {
    setFilters(newVal);
  };

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set("q", filters.search);
    if (filters.sortBy !== "name") params.set("sort", filters.sortBy);

    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;

    router.push(url, { scroll: false });
  }, [filters, pathname, router]);

  const totalPages = Math.ceil(total / itemsPerPage);

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    if (filters.search) params.set("q", filters.search);
    if (filters.sortBy !== "name") params.set("sort", filters.sortBy);
    if (page > 1) params.set("page", page.toString());

    const queryString = params.toString();
    const url = queryString ? `${pathname}?${queryString}` : pathname;

    router.push(url);
  };

  return (
    <div className="space-y-2">
      <CustomerFilters filters={filters} setFilters={handleSetFilters} />

      <div className="mt-8 flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-2xl border border-card-border bg-card">
              <table className="min-w-full divide-y divide-card-border">
                <thead className="bg-neutral-50 dark:bg-neutral-900/50 text-muted uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th scope="col" className="py-4 pl-4 pr-3 text-left sm:pl-6">
                      Cliente
                    </th>
                    <th scope="col" className="px-3 py-4 text-left">
                      Contacto
                    </th>
                    <th scope="col" className="relative py-4 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Editar</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border/50">
                  {customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-neutral-50/50 dark:hover:bg-neutral-900/50 transition-colors group"
                    >
                      <td className="whitespace-nowrap py-5 pl-4 pr-3 text-sm sm:pl-6">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 flex-shrink-0 animate-in zoom-in-90 duration-300">
                            <div className="h-full w-full rounded-full bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center border border-card-border group-hover:bg-foreground group-hover:border-foreground transition-colors">
                              <UserIcon className="h-5 w-5 text-muted group-hover:text-background transition-colors" />
                            </div>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-foreground group-hover:text-foreground transition-colors">
                              {customer.name}
                            </span>
                            <span className="text-[10px] text-muted uppercase tracking-tight">
                              Cliente registrado
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-5 text-sm font-medium">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-foreground/80">
                            <EnvelopeIcon className="h-3.5 w-3.5 text-muted" />
                            <span className={customer.email ? "" : "italic text-muted/50"}>
                              {customer.email || "Sin email"}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-foreground/80">
                            <PhoneIcon className="h-3.5 w-3.5 text-muted" />
                            <span className={customer.phone ? "" : "italic text-muted/50"}>
                              {customer.phone || "Sin teléfono"}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="relative whitespace-nowrap py-5 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/customers/${customer.id}/detail`}
                            className="text-muted hover:text-foreground transition-colors p-2 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg inline-flex items-center gap-1 font-bold text-[10px] uppercase tracking-wider"
                          >
                            Detalle
                          </Link>
                          <Link
                            href={`/customers/${customer.id}`}
                            className="text-muted hover:text-foreground transition-colors p-2 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded-lg inline-block"
                          >
                            <svg
                              className="h-5 w-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="h-16 w-16 bg-neutral-50 dark:bg-neutral-900/50 rounded-full flex items-center justify-center border border-card-border">
                            <MagnifyingGlassIcon className="h-8 w-8 text-muted" />
                          </div>
                          <p className="text-sm font-medium text-muted">
                            No encontramos clientes que coincidan con tu búsqueda.
                          </p>
                          <Button
                            onClick={() =>
                              setFilters({
                                search: "",
                                sortBy: "name",
                              })
                            }
                            variant="ghost"
                            size="sm"
                            className="underline underline-offset-4"
                          >
                            Ver todos los clientes
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border border-t-0 border-card-border bg-card mt-2 px-4 py-3 sm:px-6 sm:rounded-b-2xl">
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-end">
                  <div>
                    <p className="text-sm text-muted">
                      Mostrando{" "}
                      <span className="font-black text-foreground">
                        {(currentPage - 1) * itemsPerPage + 1}
                      </span>{" "}
                      a{" "}
                      <span className="font-black text-foreground">
                        {Math.min(currentPage * itemsPerPage, total)}
                      </span>{" "}
                      de <span className="font-black text-foreground">{total}</span> resultados
                    </p>
                  </div>
                  <div>
                    <nav
                      className="isolate inline-flex -space-x-px rounded-xl shadow-sm"
                      aria-label="Pagination"
                    >
                      <Button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        variant="outline"
                        size="icon"
                        className="rounded-r-none rounded-l-xl border-r-0"
                      >
                        <span className="sr-only">Anterior</span>
                        <ChevronLeftIcon className="h-5 w-5" aria-hidden="true" />
                      </Button>

                      {[...Array(totalPages)].map((_, i) => {
                        if (
                          i === 0 ||
                          i === totalPages - 1 ||
                          (i >= currentPage - 2 && i <= currentPage)
                        ) {
                          return (
                            <Button
                              key={i + 1}
                              onClick={() => handlePageChange(i + 1)}
                              variant={currentPage === i + 1 ? "primary" : "outline"}
                              className={`rounded-none border-r-0 last:border-r ${
                                currentPage === i + 1
                                  ? "z-10"
                                  : "text-muted hover:bg-neutral-50 dark:hover:bg-neutral-800"
                              } h-9 px-4 text-sm font-bold`}
                            >
                              {i + 1}
                            </Button>
                          );
                        }

                        if (i === 1 && currentPage > 3) {
                          return (
                            <span
                              key="ellipsis-1"
                              className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-muted ring-1 ring-inset ring-card-border"
                            >
                              ...
                            </span>
                          );
                        }
                        if (i === totalPages - 2 && currentPage < totalPages - 2) {
                          return (
                            <span
                              key="ellipsis-2"
                              className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-muted ring-1 ring-inset ring-card-border"
                            >
                              ...
                            </span>
                          );
                        }

                        return null;
                      })}

                      <Button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        variant="outline"
                        size="icon"
                        className="rounded-l-none rounded-r-xl"
                      >
                        <span className="sr-only">Siguiente</span>
                        <ChevronRightIcon className="h-5 w-5" aria-hidden="true" />
                      </Button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

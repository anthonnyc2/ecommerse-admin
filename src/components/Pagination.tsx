"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface PaginationProps {
  totalPages: number;
  currentPage: number;
}

export function Pagination({ totalPages, currentPage }: PaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createPageURL = (pageNumber: number | string) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", pageNumber.toString());
    return `${pathname}?${params.toString()}`;
  };

  if (totalPages <= 1) return null;

  // Logic to show a limited number of page buttons with ellipsis
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");

      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) pages.push(i);
      }

      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex items-center justify-between px-4 py-4 sm:px-0">
      <div className="flex flex-1 justify-between sm:hidden">
        <Link
          href={createPageURL(currentPage - 1)}
          className={`relative inline-flex items-center rounded-xl border border-card-border bg-card px-4 py-2 text-sm font-bold text-muted transition-all ${
            currentPage <= 1
              ? "pointer-events-none opacity-50"
              : "hover:bg-neutral-50 dark:hover:bg-neutral-900"
          }`}
        >
          Anterior
        </Link>
        <Link
          href={createPageURL(currentPage + 1)}
          className={`relative ml-3 inline-flex items-center rounded-xl border border-card-border bg-card px-4 py-2 text-sm font-bold text-muted transition-all ${
            currentPage >= totalPages
              ? "pointer-events-none opacity-50"
              : "hover:bg-neutral-50 dark:hover:bg-neutral-900"
          }`}
        >
          Siguiente
        </Link>
      </div>
      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-center">
        <div>
          <nav
            className="isolate inline-flex -space-x-px rounded-2xl shadow-sm gap-2"
            aria-label="Pagination"
          >
            <Link
              href={createPageURL(currentPage - 1)}
              className={`relative inline-flex items-center rounded-xl border border-card-border bg-card px-3 py-2 text-sm font-bold text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all ${
                currentPage <= 1 ? "pointer-events-none opacity-30" : ""
              }`}
            >
              <span className="sr-only">Anterior</span>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>

            {getPageNumbers().map((page, index) => (
              <span key={index}>
                {page === "..." ? (
                  <span className="relative inline-flex items-center px-4 py-2 text-sm font-bold text-muted">
                    ...
                  </span>
                ) : (
                  <Link
                    href={createPageURL(page)}
                    className={`relative inline-flex items-center rounded-xl px-4 py-2 text-sm font-black transition-all border ${
                      currentPage === page
                        ? "z-10 bg-black dark:bg-neutral-800 text-white border-transparent shadow-lg scale-110"
                        : "text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 border-card-border bg-card"
                    }`}
                  >
                    {page}
                  </Link>
                )}
              </span>
            ))}

            <Link
              href={createPageURL(currentPage + 1)}
              className={`relative inline-flex items-center rounded-xl border border-card-border bg-card px-3 py-2 text-sm font-bold text-muted hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all ${
                currentPage >= totalPages ? "pointer-events-none opacity-30" : ""
              }`}
            >
              <span className="sr-only">Siguiente</span>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}

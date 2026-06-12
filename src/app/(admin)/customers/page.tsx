import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import Link from "next/link";
import CustomersClient from "./CustomersClient";
import CustomerCsvImportWrapper from "./CustomerCsvImportWrapper";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mi Cartera de Clientes",
};

const ITEMS_PER_PAGE = 10;

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const search = resolvedSearch.q || "";
  const sortBy = (resolvedSearch.sort as "name" | "recent") || "name";
  const currentPage = Number(resolvedSearch.page) || 1;

  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  const { customers, total } = await repository
    .getPaginatedCustomers({
      page: currentPage,
      limit: ITEMS_PER_PAGE,
      search,
      sortBy,
    })
    .catch(() => ({ customers: [], total: 0 }));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="sm:flex sm:items-center sm:justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Mi Cartera de Clientes
          </h1>
          <p className="text-muted mt-1">
            Gestiona tu cartera de clientes y su información de contacto.
          </p>
        </div>
        <div className="mt-6 sm:mt-0 flex items-center justify-end gap-3">
          <CustomerCsvImportWrapper />
          <Link
            href="/customers/new"
            className="inline-flex items-center justify-center rounded-2xl bg-black dark:bg-neutral-800 px-6 py-3 text-sm font-bold text-white shadow-xl hover:bg-neutral-800 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            Nuevo Cliente
          </Link>
        </div>
      </div>

      <CustomersClient
        customers={customers}
        total={total}
        currentPage={currentPage}
        search={search}
        sortBy={sortBy}
        itemsPerPage={ITEMS_PER_PAGE}
      />
    </div>
  );
}

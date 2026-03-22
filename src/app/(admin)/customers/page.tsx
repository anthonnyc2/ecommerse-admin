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

export default async function CustomersPage() {
  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  const customers = await repository.getAllCustomers().catch(() => []);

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

      <CustomersClient customers={customers} />
    </div>
  );
}

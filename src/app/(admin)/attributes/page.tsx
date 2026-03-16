import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import Breadcrumbs from "@/components/Breadcrumbs";
import AttributesClient from "./AttributesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administración de Atributos",
};

export default async function AttributesPage() {
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);

  const [categories, colors] = await Promise.all([
    repository.getAllCategories().catch(() => []),
    repository.getAllColors().catch(() => []),
  ]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700 max-w-5xl mx-auto">
      <Breadcrumbs
        items={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Administración de Atributos" },
        ]}
      />

      <div className="px-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Atributos del Sistema
        </h1>
        <p className="text-muted mt-1">
          Gestiona las categorías de productos y los colores disponibles.
        </p>
      </div>

      <AttributesClient 
        initialCategories={categories} 
        initialColors={colors} 
      />
    </div>
  );
}

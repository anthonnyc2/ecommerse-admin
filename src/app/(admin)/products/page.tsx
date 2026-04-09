import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import Link from "next/link";
import ProductsClient from "./ProductsClient";
import { Button } from "@/components/ui/Button";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Listado de Productos",
};

export default async function ProductsPage() {
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const [products, stock] = await Promise.all([
    repository.getAllProducts().catch(() => []),
    inventoryRepo.getAllStock().catch(() => []),
  ]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="sm:flex sm:items-center sm:justify-between px-1">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Listado de Productos
          </h1>
          <p className="text-muted mt-1">Gestiona tu inventario, variantes y presencia visual.</p>
        </div>
        <div className="mt-6 sm:mt-0 flex items-center gap-4">
          <Button variant="primary" className="px-6 py-3">
            <Link href="/products/new">Nuevo Producto</Link>
          </Button>
        </div>
      </div>

      <ProductsClient products={products} stock={stock} />
    </div>
  );
}

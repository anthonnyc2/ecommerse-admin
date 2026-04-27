import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import InventoryReportClient from "./InventoryReportClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reporte de Inventario | Raquel Boutique",
  description: "Fotografía del inventario actual con filtros avanzados.",
};

export default async function InventoryReportPage() {
  const supabase = await createClient();
  const inventoryRepo = new SupabaseInventoryRepository(supabase);

  const stockItems = await inventoryRepo.getAllStock().catch(() => []);

  return <InventoryReportClient initialStock={stockItems} />;
}

import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { notFound } from "next/navigation";
import VariantDetailClient from "./VariantDetailClient";
import { getCurrentRole, isAdmin } from "@/lib/auth/role";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseInventoryRepository(supabase);
  const detail = await repository.getVariantDetail(id).catch(() => null);

  return {
    title: detail ? `Kardex: ${detail.variantData.sku}` : "Variante no encontrada",
  };
}

interface Props {
  params: Promise<{ id: string }>;
}

export default async function VariantDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseInventoryRepository(supabase);
  const role = await getCurrentRole(supabase);
  const detail = await repository.getVariantDetail(id);

  if (!detail) {
    notFound();
  }

  return <VariantDetailClient detail={detail} canManageStock={isAdmin(role)} />;
}

import { SupabaseInventoryRepository } from "@/infrastructure/supabase/SupabaseInventoryRepository";
import { notFound } from "next/navigation";
import VariantDetailClient from "./VariantDetailClient";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function VariantDetailPage({ params }: Props) {
  const { id } = await params;
  const repository = new SupabaseInventoryRepository();
  const detail = await repository.getVariantDetail(id);

  if (!detail) {
    notFound();
  }

  return <VariantDetailClient detail={detail} />;
}

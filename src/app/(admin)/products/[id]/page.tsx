import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { notFound } from "next/navigation";
import ProductEditClient from "./ProductEditClient";
import { getCurrentRole } from "@/lib/auth/role";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const product = await repository.getProductById(id).catch(() => null);

  return {
    title: product ? `Editar: ${product.name}` : "Producto no encontrado",
  };
}

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const supabase = await createClient();
  const repository = new SupabaseProductRepository(supabase);
  const role = await getCurrentRole(supabase);

  const product = await repository.getProductById(resolvedParams.id).catch(() => null);

  if (!product) {
    notFound();
  }

  return <ProductEditClient product={product} role={role} />;
}

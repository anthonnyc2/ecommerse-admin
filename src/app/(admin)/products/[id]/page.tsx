import { Metadata } from "next";
import { SupabaseProductRepository } from "@/infrastructure/supabase/SupabaseProductRepository";
import { notFound } from "next/navigation";
import ProductEditClient from "./ProductEditClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const repository = new SupabaseProductRepository();
  const product = await repository.getProductById(id).catch(() => null);

  return {
    title: product ? `Editar: ${product.name}` : "Producto no encontrado",
  };
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const repository = new SupabaseProductRepository();

  const product = await repository.getProductById(resolvedParams.id).catch(() => null);

  if (!product) {
    notFound();
  }

  return <ProductEditClient product={product} />;
}

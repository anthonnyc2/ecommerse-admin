import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { notFound } from "next/navigation";
import CustomerDetailClient from "./CustomerDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  const customer = await repository.getCustomerById(id).catch(() => null);

  return {
    title: customer ? `Perfil: ${customer.name}` : "Cliente no encontrado",
  };
}

interface Props {
  params: {
    id: string;
  };
}

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);

  const [customer, sales] = await Promise.all([
    repository.getCustomerById(id),
    repository.getSalesByCustomerId(id).catch(() => []),
  ]);

  if (!customer) {
    notFound();
  }

  return <CustomerDetailClient customer={customer} sales={sales} />;
}

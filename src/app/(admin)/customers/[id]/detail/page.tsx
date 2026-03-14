import { SupabaseSaleRepository } from "@/infrastructure/supabase/SupabaseSaleRepository";
import { notFound } from "next/navigation";
import CustomerDetailClient from "./CustomerDetailClient";

interface Props {
  params: {
    id: string;
  };
}

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({ params }: Props) {
  const { id } = await params;
  const repository = new SupabaseSaleRepository();

  const [customer, sales] = await Promise.all([
    repository.getCustomerById(id),
    repository.getSalesByCustomerId(id).catch(() => []),
  ]);

  if (!customer) {
    notFound();
  }

  return <CustomerDetailClient customer={customer} sales={sales} />;
}

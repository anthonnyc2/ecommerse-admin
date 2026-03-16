import { Metadata } from "next";
import { createClient } from "@/infrastructure/supabase/server";
import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { notFound } from 'next/navigation';
import CustomerForm from '../CustomerForm';
import { updateCustomerAction } from '../actions';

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
    title: customer ? `Editar Perfil: ${customer.name}` : "Cliente no encontrado",
  };
}

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const supabase = await createClient();
  const repository = new SupabaseSaleRepository(supabase);
  const customer = await repository.getCustomerById(resolvedParams.id).catch(() => null);

  if (!customer) notFound();

  return (
    <CustomerForm
      action={updateCustomerAction}
      title="Gestión de Perfil de Cliente"
      submitLabel="Guardar Cambios"
      defaultValues={{
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        note: customer.note,
      }}
      breadcrumbs={[
        { label: 'Mi Cartera de Clientes', href: '/customers' },
        { label: customer.name }
      ]}
    />
  );
}

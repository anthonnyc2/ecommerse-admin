import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { notFound } from 'next/navigation';
import CustomerForm from '../CustomerForm';
import { updateCustomerAction } from '../actions';

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const repository = new SupabaseSaleRepository();
  const customer = await repository.getCustomerById(resolvedParams.id).catch(() => null);

  if (!customer) notFound();

  return (
    <CustomerForm
      action={updateCustomerAction}
      title="Editar Cliente"
      submitLabel="Guardar Cambios"
      defaultValues={{
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        note: customer.note,
      }}
      breadcrumbs={[
        { label: 'Clientes', href: '/customers' },
        { label: customer.name }
      ]}
    />
  );
}

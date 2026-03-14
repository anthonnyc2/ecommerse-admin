import { Metadata } from "next";
import CustomerForm from '../CustomerForm';
import { createCustomerAction } from '../actions';

export const metadata: Metadata = {
  title: "Registro de Nuevo Cliente",
};

export default function NewCustomerPage() {
  return (
    <CustomerForm
      action={createCustomerAction}
      title="Registro de Nuevo Cliente"
      submitLabel="Guardar Cliente"
      breadcrumbs={[
        { label: 'Mi Cartera de Clientes', href: '/customers' },
        { label: 'Registro de Nuevo Cliente' }
      ]}
    />
  );
}

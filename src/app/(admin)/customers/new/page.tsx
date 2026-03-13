import CustomerForm from '../CustomerForm';
import { createCustomerAction } from '../actions';

export default function NewCustomerPage() {
  return (
    <CustomerForm
      action={createCustomerAction}
      title="Agregar Cliente"
      submitLabel="Guardar Cliente"
      breadcrumbs={[
        { label: 'Clientes', href: '/customers' },
        { label: 'Nuevo Cliente' }
      ]}
    />
  );
}

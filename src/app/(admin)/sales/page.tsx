import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const STATUS_FILTERS = [
  { label: 'Todas', value: '' },
  { label: 'Completadas', value: 'COMPLETED' },
  { label: 'Canceladas', value: 'CANCELLED' },
];

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const resolvedSearch = await searchParams;
  const statusFilter = resolvedSearch.status || '';

  const repository = new SupabaseSaleRepository();
  const allSales = await repository.getAllSales().catch(() => []);

  // Apply status filter client-side to avoid adding a parameter to the repository
  const sales = statusFilter
    ? allSales.filter(s => s.status === statusFilter)
    : allSales;

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Ventas &amp; POS</h1>
          <p className="mt-2 text-sm text-neutral-600">
            Registra nuevas ventas físicas y visualiza el historial de transacciones.
          </p>
        </div>
        <div className="mt-4 sm:ml-16 sm:mt-0 sm:flex-none">
          <Link
            href="/sales/new"
            className="block rounded-md bg-black px-3 py-2 text-center text-sm font-semibold text-white shadow-sm hover:bg-neutral-800 transition-colors"
          >
            Nueva Venta (POS)
          </Link>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="border-b border-neutral-200">
        <nav className="-mb-px flex gap-6" aria-label="Filtros de estado">
          {STATUS_FILTERS.map(filter => {
            const isActive = statusFilter === filter.value;
            const href = filter.value ? `/sales?status=${filter.value}` : '/sales';
            const count = filter.value
              ? allSales.filter(s => s.status === filter.value).length
              : allSales.length;
            return (
              <Link
                key={filter.value || 'all'}
                href={href}
                className={`whitespace-nowrap pb-3 px-1 border-b-2 text-sm font-medium transition-colors flex items-center gap-2 ${
                  isActive
                    ? 'border-black text-black'
                    : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {filter.label}
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  isActive ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-600'
                }`}>
                  {count}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flow-root">
        <div className="-mx-4 -my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="inline-block min-w-full py-2 align-middle sm:px-6 lg:px-8">
            <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 sm:rounded-lg border border-neutral-200">
              <table className="min-w-full divide-y divide-neutral-200">
                <thead className="bg-neutral-50">
                  <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-neutral-900 sm:pl-6">ID Venta</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Fecha</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Cliente</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Ítems</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Total</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Pago</th>
                    <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-neutral-900">Estado</th>
                    <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span className="sr-only">Detalles</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 bg-white">
                  {sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-neutral-900 sm:pl-6">
                        <span className="font-mono text-xs bg-neutral-100 px-2 py-1 rounded text-neutral-600">
                          {sale.id.split('-')[0]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                        {new Date(sale.createdAt!).toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-900">
                        {sale.customer?.name ? (
                          <div className="flex flex-col">
                            <span>{sale.customer.name}</span>
                            {sale.customer.email && <span className="text-xs text-neutral-400">{sale.customer.email}</span>}
                          </div>
                        ) : (
                          <span className="text-neutral-400 italic">Venta Anónima</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm text-neutral-500">
                        {sale.items.reduce((acc, item) => acc + item.quantity, 0)} items
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm font-bold text-neutral-900">
                        ${Number(sale.total).toFixed(2)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        <div className="flex flex-col gap-1">
                          {sale.paymentStatus === 'PAID' ? (
                            <span className="inline-flex items-center rounded-md bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-700 ring-1 ring-inset ring-green-600/20 w-fit">
                              Saldado
                            </span>
                          ) : sale.paymentStatus === 'PARTIAL' ? (
                            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 w-fit">
                              Parcial
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700 ring-1 ring-inset ring-red-600/20 w-fit">
                              Pendiente
                            </span>
                          )}
                          
                          {sale.paymentStatus !== 'PAID' && (
                            <span className="text-[10px] font-bold text-red-600 px-1">
                              Faltan: Bs. {(Number(sale.total) - Number(sale.amountPaid)).toFixed(2)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm">
                        {sale.status === 'CANCELLED' ? (
                          <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
                            Cancelada
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                            Completada
                          </span>
                        )}
                      </td>
                      <td className="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                        <Link href={`/sales/${sale.id}`} className="text-blue-600 hover:text-blue-900">
                          Ver Recibo<span className="sr-only">, Venta {sale.id}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}

                  {sales.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-neutral-500">
                        No hay ventas con ese estado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

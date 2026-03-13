import { SupabaseSaleRepository } from '@/infrastructure/supabase/SupabaseSaleRepository';
import { SupabaseProductRepository } from '@/infrastructure/supabase/SupabaseProductRepository';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  // Inicializamos repositorios (en un proyecto más grande usaríamos INyeccion de Dependencias o un Unit of Work)
  const saleRepo = new SupabaseSaleRepository();
  const productRepo = new SupabaseProductRepository();
  
  // Obtenemos datos para el dashboard
  const salesTask = saleRepo.getAllSales().catch(() => []);
  const productsTask = productRepo.getAllProducts().catch(() => []);
  const customersTask = saleRepo.getAllCustomers().catch(() => []);

  const [sales, products, customers] = await Promise.all([salesTask, productsTask, customersTask]);

  // Only consider COMPLETED sales for all metrics and the recent list
  const completedSales = sales.filter(sale => sale.status !== 'CANCELLED');

  // Cálculos básicos
  const totalSalesRevenue = completedSales.reduce((acc, sale) => acc + Number(sale.total), 0);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const totalItemsSold = completedSales.reduce((acc, sale) => acc + sale.items.reduce((sAcc, item) => sAcc + item.quantity, 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Dashboard</h1>
        <p className="text-neutral-500 mt-1">Resumen general de tu negocio.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card Ingresos */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm">
          <dt className="text-sm font-medium text-neutral-500 truncate">Ingresos Totales</dt>
          <dd className="mt-2 text-3xl font-semibold text-neutral-900">${totalSalesRevenue.toFixed(2)}</dd>
        </div>

        {/* Card Ventas */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm">
          <dt className="text-sm font-medium text-neutral-500 truncate">Órdenes Realizadas</dt>
          <dd className="mt-2 text-3xl font-semibold text-neutral-900">{completedSales.length}</dd>
        </div>

        {/* Card Productos */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm">
          <dt className="text-sm font-medium text-neutral-500 truncate">Productos Base</dt>
          <dd className="mt-2 text-3xl font-semibold text-neutral-900">{products.length}</dd>
        </div>

        {/* Card Clientes */}
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm">
          <dt className="text-sm font-medium text-neutral-500 truncate">Clientes Registrados</dt>
          <dd className="mt-2 text-3xl font-semibold text-neutral-900">{customers.length}</dd>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white shadow-sm border border-neutral-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-neutral-200">
            <h3 className="font-semibold text-neutral-900">Últimas Ventas</h3>
          </div>
          <ul className="divide-y divide-neutral-100">
            {completedSales.slice(0, 5).map((sale) => (
              <li key={sale.id} className="p-6 flex justify-between items-center hover:bg-neutral-50 transition-colors">
                <div>
                  <p className="font-medium text-neutral-900">{sale.customer?.name || "Venta anónima"}</p>
                  <p className="text-sm text-neutral-500">{new Date(sale.createdAt!).toLocaleDateString()} • {sale.items.length} ítems</p>
                </div>
                <div className="font-semibold text-neutral-900">
                  ${Number(sale.total).toFixed(2)}
                </div>
              </li>
            ))}
            {completedSales.length === 0 && (
              <li className="p-6 text-center text-neutral-500 text-sm">No hay ventas registradas aún.</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

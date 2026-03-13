import DashboardSkeleton from './DashboardSkeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Dashboard</h1>
        <p className="text-neutral-500 mt-1">Resumen general de tu negocio.</p>
      </div>
      <div className="h-20 bg-neutral-100 rounded-xl animate-pulse"></div>
      <DashboardSkeleton />
    </div>
  );
}

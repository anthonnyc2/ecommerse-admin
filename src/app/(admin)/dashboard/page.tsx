import { Suspense } from "react";
import DashboardFilters from "./DashboardFilters";
import DashboardSkeleton from "./DashboardSkeleton";
import DashboardContent from "./DashboardContent";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            Dashboard
          </h1>
          <p className="text-neutral-500 mt-1">
            Resumen general de tu negocio.
          </p>
        </div>
      </div>

      <DashboardFilters />

      <Suspense key={JSON.stringify(params)} fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={params} />
      </Suspense>
    </div>
  );
}

import React from 'react';

export default function DashboardSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      {/* Metrics Skeleton */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-card p-6 rounded-xl border border-card-border shadow-sm h-32 flex flex-col justify-center">
            <div className="h-4 bg-neutral-100 rounded w-1/2 mb-4"></div>
            <div className="flex items-center gap-2">
              <div className="h-8 bg-neutral-100 rounded w-3/4"></div>
              {/* Spinner in the numbers place */}
              <div className="w-5 h-5 border-2 border-card-border border-t-muted rounded-full animate-spin"></div>
            </div>
          </div>
        ))}
      </div>

      {/* List Skeleton */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-card shadow-sm border border-card-border rounded-xl overflow-hidden h-[400px]">
          <div className="p-6 border-b border-card-border h-16 bg-neutral-50 dark:bg-neutral-900/50"></div>
          <div className="p-6 space-y-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="space-y-2 w-1/2">
                  <div className="h-4 bg-neutral-100 rounded w-3/4"></div>
                  <div className="h-3 bg-neutral-100 rounded w-1/2"></div>
                </div>
                <div className="h-6 bg-neutral-100 rounded w-20"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

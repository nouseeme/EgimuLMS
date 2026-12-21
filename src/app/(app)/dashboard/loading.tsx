import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat dashboard"
      className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7"
    >
      {/* Greeting header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-8 w-44" />
        </div>
        <Skeleton className="h-8 w-36 rounded-[var(--radius)]" />
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4 border-y border-border">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-4 w-28" />
      </div>

      {/* Two-column workspace cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-3">
          <Skeleton className="h-4 w-36" />
          <div className="space-y-2.5 pt-2 border-t border-border">
            <Skeleton className="h-14 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-14 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-14 w-full rounded-[var(--radius)]" />
          </div>
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-2.5 pt-2 border-t border-border">
            <Skeleton className="h-12 w-full rounded-[var(--radius)]" />
            <Skeleton className="h-12 w-full rounded-[var(--radius)]" />
          </div>
        </div>
      </div>
    </div>
  );
}

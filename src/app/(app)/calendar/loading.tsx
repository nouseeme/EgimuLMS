import { Skeleton } from "@/components/ui/skeleton";

export default function CalendarLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat kalender"
      className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-8 w-48 rounded-[var(--radius)]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-7 w-28" />
          </div>
          <Skeleton className="h-[360px] w-full rounded-[var(--radius)]" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-20 w-full rounded-[var(--radius)]" />
          <Skeleton className="h-20 w-full rounded-[var(--radius)]" />
        </div>
      </div>
    </div>
  );
}

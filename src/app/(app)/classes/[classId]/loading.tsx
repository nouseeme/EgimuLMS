import { Skeleton } from "@/components/ui/skeleton";

export default function ClassDetailLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat ruang kelas"
      className="max-w-[1000px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-8 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      {/* 5-tab bar */}
      <div className="flex items-center gap-4 border-b border-border pb-2.5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-24" />
      </div>

      {/* Accordion rows */}
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-[var(--radius)]" />
        <Skeleton className="h-20 w-full rounded-[var(--radius)]" />
      </div>
    </div>
  );
}

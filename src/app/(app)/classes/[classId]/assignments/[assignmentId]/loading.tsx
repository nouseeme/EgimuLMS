import { Skeleton } from "@/components/ui/skeleton";

export default function AssignmentLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat lembar tugas"
      className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5"
    >
      <div className="flex items-center gap-2">
        <Skeleton className="h-7 w-7" />
        <Skeleton className="h-7 w-72 max-w-full" />
      </div>

      {/* Status & action bar */}
      <div className="flex items-center justify-between gap-3 py-2.5 border-y border-border">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-7 w-36" />
      </div>

      {/* Editor + Comment Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-3">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-6 w-2/3 mt-4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
        </div>
        <div className="lg:col-span-4 space-y-3 lg:border-l lg:border-border lg:pl-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-28 w-full rounded-[var(--radius)]" />
          <Skeleton className="h-24 w-full rounded-[var(--radius)]" />
        </div>
      </div>
    </div>
  );
}

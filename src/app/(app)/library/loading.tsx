import { Skeleton } from "@/components/ui/skeleton";

export default function LibraryLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat resource library"
      className="max-w-[1000px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-8 w-36 rounded-[var(--radius)]" />
      </div>
      <div className="flex items-center gap-4 border-b border-border pb-2.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="grid grid-cols-2 sm:flex items-center gap-2">
        <Skeleton className="h-8 w-full sm:w-36" />
        <Skeleton className="h-8 w-full sm:w-36" />
        <Skeleton className="h-8 col-span-2 sm:w-52 sm:ml-auto" />
      </div>
      <div className="divide-y divide-border border-y border-border">
        <div className="py-3.5 flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-64 max-w-[70%]" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-52 max-w-[65%]" />
          <Skeleton className="h-5 w-16" />
        </div>
        <div className="py-3.5 flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-60 max-w-[68%]" />
          <Skeleton className="h-5 w-16" />
        </div>
      </div>
    </div>
  );
}

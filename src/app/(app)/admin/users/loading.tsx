import { Skeleton } from "@/components/ui/skeleton";

export default function AdminUsersLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat direktori pengguna"
      className="max-w-[1080px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-8 w-36 rounded-[var(--radius)]" />
      </div>
      <div className="flex items-center gap-4 border-b border-border pb-2.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="space-y-2.5 pt-1">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

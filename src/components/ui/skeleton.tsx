import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("egimu-skeleton rounded-[var(--radius-sm)]", className)}
    />
  );
}

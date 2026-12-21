import Link from "next/link";
import { Eye, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { UserRole } from "@/db/schema";

export function InspectModeBanner({
  targetUser,
  activeView,
}: {
  targetUser: { id: string; name: string; role: UserRole };
  activeView: "dashboard" | "calendar";
}) {
  return (
    <div className="rounded-[var(--radius)] border border-[var(--badge-amber-border)] bg-[var(--badge-amber-bg)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[12.5px] egimu-panel-enter">
      <div className="flex items-center gap-2 flex-wrap">
        <Eye
          className="h-3.5 w-3.5 text-[var(--badge-amber-fg)] shrink-0"
          strokeWidth={1.7}
        />
        <span className="text-[var(--badge-amber-fg)] font-medium">
          Mode Inspect:
        </span>
        <span className="font-semibold text-foreground">{targetUser.name}</span>
        <Badge tone="amber">{targetUser.role}</Badge>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href={
            activeView === "dashboard"
              ? `/calendar?inspectUserId=${targetUser.id}`
              : `/dashboard?inspectUserId=${targetUser.id}`
          }
          className="font-medium text-primary hover:underline"
        >
          {activeView === "dashboard" ? "Lihat Kalender" : "Lihat Dashboard"}
        </Link>
        <Link
          href={activeView === "dashboard" ? "/dashboard" : "/calendar"}
          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.7} />
          Keluar
        </Link>
      </div>
    </div>
  );
}

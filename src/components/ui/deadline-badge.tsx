"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function formatDueInfo(dueIso: string, nowMs: number) {
  const due = new Date(dueIso);
  if (Number.isNaN(due.getTime())) return null;

  const datePart = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(due);

  const timePart = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(due)
    .replace(".", ":");

  const diffMs = due.getTime() - nowMs;
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  let relative = "";
  let urgency: "overdue" | "soon" | "normal" = "normal";

  if (diffMs < 0) {
    const overdueDays = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60 * 24));
    relative =
      overdueDays === 0 ? "Terlewat hari ini" : `Terlewat ${overdueDays} hari`;
    urgency = "overdue";
  } else if (diffHours < 24) {
    const h = Math.max(1, Math.ceil(diffHours));
    relative = h <= 12 ? `${h} jam lagi` : "Hari ini";
    urgency = "soon";
  } else if (diffDays === 1) {
    relative = "Besok";
    urgency = "soon";
  } else if (diffDays <= 3) {
    relative = `${diffDays} hari lagi`;
    urgency = "soon";
  } else {
    relative = `${diffDays} hari lagi`;
    urgency = "normal";
  }

  return {
    dateTime: `${datePart}, ${timePart}`,
    relative,
    urgency,
  };
}

export function DeadlineBadge({
  dueDateIso,
  isCompleted = false,
  compact = false,
  className,
}: {
  dueDateIso: string | null | undefined;
  isCompleted?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  if (!dueDateIso || nowMs === null) return null;

  const info = formatDueInfo(dueDateIso, nowMs);
  if (!info) return null;

  const tone: "gray" | "amber" | "red" | "green" = isCompleted
    ? "gray"
    : info.urgency === "overdue"
      ? "red"
      : info.urgency === "soon"
        ? "amber"
        : "gray";

  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 text-[11.5px] whitespace-nowrap",
          tone === "red"
            ? "text-[var(--badge-red-fg)] font-medium"
            : tone === "amber"
              ? "text-[var(--badge-amber-fg)] font-medium"
              : "text-subtle-foreground",
          className
        )}
      >
        <CalendarClock className="h-3 w-3 shrink-0" strokeWidth={1.6} />
        <span>
          {info.dateTime} · {info.relative}
        </span>
      </span>
    );
  }

  return (
    <Badge tone={tone} className={className}>
      <CalendarClock className="h-3 w-3 shrink-0" strokeWidth={1.6} />
      <span>
        Deadline {info.dateTime} ({info.relative})
      </span>
    </Badge>
  );
}

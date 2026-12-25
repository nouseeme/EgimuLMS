"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleMaterialProgressAction } from "@/app/(app)/materials/progress-actions";

export function MaterialProgressToggle({
  materialId,
  materialType,
  initialCompleted,
  revalidateTargets,
}: {
  materialId: string;
  materialType: "MATERI" | "VIDEO";
  initialCompleted: boolean;
  revalidateTargets?: string[];
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [isPending, startTransition] = useTransition();

  const doneLabel =
    materialType === "VIDEO" ? "Sudah ditonton" : "Sudah dibaca";
  const undoLabel =
    materialType === "VIDEO"
      ? "Tandai sudah ditonton"
      : "Tandai sudah dibaca";

  function handleToggle() {
    const next = !completed;
    setCompleted(next);
    startTransition(async () => {
      try {
        await toggleMaterialProgressAction({
          materialId,
          completed: next,
          revalidateTargets,
        });
      } catch {
        setCompleted(!next);
        toast.error("Gagal memperbarui status.");
      }
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      className={cn(
        "egimu-press inline-flex items-center gap-1.5 rounded-[var(--radius)] border px-2.5 py-1.5 text-[12.5px] font-medium cursor-pointer transition-colors shrink-0 disabled:opacity-60",
        completed
          ? "border-[var(--badge-green-border)] bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)]"
          : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
      )}
    >
      {completed ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
      ) : (
        <Circle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
      )}
      <span>{completed ? doneLabel : undoLabel}</span>
    </button>
  );
}

"use client";

import { useTransition } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { toggleChecklistItemAction } from "../actions";

export interface ChecklistItemDTO {
  id: string;
  title: string;
  isCompletedByMe: boolean;
  completedBy: { id: string; name: string; image: string | null }[];
}

export function ChecklistWorkspaceClient({
  classId,
  assignmentId,
  items,
}: {
  classId: string;
  assignmentId: string;
  items: ChecklistItemDTO[];
}) {
  const [isPending, startTransition] = useTransition();
  const completedCount = items.filter((i) => i.isCompletedByMe).length;

  function handleToggle(itemId: string, nextCompleted: boolean) {
    startTransition(async () => {
      await toggleChecklistItemAction({
        classId,
        assignmentId,
        checklistItemId: itemId,
        completed: nextCompleted,
      });
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[12.5px] text-muted-foreground pb-2 border-b border-border">
        <span>
          <strong className="text-foreground">
            {completedCount}/{items.length}
          </strong>{" "}
          selesai
        </span>
      </div>

      <div className="divide-y divide-border border-b border-border">
        {items.map((item) => (
          <div
            key={item.id}
            className="py-3.5 flex flex-wrap items-center justify-between gap-4"
          >
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleToggle(item.id, !item.isCompletedByMe)}
              className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer group"
            >
              <span
                className={cn(
                  "mt-0.5 h-4 w-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors",
                  item.isCompletedByMe
                    ? "bg-primary border-primary text-primary-foreground"
                    : "border-input bg-background group-hover:border-foreground/40"
                )}
              >
                {item.isCompletedByMe && (
                  <Check className="h-3 w-3" strokeWidth={2.2} />
                )}
              </span>
              <span
                className={cn(
                  "text-[14px] leading-snug",
                  item.isCompletedByMe
                    ? "line-through text-subtle-foreground"
                    : "text-foreground font-medium"
                )}
              >
                {item.title}
              </span>
            </button>

            {/* Social Completion Indicator (Pola "Like") */}
            <div className="flex items-center gap-2 shrink-0">
              {item.completedBy.length > 0 ? (
                <>
                  <div className="flex -space-x-1.5">
                    {item.completedBy.slice(0, 4).map((u) => (
                      <Avatar
                        key={u.id}
                        name={u.name}
                        image={u.image}
                        size="xs"
                        className="ring-2 ring-background"
                      />
                    ))}
                  </div>
                  <span className="text-[11.5px] text-subtle-foreground">
                    {item.completedBy.length} selesai
                  </span>
                </>
              ) : (
                <span className="text-[11.5px] text-subtle-foreground">
                  Belum ada
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

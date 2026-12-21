import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-1.5 py-0.5 text-[11.5px] font-medium leading-tight whitespace-nowrap",
  {
    variants: {
      tone: {
        gray: "bg-[var(--badge-gray-bg)] text-[var(--badge-gray-fg)] border-[var(--badge-gray-border)]",
        blue: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] border-[var(--badge-blue-border)]",
        green:
          "bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border-[var(--badge-green-border)]",
        amber:
          "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)] border-[var(--badge-amber-border)]",
        red: "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)] border-[var(--badge-red-border)]",
        purple:
          "bg-[var(--badge-purple-bg)] text-[var(--badge-purple-fg)] border-[var(--badge-purple-border)]",
      },
    },
    defaultVariants: {
      tone: "gray",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone, className }))} {...props} />
  );
}

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <div className="relative inline-flex items-center w-full">
      <select
        ref={ref}
        className={cn(
          "block h-9 w-full appearance-none [-webkit-appearance:none] rounded-[var(--radius-sm)] border border-input bg-background pl-2.5 pr-7 py-1.5 text-[13.5px] text-foreground transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50 truncate",
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-subtle-foreground"
        strokeWidth={1.7}
        aria-hidden="true"
      />
    </div>
  );
});
Select.displayName = "Select";

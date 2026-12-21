import { cn, getInitials } from "@/lib/utils";

export function Avatar({
  name,
  image,
  size = "sm",
  className,
}: {
  name: string;
  image?: string | null;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "h-5 w-5 text-[10px]"
      : size === "md"
        ? "h-8 w-8 text-[12px]"
        : "h-6 w-6 text-[11px]";

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt={name}
        loading="lazy"
        decoding="async"
        className={cn(
          "rounded-full object-cover border border-border shrink-0",
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-secondary text-muted-foreground font-semibold border border-border shrink-0 select-none",
        sizeClass,
        className
      )}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

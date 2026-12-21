import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { px: 22, cls: "h-[22px] w-[22px]" },
  md: { px: 28, cls: "h-7 w-7" },
  lg: { px: 32, cls: "h-8 w-8" },
} as const;

export function BrandMark({ size = "md", className }: BrandMarkProps) {
  const { px, cls } = SIZE_MAP[size];
  return (
    <Image
      src="/logo.png"
      alt="Egimu"
      width={px}
      height={px}
      priority
      className={cn("shrink-0 object-contain", cls, className)}
    />
  );
}

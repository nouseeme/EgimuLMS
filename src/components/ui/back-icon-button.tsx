import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function BackIconButton({
  href,
  label = "Kembali",
}: {
  href: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      className="egimu-press inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shrink-0"
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={1.7} />
    </Link>
  );
}

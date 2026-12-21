"use client";

import { useEffect, useState } from "react";
import {
  formatLocalDate,
  formatLocalTimeRangeWithTz,
  formatLocalTimeWithTz,
} from "@/lib/timezone";

export function LocalTime({
  utcIso,
  endUtcIso,
  mode = "time",
  className,
}: {
  utcIso: string;
  endUtcIso?: string;
  mode?: "time" | "range" | "date" | "datetime";
  className?: string;
}) {
  const [text, setText] = useState<string>("");

  useEffect(() => {
    if (mode === "range" && endUtcIso) {
      setText(formatLocalTimeRangeWithTz(utcIso, endUtcIso));
    } else if (mode === "date") {
      setText(formatLocalDate(utcIso));
    } else if (mode === "datetime") {
      setText(`${formatLocalDate(utcIso)} · ${formatLocalTimeWithTz(utcIso)}`);
    } else {
      setText(formatLocalTimeWithTz(utcIso));
    }
  }, [utcIso, endUtcIso, mode]);

  return (
    <span className={className} suppressHydrationWarning>
      {text || "—"}
    </span>
  );
}

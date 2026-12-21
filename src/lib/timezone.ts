/**
 * Helper zona waktu tunggal EgimuLMS (UTC <-> Lokal browser dengan label TZ eksplisit).
 * Semua timestamp disimpan UTC di DB dan selalu ditampilkan dengan singkatan TZ
 * (mis. "19:00 WIB", "20:00 WITA", "15:00 TRT") agar tidak terjadi miskomunikasi Turki-Indonesia.
 */

export function getBrowserTimeZoneLabel(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("id-ID", {
      timeZoneName: "short",
    }).formatToParts(date);
    const tz = parts.find((p) => p.type === "timeZoneName")?.value;
    if (tz) return normalizeTzLabel(tz);
  } catch {
    // fallback
  }
  return "UTC";
}

function normalizeTzLabel(raw: string): string {
  // Normalize common browser outputs like "GMT+3" -> "TRT (GMT+3)" if in Istanbul TZ, or keep crisp label
  const tzName =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "";
  if (tzName === "Europe/Istanbul" && raw.startsWith("GMT+3")) {
    return "TRT";
  }
  if (tzName === "Asia/Jakarta" && raw.startsWith("GMT+7")) {
    return "WIB";
  }
  if (tzName === "Asia/Makassar" && raw.startsWith("GMT+8")) {
    return "WITA";
  }
  if (tzName === "Asia/Jayapura" && raw.startsWith("GMT+9")) {
    return "WIT";
  }
  return raw;
}

export function formatLocalTimeWithTz(utcInput: Date | string): string {
  const date = typeof utcInput === "string" ? new Date(utcInput) : utcInput;
  const hhmm = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
  const tz = getBrowserTimeZoneLabel(date);
  return `${hhmm} ${tz}`;
}

export function formatLocalTimeRangeWithTz(
  startUtc: Date | string,
  endUtc: Date | string
): string {
  const start = typeof startUtc === "string" ? new Date(startUtc) : startUtc;
  const end = typeof endUtc === "string" ? new Date(endUtc) : endUtc;
  const fmt = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const s = fmt.format(start).replace(".", ":");
  const e = fmt.format(end).replace(".", ":");
  const tz = getBrowserTimeZoneLabel(start);
  return `${s}–${e} ${tz}`;
}

export function formatLocalDate(utcInput: Date | string): string {
  const date = typeof utcInput === "string" ? new Date(utcInput) : utcInput;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Mengonversi input tanggal lokal (YYYY-MM-DD) & jam lokal (HH:mm) browser menjadi ISO UTC string.
 */
export function localDateTimeToUtcIso(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const localDate = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return localDate.toISOString();
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

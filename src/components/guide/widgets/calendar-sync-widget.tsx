"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Check, Copy, ExternalLink, Info } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  buildCalendarUrls,
  type DetailedOS,
  type DeviceInfo,
} from "@/lib/device";
import { cn } from "@/lib/utils";

const CALENDAR_STEPS: Record<
  DetailedOS,
  {
    lead: string;
    steps: string[];
    tip: string;
  }
> = {
  ios: {
    lead: "Masukkan jadwal kelas langsung ke aplikasi Calendar bawaan iPhone atau iPad, lengkap dengan link Google Meet-nya.",
    steps: [
      "Ketuk tombol Tambah ke Apple Calendar di bawah, lalu ketuk Subscribe.",
      "Kalau mau cara manual: salin link kalender di bawah → buka aplikasi Calendar → ketuk Calendars → Add Calendar → Add Subscription Calendar → tempel link-nya.",
    ],
    tip: "Kalau satu sesi berjalan lebih dari 1 jam, tiap jamnya otomatis muncul terpisah di kalender lengkap dengan link Meet masing-masing.",
  },
  android: {
    lead: "Hubungkan ke Google Calendar supaya semua jadwal kelas langsung muncul di HP Android kamu.",
    steps: [
      "Ketuk tombol Tambah ke Google Calendar di bawah (nanti terbuka di browser), lalu ketuk Add / Tambahkan.",
      "Kalau mau cara manual: salin link kalender di bawah → buka calendar.google.com lewat browser → klik tanda '+' di bagian Other calendars → pilih From URL → tempel link-nya.",
      "Buka aplikasi Google Calendar di HP, tarik layar ke bawah untuk refresh, dan pastikan kalender EgimuLMS sudah tercentang.",
    ],
    tip: "Aplikasi Google Calendar di HP memang belum punya tombol tambah link langsung, jadi cara tercepatnya lewat browser seperti langkah di atas.",
  },
  macos: {
    lead: "Di Mac, kamu bisa pilih mau pakai Apple Calendar bawaan atau Google Calendar.",
    steps: [
      "Untuk Apple Calendar: klik tombol Apple Calendar di bawah (atau buka aplikasi Calendar, tekan Option + Cmd + S, lalu tempel link kalender).",
      "Untuk Google Calendar: klik tombol Google Calendar di bawah, lalu pilih Add.",
    ],
    tip: "Kalau kamu pakai Apple ID yang sama di Mac dan iPhone/iPad, cukup tambah sekali di Mac saja—nanti di HP otomatis ikut muncul.",
  },
  windows: {
    lead: "Di Windows, kamu bisa masukkan jadwal ke Google Calendar atau Microsoft Outlook.",
    steps: [
      "Untuk Google Calendar: klik tombol Google Calendar di bawah lalu pilih Add.",
      "Untuk Outlook: salin link kalender di bawah → buka Outlook Calendar → pilih Add calendar → Subscribe from web → tempel link-nya → Import.",
      "Pasang pengingat di aplikasi kalendermu (misalnya 15 menit sebelum mulai) supaya tidak telat masuk kelas.",
    ],
    tip: "Link kalender di bawah khusus untuk akunmu sendiri, jadi sebaiknya tidak dibagikan ke orang di luar program.",
  },
};

export function CalendarSyncWidget({
  selectedOs,
  deviceInfo,
  icsUrl,
  onSynced,
}: {
  selectedOs: DetailedOS;
  deviceInfo: DeviceInfo | null;
  icsUrl: string;
  onSynced?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [urls, setUrls] = useState(() => buildCalendarUrls(icsUrl));

  useEffect(() => {
    setUrls(buildCalendarUrls(icsUrl));
  }, [icsUrl]);

  const isViewingCurrentOs = deviceInfo?.detailedOs === selectedOs;
  const guide = CALENDAR_STEPS[selectedOs];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(urls.resolvedHttp);
      setCopied(true);
      onSynced?.();
      toast.success("Link kalender berhasil disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin link. Coba salin manual dari kotak di bawah.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] text-muted-foreground leading-relaxed">
          {guide.lead}
        </p>
        {isViewingCurrentOs && (
          <Badge tone="blue">Perangkat yang kamu pakai</Badge>
        )}
      </div>

      {/* OS-Tailored Subscribe Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {(selectedOs === "ios" || selectedOs === "macos") && (
          <a
            href={urls.appleWebcalUrl}
            onClick={() => onSynced?.()}
            className={cn(buttonVariants({ variant: "primary", size: "md" }))}
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.7} />
            Tambah ke Apple Calendar
          </a>
        )}

        {(selectedOs === "android" ||
          selectedOs === "windows" ||
          selectedOs === "macos") && (
          <a
            href={urls.googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSynced?.()}
            className={cn(
              buttonVariants({
                variant: selectedOs === "macos" ? "outline" : "primary",
                size: "md",
              })
            )}
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.7} />
            Tambah ke Google Calendar
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
        )}
      </div>

      {/* Copyable Personal Calendar Link */}
      <div className="space-y-1.5">
        <span className="block text-[12px] font-medium text-muted-foreground">
          Link kalender pribadimu (untuk cara manual)
        </span>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            aria-label="Link kalender pribadi"
            value={urls.resolvedHttp}
            className="flex-1 h-8 rounded-[var(--radius-sm)] border border-border bg-secondary/50 px-2.5 text-[12px] font-mono text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 min-w-0"
          />
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            {copied ? (
              <span className="egimu-check-enter inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5" strokeWidth={2} />
                Disalin
              </span>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                Salin
              </>
            )}
          </Button>
        </div>
      </div>

      <ol className="space-y-2.5 pt-1">
        {guide.steps.map((step, idx) => (
          <li
            key={idx}
            className="flex items-start gap-2.5 text-[13.5px] text-foreground/90 leading-relaxed"
          >
            <span className="mt-0.5 h-5 w-5 rounded-full bg-secondary text-foreground text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>

      <div className="rounded-[var(--radius)] bg-secondary/60 px-3.5 py-2.5 text-[12.5px] text-muted-foreground flex items-start gap-2 leading-relaxed">
        <Info
          className="h-4 w-4 mt-0.5 shrink-0 text-subtle-foreground"
          strokeWidth={1.6}
        />
        <span>{guide.tip}</span>
      </div>
    </div>
  );
}

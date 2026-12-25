"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Laptop,
  Smartphone,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { buildCalendarUrls, detectDevice, type DeviceOS } from "@/lib/device";

const DEVICE_STEPS: Record<DeviceOS, string[]> = {
  ios: [
    "Ketuk tombol Tambah ke Apple Calendar di atas untuk langganan otomatis 1-klik.",
    "Atau salin link di bawah → buka Calendar → Calendars → Add Calendar → Add Subscription Calendar.",
  ],
  android: [
    "Ketuk Tambah ke Google Calendar di atas (terbuka di browser, lalu ketuk Add).",
    "Atau salin link di bawah → buka calendar.google.com → '+' di Other calendars → From URL → otomatis sinkron ke HP Android.",
  ],
  desktop: [
    "Pilih tombol Apple Calendar atau Google Calendar di atas untuk tambah otomatis.",
    "Atau salin link di bawah: Apple Calendar (Option+Cmd+S) / Google Calendar (Other calendars → From URL).",
  ],
};

export function SyncCalendarContent({ icsUrl }: { icsUrl: string }) {
  const [device, setDevice] = useState<DeviceOS>("desktop");
  const [copied, setCopied] = useState(false);
  const [urls, setUrls] = useState(() => buildCalendarUrls(icsUrl));

  useEffect(() => {
    const info = detectDevice();
    setDevice(info.os);
    setUrls(buildCalendarUrls(icsUrl));
  }, [icsUrl]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(urls.resolvedHttp);
      setCopied(true);
      toast.success("Link kalender disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin link. Mohon coba kembali.");
    }
  }

  return (
    <div className="space-y-4">
      {/* Device toggle (auto-selected from OS, other OS tabs remain accessible) */}
      <div
        role="tablist"
        aria-label="Pilih perangkat"
        className="grid grid-cols-3 gap-1 rounded-[var(--radius-sm)] bg-secondary p-0.5"
      >
        {(
          [
            { id: "ios", label: "iPhone / iPad", icon: Smartphone },
            { id: "android", label: "Android", icon: Smartphone },
            { id: "desktop", label: "Laptop", icon: Laptop },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = device === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDevice(tab.id)}
              className={cn(
                "egimu-press flex items-center justify-center gap-1 rounded-[3px] py-1.5 text-[12px] font-medium cursor-pointer transition-colors",
                active
                  ? "bg-background text-foreground shadow-[var(--shadow-xs)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3 w-3 shrink-0" strokeWidth={1.6} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* One-Click Subscribe Action */}
      <div className="space-y-2">
        {device === "ios" && (
          <a
            href={urls.appleWebcalUrl}
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "w-full justify-center"
            )}
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.7} />
            Tambah ke Apple Calendar (1-Klik)
          </a>
        )}

        {device === "android" && (
          <a
            href={urls.googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "w-full justify-center"
            )}
          >
            <CalendarPlus className="h-4 w-4" strokeWidth={1.7} />
            Tambah ke Google Calendar
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
        )}

        {device === "desktop" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={urls.googleCalendarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "w-full justify-center h-9"
              )}
            >
              <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
              Google Calendar
            </a>
            <a
              href={urls.appleWebcalUrl}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-full justify-center h-9"
              )}
            >
              <CalendarPlus className="h-3.5 w-3.5" strokeWidth={1.7} />
              Apple Calendar
            </a>
          </div>
        )}

        {urls.isLocalhost && (
          <p className="text-[11px] text-subtle-foreground">
            Link 1-klik aktif di domain HTTPS produksi; di lokal gunakan Salin
            Link di bawah.
          </p>
        )}
      </div>

      {/* Copyable Link Fallback */}
      <div className="space-y-1.5">
        <p className="text-[11.5px] font-medium text-muted-foreground">
          Atau salin link langganan (.ics)
        </p>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            readOnly
            aria-label="Link langganan kalender"
            value={urls.resolvedHttp}
            className="flex-1 h-8 rounded-[var(--radius-sm)] border border-border bg-secondary/50 px-2.5 text-[11.5px] font-mono text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 min-w-0"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
          >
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

      {/* Steps */}
      <ol className="space-y-1.5 text-[12px] text-muted-foreground leading-relaxed pt-2.5 border-t border-[var(--border-subtle)]">
        {DEVICE_STEPS[device].map((step, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-0.5 h-4 w-4 rounded-full bg-secondary text-foreground text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function SyncCalendarPopover({ icsUrl }: { icsUrl: string }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="md"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Smartphone className="h-4 w-4" strokeWidth={1.6} />
        Sinkronkan ke Kalender
      </Button>

      {mounted &&
        open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Sinkronkan ke Kalender"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              className="egimu-backdrop-enter fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
              onClick={() => setOpen(false)}
            />
            <div className="egimu-popover-enter origin-bottom sm:origin-center relative z-10 w-full sm:max-w-[420px] max-h-[85vh] overflow-y-auto rounded-t-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] bg-popover p-5 shadow-[var(--shadow-popover)] ring-1 ring-border/50 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground">
                    Sinkronkan ke Kalender
                  </h2>
                  <p className="text-[12px] text-muted-foreground mt-0.5">
                    Jadwal kelas &amp; sesi otomatis diperbarui di perangkatmu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup"
                  className="egimu-press h-7 w-7 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" strokeWidth={1.7} />
                </button>
              </div>

              <SyncCalendarContent icsUrl={icsUrl} />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

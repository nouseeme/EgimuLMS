"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Laptop, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type DeviceTab = "ios" | "android" | "desktop";

const DEVICE_STEPS: Record<DeviceTab, string[]> = {
  ios: [
    "Salin link kalender di atas.",
    "Buka Calendar → Calendars → Add Calendar → Add Subscription Calendar.",
    "Tempel link lalu ketuk Subscribe.",
  ],
  android: [
    "Salin link kalender di atas.",
    "Buka calendar.google.com (desktop/browser) → '+' di Other calendars → From URL.",
    "Tempel link lalu Add calendar — otomatis muncul di HP Android.",
  ],
  desktop: [
    "Salin link kalender di atas.",
    "Apple Calendar: Option+Cmd+S lalu tempel link. Google Calendar: Other calendars → From URL.",
    "Jadwal otomatis sinkron mengikuti zona waktu perangkat.",
  ],
};

export function SyncCalendarPopover({ icsUrl }: { icsUrl: string }) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<DeviceTab>("ios");
  const [copied, setCopied] = useState(false);
  const [resolvedUrl, setResolvedUrl] = useState(icsUrl);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const parsed = new URL(icsUrl);
      if (typeof window !== "undefined") {
        setResolvedUrl(`${window.location.origin}${parsed.pathname}`);
      }
    } catch {
      setResolvedUrl(icsUrl);
    }
  }, [icsUrl]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      setCopied(true);
      toast.success("Link kalender disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin link.");
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="md"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <Smartphone className="h-4 w-4" strokeWidth={1.6} />
        Sinkronkan ke Kalender HP
      </Button>

      {open && (
        <div className="egimu-popover-enter origin-top-left sm:origin-top-right absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-[350px] sm:w-[370px] max-w-[calc(100vw-2rem)] rounded-[var(--radius)] bg-popover shadow-[var(--shadow-popover)] z-50 p-4 space-y-3.5">
          {/* Device toggle */}
          <div
            role="tablist"
            aria-label="Pilih perangkat"
            className="grid grid-cols-3 gap-1 rounded-[var(--radius-sm)] bg-secondary p-0.5"
          >
            {[
              { id: "ios", label: "iPhone", icon: Smartphone },
              { id: "android", label: "Android", icon: Smartphone },
              { id: "desktop", label: "Laptop", icon: Laptop },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = device === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDevice(tab.id as DeviceTab)}
                  className={cn(
                    "egimu-press flex items-center justify-center gap-1 rounded-[3px] py-1.5 text-[12px] font-medium cursor-pointer transition-colors",
                    active
                      ? "bg-background text-foreground shadow-[var(--shadow-xs)]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-3 w-3" strokeWidth={1.6} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Copyable Link */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              readOnly
              aria-label="Link langganan kalender (.ics)"
              value={resolvedUrl}
              className="flex-1 h-8 rounded-[var(--radius-sm)] border border-border bg-secondary/50 px-2.5 text-[11.5px] font-mono text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 min-w-0"
            />
            <Button
              type="button"
              variant="primary"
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

          {/* Steps */}
          <ol className="space-y-1.5 text-[12.5px] text-muted-foreground leading-snug pt-1 border-t border-[var(--border-subtle)]">
            {DEVICE_STEPS[device].map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-0.5 h-4 w-4 rounded-full bg-secondary text-foreground text-[10.5px] font-semibold inline-flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

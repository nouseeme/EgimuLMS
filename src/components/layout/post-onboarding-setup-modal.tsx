"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BellRing,
  Calendar,
  Check,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SyncCalendarContent } from "@/components/calendar/sync-calendar-modal";
import { subscribeToWebPush } from "@/components/notifications/push-subscribe-button";
import { detectDevice, type DeviceInfo } from "@/lib/device";

export const PREVIEW_SETUP_STORAGE_PREFIX = "egimu:preview-setup-shown:";
const PROD_SETUP_STORAGE_PREFIX = "egimu:setup-done:";

export function PostOnboardingSetupModal({
  userId,
  calendarToken,
  hasCompletedOnboarding,
  previewMode,
}: {
  userId: string;
  calendarToken: string;
  hasCompletedOnboarding: boolean;
  previewMode: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"notifications" | "calendar">(
    "notifications"
  );
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [notifState, setNotifState] = useState<
    "idle" | "loading" | "subscribed"
  >("idle");

  useEffect(() => {
    setMounted(true);
    const info = detectDevice();
    setDevice(info);
    if (info.supportsPush && Notification.permission === "granted") {
      setNotifState("subscribed");
    }
  }, []);

  useEffect(() => {
    if (!mounted || !hasCompletedOnboarding) return;
    if (pathname === "/onboarding") return;

    const fromOnboarding = searchParams.get("setup") === "1";

    if (previewMode) {
      const key = `${PREVIEW_SETUP_STORAGE_PREFIX}${userId}`;
      try {
        if (fromOnboarding || !sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, "1");
          setStep("notifications");
          setOpen(true);
        }
      } catch {
        // Ignore storage errors
      }
    } else {
      const key = `${PROD_SETUP_STORAGE_PREFIX}${userId}`;
      try {
        if (fromOnboarding || !localStorage.getItem(key)) {
          setStep("notifications");
          setOpen(true);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [mounted, hasCompletedOnboarding, pathname, previewMode, userId, searchParams]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") handleDismiss();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleDismiss() {
    setOpen(false);
    try {
      if (!previewMode) {
        localStorage.setItem(`${PROD_SETUP_STORAGE_PREFIX}${userId}`, "1");
      }
    } catch {
      // Ignore
    }
    if (searchParams.get("setup") === "1") {
      router.replace(pathname, { scroll: false });
    }
  }

  async function handleEnablePush() {
    setNotifState("loading");
    const res = await subscribeToWebPush();
    if (res.ok) {
      setNotifState("subscribed");
      toast.success("Notifikasi perangkat aktif.");
    } else {
      if (res.isInfo) {
        toast.info(res.error);
      } else {
        toast.error(res.error);
      }
      setNotifState("idle");
    }
  }

  if (!mounted || !open) return null;

  const icsUrl = `/api/calendar/${calendarToken}.ics`;
  const isIosBrowser = device?.os === "ios" && !device.isStandalonePwa;
  const deviceLabel =
    device?.os === "ios"
      ? "iPhone / iPad"
      : device?.os === "android"
        ? "Android"
        : device?.isMac
          ? "Mac"
          : "Desktop";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Awal Perangkat"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="egimu-backdrop-enter fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
        onClick={handleDismiss}
      />

      <div className="egimu-popover-enter origin-bottom sm:origin-center relative z-10 w-full sm:max-w-[440px] max-h-[88vh] overflow-y-auto rounded-t-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] bg-popover p-5 shadow-[var(--shadow-popover)] ring-1 ring-border/50 space-y-4">
        {/* Header + Step Indicator */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-subtle-foreground">
              <span>Langkah {step === "notifications" ? "1" : "2"} dari 2</span>
              <span>·</span>
              <span>Terdeteksi: {deviceLabel}</span>
            </div>
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground flex items-center gap-2">
              {step === "notifications" ? (
                <>
                  <BellRing className="h-4 w-4 text-primary" strokeWidth={1.8} />
                  Aktifkan Notifikasi Perangkat
                </>
              ) : (
                <>
                  <Calendar className="h-4 w-4 text-primary" strokeWidth={1.8} />
                  Sinkronkan Jadwal ke Kalender
                </>
              )}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Tutup"
            className="egimu-press h-7 w-7 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" strokeWidth={1.7} />
          </button>
        </div>

        {/* Step 1: Notifications (Device-Aware + iOS PWA Guide) */}
        {step === "notifications" ? (
          <div className="space-y-4">
            <p className="text-[13px] text-muted-foreground leading-relaxed">
              Dapatkan pengingat sesi kelas, balasan komentar mentor, dan status
              review tugas langsung di perangkatmu.
            </p>

            {isIosBrowser ? (
              <div className="rounded-[var(--radius)] bg-secondary/50 p-3.5 space-y-2.5">
                <p className="text-[12.5px] font-medium text-foreground flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-primary" strokeWidth={1.7} />
                  Pasang EgimuLMS di Home Screen (Khusus iOS)
                </p>
                <p className="text-[12px] text-muted-foreground leading-relaxed">
                  Di iPhone &amp; iPad, Safari mengharuskan aplikasi ditambahkan
                  ke Home Screen terlebih dahulu agar notifikasi dapat bekerja:
                </p>
                <ol className="space-y-2 text-[12px] text-foreground/90">
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 h-4 w-4 rounded-full bg-background text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="inline-flex items-center gap-1 flex-wrap">
                      Ketuk ikon <Share className="h-3.5 w-3.5 inline text-primary" />{" "}
                      <strong>Share</strong> di bar bawah Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 h-4 w-4 rounded-full bg-background text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="inline-flex items-center gap-1 flex-wrap">
                      Pilih <PlusSquare className="h-3.5 w-3.5 inline text-primary" />{" "}
                      <strong>Add to Home Screen</strong> lalu ketuk{" "}
                      <strong>Add</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-0.5 h-4 w-4 rounded-full bg-background text-[10px] font-semibold inline-flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>
                      Buka EgimuLMS dari ikon di Home Screen, lalu aktifkan
                      notifikasi di ikon lonceng.
                    </span>
                  </li>
                </ol>
              </div>
            ) : notifState === "subscribed" ? (
              <div className="rounded-[var(--radius)] bg-[var(--badge-green-bg)] px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-medium text-[var(--badge-green-fg)]">
                <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
                Notifikasi perangkat sudah aktif.
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={notifState === "loading"}
                onClick={handleEnablePush}
                className="w-full justify-center"
              >
                <BellRing className="h-4 w-4" strokeWidth={1.7} />
                {notifState === "loading"
                  ? "Mengaktifkan..."
                  : "Aktifkan Notifikasi Sekarang"}
              </Button>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={handleDismiss}
                className="text-[12.5px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Nanti saja
              </button>
              <Button
                type="button"
                variant={notifState === "subscribed" || isIosBrowser ? "primary" : "outline"}
                size="sm"
                onClick={() => setStep("calendar")}
              >
                Lanjut ke Kalender
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
              </Button>
            </div>
          </div>
        ) : (
          /* Step 2: Calendar Sync */
          <div className="space-y-4">
            <SyncCalendarContent icsUrl={icsUrl} />

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setStep("notifications")}
                className="text-[12.5px] text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Kembali
              </button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleDismiss}
              >
                Selesai
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

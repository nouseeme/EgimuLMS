"use client";

import { useEffect, useState } from "react";
import { BellRing, Check, Share } from "lucide-react";
import { toast } from "sonner";
import { detectDevice, type DeviceInfo } from "@/lib/device";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToWebPush(): Promise<
  | { ok: true }
  | { ok: false; error: string; isInfo?: boolean }
> {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    return {
      ok: false,
      isInfo: true,
      error:
        "Notifikasi perangkat belum tersedia saat ini. Hubungi lms-support@egimu.com untuk bantuan.",
    };
  }

  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return {
      ok: false,
      error:
        "Browser ini belum mendukung notifikasi perangkat. Mohon coba kembali.",
    };
  }

  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      return {
        ok: false,
        error: "Izin notifikasi ditolak. Mohon coba kembali.",
      };
    }

    await navigator.serviceWorker.register("/sw.js");
    const readyReg = await navigator.serviceWorker.ready;

    let sub = await readyReg.pushManager.getSubscription();
    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }

    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
    if (!res.ok) {
      throw new Error("Gagal menyimpan subscription");
    }

    // Schedule a personalized greeting test notification ~10 seconds after activation
    window.setTimeout(async () => {
      try {
        const testRes = await fetch("/api/push/test", { method: "POST" });
        const data = (await testRes.json().catch(() => null)) as {
          sentViaPush?: boolean;
          greeting?: { title: string; body: string; url: string };
        } | null;

        // If server Web Push couldn't deliver (e.g. local/dev), show via Service Worker directly
        if (data && !data.sentViaPush && data.greeting) {
          await readyReg.showNotification(data.greeting.title, {
            body: data.greeting.body,
            icon: "/icon-192.png",
            badge: "/icon-192.png",
            data: { url: data.greeting.url },
          });
        }
      } catch {
        // Non-blocking greeting test
      }
    }, 10_000);

    return { ok: true };
  } catch (err: unknown) {
    const name = (err as { name?: string })?.name;
    if (name === "AbortError") {
      return {
        ok: false,
        error:
          "Layanan push browser sedang nonaktif (mis. Google Push Messaging di Brave). Aktifkan di pengaturan browser lalu mohon coba kembali.",
      };
    }
    return {
      ok: false,
      error: "Gagal mengaktifkan notifikasi perangkat. Mohon coba kembali.",
    };
  }
}

export function PushSubscribeButton() {
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [status, setStatus] = useState<
    "unsupported" | "ios-install" | "idle" | "subscribed" | "loading"
  >("unsupported");

  useEffect(() => {
    const info = detectDevice();
    setDevice(info);

    if (info.os === "ios" && !info.isStandalonePwa) {
      setStatus("ios-install");
      return;
    }
    if (!info.supportsPush) {
      setStatus("unsupported");
      return;
    }
    if (Notification.permission === "granted") {
      setStatus("subscribed");
    } else {
      setStatus("idle");
    }
  }, []);

  if (status === "unsupported") return null;

  async function handleEnablePush() {
    setStatus("loading");
    const res = await subscribeToWebPush();
    if (res.ok) {
      setStatus("subscribed");
      toast.success("Notifikasi perangkat aktif.");
    } else {
      if (res.isInfo) {
        toast.info(res.error);
      } else {
        toast.error(res.error);
      }
      setStatus("idle");
    }
  }

  return (
    <div className="border-t border-border px-3.5 py-2.5 bg-secondary/35">
      {status === "ios-install" ? (
        <p className="text-[11.5px] text-muted-foreground leading-snug flex items-start gap-1.5">
          <Share className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" strokeWidth={1.7} />
          <span>
            Di {device?.os === "ios" ? "iPhone/iPad" : "perangkat ini"}: ketuk{" "}
            <strong className="font-medium text-foreground">Share</strong> →{" "}
            <strong className="font-medium text-foreground">
              Add to Home Screen
            </strong>{" "}
            agar notifikasi bisa aktif.
          </span>
        </p>
      ) : status === "subscribed" ? (
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--badge-green-fg)] font-medium">
          <Check className="h-3.5 w-3.5" strokeWidth={2} />
          Notifikasi perangkat aktif
        </span>
      ) : (
        <button
          type="button"
          disabled={status === "loading"}
          onClick={handleEnablePush}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline cursor-pointer disabled:opacity-60"
        >
          <BellRing className="h-3.5 w-3.5" strokeWidth={1.6} />
          {status === "loading"
            ? "Mengaktifkan..."
            : "Aktifkan notifikasi perangkat"}
        </button>
      )}
    </div>
  );
}

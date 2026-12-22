"use client";

import { useEffect, useState } from "react";
import { BellRing, Check } from "lucide-react";
import { toast } from "sonner";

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

export function PushSubscribeButton() {
  const [status, setStatus] = useState<
    "unsupported" | "idle" | "subscribed" | "loading"
  >("unsupported");

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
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
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      toast.info(
        "Notifikasi perangkat belum tersedia saat ini. Hubungi lms-support@egimu.com untuk bantuan."
      );
      return;
    }

    try {
      setStatus("loading");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        toast.error("Izin notifikasi ditolak.");
        setStatus("idle");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("Gagal menyimpan subscription");

      setStatus("subscribed");
      toast.success("Notifikasi perangkat aktif.");
    } catch {
      toast.error("Gagal mengaktifkan notifikasi perangkat.");
      setStatus("idle");
    }
  }

  return (
    <div className="border-t border-border px-3.5 py-2 bg-secondary/35">
      {status === "subscribed" ? (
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

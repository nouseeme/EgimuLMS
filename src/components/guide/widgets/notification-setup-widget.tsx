"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  Info,
  PlusSquare,
  Share,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { subscribeToWebPush } from "@/components/notifications/push-subscribe-button";
import type { DetailedOS, DeviceInfo } from "@/lib/device";

interface OsNotifGuide {
  lead: string;
  steps: string[];
  osTip: string;
}

const NOTIF_STEPS: Record<DetailedOS, OsNotifGuide> = {
  ios: {
    lead: "Khusus iPhone dan iPad, kamu perlu menaruh EgimuLMS di layar utama (Home Screen) dulu lewat Safari supaya notifikasinya bisa masuk.",
    steps: [
      "Buka lms.egimu.com lewat Safari (jangan pakai Chrome).",
      "Ketuk tombol Share di bagian bawah, lalu pilih Add to Home Screen → Add.",
      "Tutup Safari, lalu buka EgimuLMS dari ikon baru yang muncul di layar utama HP-mu.",
      "Ketuk ikon lonceng di kanan atas (atau tombol di bawah), lalu pilih Allow saat muncul pertanyaan izin.",
    ],
    osTip:
      "Kalau notifikasi belum bunyi juga, cek di Settings iPhone → Notifications → EgimuLMS, pastikan izinnya sudah menyala.",
  },
  android: {
    lead: "Di Android kamu bisa langsung nyalakan notifikasi dari Chrome. Kalau mau lebih praktis, sekalian pasang ikonnya di layar utama HP.",
    steps: [
      "Ketuk tombol Nyalakan Notifikasi di bawah, lalu pilih Allow (Izinkan).",
      "Kalau mau jadi ikon aplikasi di layar utama: ketuk titik tiga (⋮) di pojok kanan atas Chrome → pilih Install app / Tambahkan ke layar utama.",
      "Kalau belum muncul bunyi atau pop-up, cek Settings HP → Apps → Chrome (atau EgimuLMS) → Notifications.",
    ],
    osTip:
      "Kalau HP-mu sering pakai mode hemat baterai, izinkan Chrome atau EgimuLMS tetap berjalan di latar belakang supaya pengingat kelas tidak telat masuk.",
  },
  macos: {
    lead: "Di Mac, cukup nyalakan dari browser yang kamu pakai, lalu pastikan pengaturan notifikasi Mac tidak sedang memblokir browser tersebut.",
    steps: [
      "Klik tombol Nyalakan Notifikasi di bawah, lalu pilih Allow di jendela kecil yang muncul.",
      "Buka System Settings → Notifications → pilih browser kamu (misalnya Chrome atau Safari) dan pastikan Allow Notifications sudah aktif.",
      "Kalau kamu pakai mode Focus atau Do Not Disturb, masukkan browser ke daftar yang tetap boleh kirim notifikasi.",
    ],
    osTip:
      "Kalau pakai Safari di Mac, kamu bisa klik File → Add to Dock supaya EgimuLMS bisa dibuka langsung dari Dock seperti aplikasi biasa.",
  },
  windows: {
    lead: "Di Windows, tinggal izinkan dari Chrome atau Edge, lalu pastikan notifikasi Windows tidak sedang dimatikan.",
    steps: [
      "Klik tombol Nyalakan Notifikasi di bawah, lalu klik Allow di pojok kiri atas browser.",
      "Buka Settings Windows → System → Notifications → pastikan Notifications menyala, lalu cek juga izin untuk Chrome atau Edge.",
      "Pastikan mode Do Not Disturb sedang mati supaya pengingat kelas muncul di pojok kanan bawah layar.",
    ],
    osTip:
      "Kalau kamu pakai browser Brave: buka Settings → Privacy and security, nyalakan dulu 'Use Google services for push messaging', lalu muat ulang halaman ini.",
  },
};

export function NotificationSetupWidget({
  selectedOs,
  deviceInfo,
  onActivated,
}: {
  selectedOs: DetailedOS;
  deviceInfo: DeviceInfo | null;
  onActivated?: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "subscribed">(
    "idle"
  );

  useEffect(() => {
    if (
      deviceInfo?.supportsPush &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      setStatus("subscribed");
    }
  }, [deviceInfo]);

  const isViewingCurrentOs = deviceInfo?.detailedOs === selectedOs;
  const isIosInBrowser =
    isViewingCurrentOs &&
    deviceInfo?.os === "ios" &&
    !deviceInfo.isStandalonePwa;

  async function handleEnablePush() {
    setStatus("loading");
    const res = await subscribeToWebPush();
    if (res.ok) {
      setStatus("subscribed");
      onActivated?.();
      toast.success(
        "Notifikasi sudah menyala! Sebentar lagi ada notifikasi percobaan masuk."
      );
    } else {
      if (res.isInfo) {
        toast.info(res.error);
      } else {
        toast.error(res.error);
      }
      setStatus("idle");
    }
  }

  const guide = NOTIF_STEPS[selectedOs];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13.5px] text-muted-foreground leading-relaxed">
          {guide.lead}
        </p>
        {isViewingCurrentOs && (
          <Badge tone={status === "subscribed" ? "green" : "blue"}>
            {status === "subscribed"
              ? "Sudah aktif di sini"
              : "Perangkat yang kamu pakai"}
          </Badge>
        )}
      </div>

      {isViewingCurrentOs && (
        <div>
          {isIosInBrowser ? (
            <div className="rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] px-3.5 py-2.5 text-[12.5px] text-[var(--badge-blue-fg)] flex items-start gap-2">
              <Smartphone
                className="h-4 w-4 mt-0.5 shrink-0"
                strokeWidth={1.7}
              />
              <span>
                Kamu sekarang lagi buka dari Safari. Taruh dulu di layar utama
                lewat{" "}
                <strong className="font-semibold">
                  <Share className="inline h-3.5 w-3.5 mx-0.5" /> Share →{" "}
                  <PlusSquare className="inline h-3.5 w-3.5 mx-0.5" /> Add to
                  Home Screen
                </strong>
                , terus buka lagi dari ikonnya ya.
              </span>
            </div>
          ) : status === "subscribed" ? (
            <div className="rounded-[var(--radius)] border border-[var(--badge-green-border)] bg-[var(--badge-green-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--badge-green-fg)] flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
              Notifikasi sudah aktif di perangkat ini.
            </div>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={status === "loading"}
              onClick={handleEnablePush}
            >
              <BellRing className="h-4 w-4" strokeWidth={1.7} />
              {status === "loading"
                ? "Menyalakan..."
                : "Nyalakan Notifikasi di Perangkat Ini"}
            </Button>
          )}
        </div>
      )}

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
        <span>{guide.osTip}</span>
      </div>
    </div>
  );
}

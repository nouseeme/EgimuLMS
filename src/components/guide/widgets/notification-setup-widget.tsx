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
    lead: "Khusus iPhone dan iPad, tambahkan EgimuLMS ke layar utama (Home Screen) melalui Safari terlebih dahulu agar notifikasi dapat berjalan.",
    steps: [
      "Buka lms.egimu.com menggunakan Safari (bukan Chrome).",
      "Ketuk tombol Share di bagian bawah layar, lalu pilih Add to Home Screen → Add.",
      "Tutup Safari, lalu buka EgimuLMS melalui ikon baru yang muncul di layar utama.",
      "Ketuk ikon lonceng di kanan atas (atau tombol di bawah), lalu pilih Allow saat diminta izin.",
    ],
    osTip:
      "Jika notifikasi belum muncul, buka Settings iPhone → Notifications → EgimuLMS dan pastikan izin notifikasi sudah aktif.",
  },
  android: {
    lead: "Di Android, notifikasi dapat langsung diaktifkan melalui Chrome. Kamu juga bisa memasang ikonnya di layar utama agar lebih cepat dibuka.",
    steps: [
      "Ketuk tombol Aktifkan Notifikasi di bawah, lalu pilih Allow (Izinkan).",
      "Opsional — untuk memasang ikon di layar utama: ketuk titik tiga (⋮) di pojok kanan atas Chrome → pilih Install app / Tambahkan ke layar utama.",
      "Jika notifikasi belum berbunyi, periksa Settings HP → Apps → Chrome (atau EgimuLMS) → Notifications.",
    ],
    osTip:
      "Apabila perangkat menggunakan mode hemat baterai, kecualikan Chrome atau EgimuLMS agar pengingat kelas tidak tertunda.",
  },
  macos: {
    lead: "Di Mac, aktifkan langsung melalui browser yang digunakan, lalu pastikan pengaturan notifikasi macOS mengizinkan browser tersebut.",
    steps: [
      "Klik tombol Aktifkan Notifikasi di bawah, lalu pilih Allow pada jendela izin browser.",
      "Buka System Settings → Notifications → pilih browser yang dipakai (misalnya Chrome atau Safari) dan pastikan Allow Notifications aktif.",
      "Jika menggunakan mode Focus atau Do Not Disturb, masukkan browser ke daftar aplikasi yang diizinkan.",
    ],
    osTip:
      "Di Safari macOS, kamu juga dapat memilih File → Add to Dock agar EgimuLMS dapat dibuka langsung dari Dock.",
  },
  windows: {
    lead: "Di Windows, aktifkan langsung dari Chrome atau Edge, lalu pastikan notifikasi Windows tidak sedang dinonaktifkan.",
    steps: [
      "Klik tombol Aktifkan Notifikasi di bawah, lalu pilih Allow di pojok kiri atas browser.",
      "Buka Settings Windows → System → Notifications → pastikan Notifications aktif, lalu periksa izin untuk Chrome atau Edge.",
      "Pastikan mode Do Not Disturb dalam keadaan nonaktif agar pengingat kelas tampil di pojok kanan bawah layar.",
    ],
    osTip:
      "Untuk pengguna browser Brave: buka Settings → Privacy and security, aktifkan 'Use Google services for push messaging', lalu muat ulang halaman ini.",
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
        "Notifikasi berhasil diaktifkan. Notifikasi percobaan akan masuk beberapa saat lagi."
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
              ? "Aktif di perangkat ini"
              : "Perangkat saat ini"}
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
                Kamu sedang membuka dari browser Safari. Tambahkan dulu ke layar
                utama melalui{" "}
                <strong className="font-semibold">
                  <Share className="inline h-3.5 w-3.5 mx-0.5" /> Share →{" "}
                  <PlusSquare className="inline h-3.5 w-3.5 mx-0.5" /> Add to
                  Home Screen
                </strong>
                , lalu buka kembali dari ikon tersebut.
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
                ? "Mengaktifkan..."
                : "Aktifkan Notifikasi di Perangkat Ini"}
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

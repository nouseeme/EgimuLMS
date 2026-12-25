"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { completeTourAction } from "@/app/(app)/notifications/actions";
import type { UserRole } from "@/db/schema";

function findVisibleElement(selector: string): Element | undefined {
  const matches = document.querySelectorAll(selector);
  for (const el of matches) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return el;
    }
  }
  return undefined;
}

function buildSteps(role: UserRole): DriveStep[] {
  const rawSteps: {
    selector?: string;
    title: string;
    description: string;
  }[] = [
    {
      selector: "#tour-dashboard-heading",
      title: "Halo! Kenalan sebentar yuk",
      description:
        "Ini halaman Dashboard, tempat kamu lihat ringkasan kegiatan hari ini. Kalau mau langsung pakai tanpa tur, klik tombol X di pojok kanan atas atau tekan Esc kapan saja.",
    },
    role === "MENTEE"
      ? {
          selector: "#tour-tasks-section",
          title: "Tugas yang Belum Selesai",
          description:
            "Semua tugas menulis (LoI/esai) dan checklist berkas yang masih perlu kamu kerjakan bakal nongol di sini biar gampang dipantau.",
        }
      : {
          selector: "#tour-tasks-section",
          title: "Tulisan Mentee yang Perlu Direview",
          description:
            "Begitu mentee mengumpulkan tulisan LoI atau revisinya, daftarnya langsung muncul di sini supaya kamu bisa langsung periksa.",
        },
    {
      selector: "#tour-classes-section",
      title: "Ruang Kelas",
      description:
        role === "MENTEE"
          ? "Klik kelasmu di sini buat masuk Google Meet, baca materi kelas, nonton rekaman, dan kerjakan tugas."
          : "Masuk ke kelas di sini buat bikin jadwal sesi, isi absensi, unggah materi atau video, dan buat tugas baru.",
    },
    {
      selector: '[data-tour="nav-library"]',
      title: "Resource Library (Beda dari Ruang Kelas)",
      description:
        "Kalau Ruang Kelas isinya khusus buat kelasmu, Resource Library adalah tempat materi umum yang bisa dibuka semua peserta—seperti panduan berkas dan contoh esai.",
    },
    {
      selector: '[data-tour="nav-calendar"]',
      title: "Kalender Jadwal",
      description:
        "Semua jadwal kelasmu kumpul di sini. Kamu juga bisa sambungkan ke kalender HP atau laptop biar nggak kelewat sesi.",
    },
    ...(role === "ADMIN"
      ? [
          {
            selector: '[data-tour="nav-admin"]',
            title: "Menu Admin",
            description:
              "Dari sini kamu bisa undang email peserta baru, atur peran, ganti mentor pengganti di sesi tertentu, atau cek tampilan akun peserta lewat Inspect.",
          },
        ]
      : []),
    {
      selector: "#tour-notifications",
      title: "Lonceng Notifikasi",
      description:
        "Klik ikon lonceng buat lihat kabar terbaru—seperti jadwal baru atau balasan komentar—dan nyalakan notifikasi di perangkatmu.",
    },
    {
      selector: '[data-tour="nav-guide"]',
      title: "Panduan Penggunaan",
      description:
        "Kalau suatu saat lupa cara pakai fitur tertentu atau mau atur notifikasi di HP lain, buka saja menu ini kapan pun kamu perlu.",
    },
  ];

  return rawSteps.map((step) => {
    const visibleEl = step.selector
      ? findVisibleElement(step.selector)
      : undefined;
    return {
      ...(visibleEl ? { element: visibleEl } : {}),
      popover: {
        title: step.title,
        description: step.description,
      },
    };
  });
}

export function OnboardingTour({
  shouldRun,
  isReplay = false,
  userRole = "MENTEE",
}: {
  shouldRun: boolean;
  isReplay?: boolean;
  userRole?: UserRole;
}) {
  const router = useRouter();
  const driverRef = useRef<ReturnType<typeof driver> | null>(null);

  useEffect(() => {
    if (!shouldRun) return;

    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;

      const drv = driver({
        showProgress: true,
        allowClose: true,
        showButtons: ["next", "previous", "close"],
        progressText: "{{current}} dari {{total}}",
        nextBtnText: "Lanjut",
        prevBtnText: "Sebelumnya",
        doneBtnText: "Selesai",
        onDestroyed: () => {
          driverRef.current = null;
          completeTourAction().catch(() => {});
          if (isReplay) {
            router.replace("/dashboard", { scroll: false });
          }
        },
        steps: buildSteps(userRole),
      });

      driverRef.current = drv;
      drv.drive();
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (driverRef.current) {
        driverRef.current.destroy();
        driverRef.current = null;
      }
    };
  }, [shouldRun, isReplay, userRole, router]);

  return null;
}

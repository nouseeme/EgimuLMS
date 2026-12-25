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
      title: "Selamat datang di EgimuLMS",
      description:
        "Ini halaman Dashboard untuk melihat ringkasan kegiatan hari ini. Kamu bisa melewati tur ini kapan saja dengan menekan tombol × atau tombol Esc.",
    },
    role === "MENTEE"
      ? {
          selector: "#tour-tasks-section",
          title: "Tugas yang Belum Selesai",
          description:
            "Seluruh tugas menulis (esai, CV, proposal, dll.) dan tugas checklist yang masih perlu kamu kerjakan akan tampil di sini.",
        }
      : {
          selector: "#tour-tasks-section",
          title: "Tulisan Mentee yang Menunggu Review",
          description:
            "Saat mentee mengumpulkan tugas menulis atau pembaruan revisinya, daftarnya akan langsung tampil di sini.",
        },
    {
      selector: "#tour-classes-section",
      title: "Ruang Kelas",
      description:
        role === "MENTEE"
          ? "Buka kelasmu di sini untuk masuk ke Google Meet, membaca materi, menonton rekaman, dan mengerjakan tugas."
          : "Buka kelasmu di sini untuk membuat sesi, mengisi absensi, menambah materi atau video, dan membuat tugas.",
    },
    {
      selector: '[data-tour="nav-library"]',
      title: "Resource Library",
      description:
        "Berbeda dari Ruang Kelas, halaman ini berisi materi umum yang dapat diakses semua peserta—seperti panduan pendaftaran dan contoh esai.",
    },
    {
      selector: '[data-tour="nav-calendar"]',
      title: "Kalender",
      description:
        "Seluruh jadwal kelasmu tersusun di sini. Kamu juga dapat menyambungkannya ke aplikasi kalender di HP atau laptop.",
    },
    ...(role === "ADMIN"
      ? [
          {
            selector: '[data-tour="nav-admin"]',
            title: "Menu Admin",
            description:
              "Gunakan menu ini untuk mengundang peserta baru, mengatur peran, mengalihkan mentor pengganti, serta mengecek tampilan akun peserta lewat Inspect.",
          },
        ]
      : []),
    {
      selector: "#tour-notifications",
      title: "Notifikasi",
      description:
        "Klik ikon lonceng untuk melihat pemberitahuan terbaru dan mengaktifkan notifikasi di perangkatmu.",
    },
    {
      selector: '[data-tour="nav-guide"]',
      title: "Panduan Penggunaan",
      description:
        "Kapan pun kamu membutuhkan bantuan atau ingin melihat cara mengatur notifikasi dan kalender, buka kembali menu ini.",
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

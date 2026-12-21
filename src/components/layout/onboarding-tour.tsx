"use client";

import { useEffect, useRef } from "react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { completeTourAction } from "@/app/(app)/notifications/actions";

export function OnboardingTour({
  shouldRun,
}: {
  shouldRun: boolean;
}) {
  const startedRef = useRef(false);

  useEffect(() => {
    if (!shouldRun || startedRef.current) return;
    startedRef.current = true;

    const timer = window.setTimeout(() => {
      const drv = driver({
        showProgress: true,
        nextBtnText: "Lanjut",
        prevBtnText: "Kembali",
        doneBtnText: "Selesai",
        onDestroyed: () => {
          completeTourAction().catch(() => {});
        },
        steps: [
          {
            element: "#tour-dashboard-heading",
            popover: {
              title: "Selamat Datang di EgimuLMS",
              description:
                "Ringkasan sesi hari ini, tugas yang belum selesai, dan ruang kelas aktifmu ada di sini.",
            },
          },
          {
            element: "#tour-notifications",
            popover: {
              title: "Notifikasi & Push Perangkat",
              description:
                "Hover atau klik ikon lonceng untuk melihat notifikasi terbaru dan mengaktifkan notifikasi di perangkatmu.",
            },
          },
          {
            element: "#tour-classes-section",
            popover: {
              title: "Ruang Kelas",
              description:
                "Masuk ke ruang kelas untuk mengakses sesi Google Meet, materi, rekaman video, dan review Letter of Intent.",
            },
          },
        ],
      });
      drv.drive();
    }, 350);

    return () => window.clearTimeout(timer);
  }, [shouldRun]);

  return null;
}

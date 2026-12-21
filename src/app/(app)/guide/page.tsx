import Link from "next/link";
import { Compass } from "lucide-react";
import type { JSONContent } from "@tiptap/react";
import { requireUser } from "@/lib/auth";
import { buttonVariants } from "@/components/ui/button";
import { DocumentEngine } from "@/components/document-engine/document-engine";

export const metadata = {
  title: "Panduan Penggunaan",
};

const GUIDE_CONTENT: JSONContent = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "1. Ruang Kelas & Zona Waktu" }],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Seluruh jadwal sesi otomatis dikonversi ke zona waktu perangkatmu (WIB, WITA, WIT, atau TRT). Setiap 1 jam terdiri dari 45 menit sesi aktif dan 15 menit istirahat transisi link Google Meet.",
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "2. Sinkronisasi Kalender ke HP (.ics)" }],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", marks: [{ type: "bold" }], text: "iPhone / iPad: " },
                {
                  type: "text",
                  text: "Buka halaman Kalender → klik 'Sinkronkan ke Kalender HP' → Salin link → Calendar → Calendars → Add Subscription Calendar.",
                },
              ],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", marks: [{ type: "bold" }], text: "Android: " },
                {
                  type: "text",
                  text: "Salin link kalender → buka calendar.google.com → '+' di Other calendars → From URL. Jadwal otomatis tampil di aplikasi Google Calendar HP.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [
        { type: "text", text: "3. Pasang sebagai Aplikasi HP & Notifikasi Push (iOS / Android)" },
      ],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", marks: [{ type: "bold" }], text: "iPhone (Safari): " },
                {
                  type: "text",
                  text: "Buka lms.egimu.com di Safari → ketuk tombol Share → pilih 'Add to Home Screen'. Buka aplikasi dari Home Screen lalu klik ikon lonceng → 'Aktifkan notifikasi perangkat'.",
                },
              ],
            },
          ],
        },
        {
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", marks: [{ type: "bold" }], text: "Android (Chrome): " },
                {
                  type: "text",
                  text: "Ketuk menu ⋮ → 'Install app' / 'Tambahkan ke layar utama', lalu aktifkan notifikasi dari ikon lonceng di kanan atas.",
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "4. Penulisan & Review Letter of Intent (LoI)" }],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Mentee dapat mengedit dokumen kapan saja dengan autosave otomatis. Mentor memberikan koreksi dengan menyeleksi teks lalu mengklik ikon komentar mengambang, dan menandai selesai dengan 'Mark as Done'.",
        },
      ],
    },
  ],
};

export default async function GuidePage() {
  await requireUser();

  return (
    <div className="max-w-[740px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Panduan Penggunaan
        </h1>

        <Link
          href="/dashboard?tour=1"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
          Putar Ulang Tur Singkat
        </Link>
      </div>

      <DocumentEngine mode="material-view" initialContent={GUIDE_CONTENT} />
    </div>
  );
}

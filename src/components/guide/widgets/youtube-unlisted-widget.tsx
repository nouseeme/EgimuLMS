"use client";

import { useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  Globe,
  Laptop,
  Lock,
  Smartphone,
  XCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { extractYouTubeVideoId, getYouTubeThumbnail } from "@/lib/youtube";

type UploadPlatform = "laptop" | "phone";

const UPLOAD_STEPS: Record<UploadPlatform, string[]> = {
  laptop: [
    "Buka studio.youtube.com dan masuk dengan akun Google kamu.",
    "Klik tombol Create (Buat) di kanan atas → Upload videos → pilih file rekaman.",
    "Isi judul video yang jelas (misalnya: Sesi 3 — Bedah Esai), lalu klik Next hingga tahap Visibility.",
    "Pilih Unlisted (Tidak Publik), lalu klik Save dan salin tautan video yang muncul.",
  ],
  phone: [
    "Buka aplikasi YouTube di HP, ketuk tombol '+' di bagian bawah → Upload a video.",
    "Pilih video dari galeri, lalu isi judul video.",
    "Ketuk bagian Visibility → ubah dari Public menjadi Unlisted (Tidak Publik).",
    "Ketuk Upload. Setelah selesai, buka videonya → ketuk Share → Copy link.",
  ],
};

export function YouTubeUnlistedWidget() {
  const [platform, setPlatform] = useState<UploadPlatform>("laptop");
  const [testUrl, setTestUrl] = useState("");

  const trimmed = testUrl.trim();
  const parsedId = trimmed ? extractYouTubeVideoId(trimmed) : null;

  return (
    <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
      {/* Visibility Comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="rounded-[var(--radius)] border border-border bg-secondary/35 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-foreground">
            <Globe className="h-3.5 w-3.5 text-subtle-foreground" strokeWidth={1.7} />
            Public (Publik)
          </div>
          <p className="text-[12px] text-muted-foreground leading-snug">
            Muncul di pencarian YouTube untuk semua orang. Kurang sesuai untuk rekaman kelas tertutup.
          </p>
        </div>

        <div className="rounded-[var(--radius)] border border-[var(--badge-green-border)] bg-[var(--badge-green-bg)] p-3 space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--badge-green-fg)]">
              <EyeOff className="h-3.5 w-3.5" strokeWidth={1.8} />
              Unlisted
            </span>
            <Badge tone="green">Disarankan</Badge>
          </div>
          <p className="text-[12px] text-[var(--badge-green-fg)]/90 leading-snug">
            Tidak muncul di pencarian YouTube, namun tetap dapat diputar di ruang kelas.
          </p>
        </div>

        <div className="rounded-[var(--radius)] border border-border bg-secondary/35 p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-foreground">
            <Lock className="h-3.5 w-3.5 text-subtle-foreground" strokeWidth={1.7} />
            Private (Pribadi)
          </div>
          <p className="text-[12px] text-muted-foreground leading-snug">
            Hindari pilihan ini karena peserta tidak akan dapat memutar videonya di portal.
          </p>
        </div>
      </div>

      {/* Platform Switcher */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Pilih cara mengunggah di YouTube"
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-secondary p-0.5"
        >
          {(
            [
              { id: "laptop", label: "Melalui Laptop", icon: Laptop },
              { id: "phone", label: "Melalui HP", icon: Smartphone },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = platform === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPlatform(item.id)}
                className={cn(
                  "egimu-press inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium cursor-pointer transition-colors",
                  active
                    ? "bg-background text-foreground shadow-[var(--shadow-xs)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                {item.label}
              </button>
            );
          })}
        </div>

        <ol className="space-y-2">
          {UPLOAD_STEPS[platform].map((step, i) => (
            <li
              key={i}
              className="flex items-start gap-2.5 text-[13px] text-foreground/90 leading-relaxed"
            >
              <span className="mt-0.5 h-5 w-5 rounded-full bg-secondary text-foreground text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Live Link Checker */}
      <div className="rounded-[var(--radius)] border border-border bg-secondary/30 p-3.5 space-y-2.5">
        <label className="block space-y-1.5">
          <span className="block text-[12px] font-medium text-foreground">
            Periksa tautan YouTube sebelum ditempel ke kelas (opsional):
          </span>
          <Input
            type="url"
            value={testUrl}
            onChange={(e) => setTestUrl(e.target.value)}
            placeholder="Contoh: https://youtu.be/dQw4w9WgXcQ"
            className="bg-background font-mono text-[12.5px]"
          />
        </label>

        {trimmed && parsedId && (
          <div className="flex items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--badge-green-border)] bg-[var(--badge-green-bg)] p-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getYouTubeThumbnail(parsedId)}
              alt="Pratinjau video YouTube"
              className="h-12 w-20 rounded-[var(--radius-sm)] object-cover bg-secondary shrink-0"
            />
            <div className="min-w-0 space-y-0.5">
              <p className="text-[12.5px] font-medium text-[var(--badge-green-fg)] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                Tautan valid dan siap digunakan di ruang kelas
              </p>
              <p className="text-[11.5px] font-mono text-[var(--badge-green-fg)]/80 truncate">
                ID Video: {parsedId}
              </p>
            </div>
          </div>
        )}

        {trimmed && !parsedId && (
          <p className="text-[12px] text-[var(--badge-red-fg)] flex items-center gap-1.5">
            <XCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
            Format tautan belum dikenali. Pastikan kamu menyalinnya langsung
            dari tombol Share YouTube.
          </p>
        )}
      </div>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Check, MessageSquare, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP);

type FlowStageId = "draft" | "submitted" | "revision" | "approved";

interface StageDetail {
  id: FlowStageId;
  label: string;
  tone: "gray" | "blue" | "amber" | "green";
  title: string;
  description: string;
  actionHint: string;
}

const MENTEE_STAGES: StageDetail[] = [
  {
    id: "draft",
    label: "Draft",
    tone: "gray",
    title: "Menulis draf",
    description:
      "Tulis langsung di halaman tugas. Perubahanmu tersimpan otomatis setiap kali kamu berhenti mengetik.",
    actionHint:
      "Jika sudah siap diperiksa, klik tombol Kumpulkan untuk Review di kanan atas.",
  },
  {
    id: "submitted",
    label: "Dikumpulkan",
    tone: "blue",
    title: "Menunggu pemeriksaan mentor",
    description:
      "Mentor menerima pemberitahuan bahwa tulisanmu sudah siap diperiksa. Kamu masih bisa membuka dokumennya kapan saja.",
    actionHint: "Tunggu hingga mentor selesai memberikan catatan.",
  },
  {
    id: "revision",
    label: "Perlu Revisi",
    tone: "amber",
    title: "Membaca catatan & memperbaiki tulisan",
    description:
      "Kalimat yang diberi catatan mentor akan disorot kuning. Klik bagian kuning tersebut untuk membaca komentarnya di sisi kanan.",
    actionHint:
      "Setelah diperbaiki, klik Kirim Pembaruan agar mentor dapat memeriksa ulang.",
  },
  {
    id: "approved",
    label: "Disetujui",
    tone: "green",
    title: "Tulisan disetujui",
    description:
      "Semua revisi sudah sesuai dan tugas menulismu dinyatakan selesai oleh mentor.",
    actionHint: "Kamu tetap bisa membuka dan menyalin hasil akhirnya kapan saja.",
  },
];

const MENTOR_STAGES: StageDetail[] = [
  {
    id: "draft",
    label: "Draft",
    tone: "gray",
    title: "Mentee sedang menulis",
    description:
      "Mentee masih menyusun draf awal. Kamu sudah bisa melihat progresnya dari daftar mentee di halaman tugas jika diperlukan.",
    actionHint: "Biasanya kamu cukup menunggu sampai statusnya menjadi Dikumpulkan.",
  },
  {
    id: "submitted",
    label: "Dikumpulkan",
    tone: "blue",
    title: "Siap diperiksa",
    description:
      "Draf muncul di Dashboard Mentor. Buka dokumennya, lalu cek kartu profil mentee di bagian atas untuk melihat latar belakang dan kampus tujuannya.",
    actionHint: "Blok kalimat yang perlu dikomentari, lalu klik ikon komentar.",
  },
  {
    id: "revision",
    label: "Perlu Revisi",
    tone: "amber",
    title: "Menunggu perbaikan dari mentee",
    description:
      "Mentee menerima notifikasi dan melihat sorotan kuning pada kalimat yang kamu komentari. Kutipan aslinya tetap tersimpan meskipun teksnya diubah.",
    actionHint:
      "Setelah mentee mengirim pembaruan, klik Done pada catatan yang sudah beres.",
  },
  {
    id: "approved",
    label: "Disetujui",
    tone: "green",
    title: "Review selesai",
    description:
      "Ubah status di kanan atas menjadi Disetujui saat tulisan sudah siap. Mentee akan langsung menerima pemberitahuan.",
    actionHint: "Tugas otomatis keluar dari daftar antrean review.",
  },
];

export function ReviewFlowWidget({ mode }: { mode: "mentee" | "mentor" }) {
  const stages = mode === "mentee" ? MENTEE_STAGES : MENTOR_STAGES;
  const [activeIdx, setActiveIdx] = useState<number>(mode === "mentee" ? 0 : 1);
  const [commentPreviewOpen, setCommentPreviewOpen] = useState<boolean>(true);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const { contextSafe } = useGSAP(
    () => {
      if (barRef.current) {
        gsap.set(barRef.current, {
          scaleX: (activeIdx + 1) / stages.length,
        });
      }
    },
    { scope: wrapperRef }
  );

  const selectStage = contextSafe((idx: number) => {
    if (idx === activeIdx) return;
    setActiveIdx(idx);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (barRef.current) {
      if (prefersReduced) {
        gsap.set(barRef.current, { scaleX: (idx + 1) / stages.length });
      } else {
        gsap.to(barRef.current, {
          scaleX: (idx + 1) / stages.length,
          duration: 0.28,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    }

    if (detailRef.current && !prefersReduced) {
      gsap.fromTo(
        detailRef.current,
        { y: 5, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.2,
          ease: "power2.out",
          overwrite: "auto",
          clearProps: "transform,opacity",
        }
      );
    }
  });

  const current = stages[activeIdx];

  return (
    <div
      ref={wrapperRef}
      className="rounded-[var(--radius)] border border-border bg-secondary/30 p-3.5 sm:p-4 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-muted-foreground">
          Coba klik tiap status untuk melihat alurnya:
        </span>
        <span className="text-[11.5px] text-subtle-foreground tabular-nums">
          Tahap {activeIdx + 1} dari {stages.length}
        </span>
      </div>

      {/* Stage Buttons + Progress Line */}
      <div className="space-y-2">
        <div
          role="tablist"
          aria-label="Tahapan status tugas menulis"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {stages.map((st, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectStage(idx)}
                className={cn(
                  "egimu-press flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-[12px] font-medium cursor-pointer transition-colors",
                  active
                    ? "border-foreground bg-background text-foreground shadow-[var(--shadow-xs)]"
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground hover:bg-background"
                )}
              >
                <span className="text-[11px] text-subtle-foreground">
                  {idx + 1}.
                </span>
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="h-1 w-full rounded-full bg-border/80 overflow-hidden">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-primary rounded-full"
          />
        </div>
      </div>

      {/* Stage Detail Card */}
      <div
        ref={detailRef}
        className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone={current.tone}>{current.label}</Badge>
            <span className="text-[13.5px] font-semibold text-foreground">
              {current.title}
            </span>
          </div>
        </div>

        <p className="text-[13px] text-muted-foreground leading-relaxed">
          {current.description}
        </p>

        {/* Interactive Highlight Preview on Revision Stage */}
        {current.id === "revision" && (
          <div className="rounded-[var(--radius-sm)] border border-border bg-secondary/35 p-3 space-y-2">
            <p className="text-[12.5px] text-foreground leading-relaxed">
              &ldquo;Saya tertarik melanjutkan studi karena{" "}
              <button
                type="button"
                onClick={() => setCommentPreviewOpen((o) => !o)}
                className="rounded-[2px] bg-[var(--badge-amber-bg)] border-b-[1.5px] border-[var(--badge-amber-border)] px-1 text-foreground cursor-pointer hover:brightness-95 transition"
              >
                ingin berkontribusi di bidang teknologi
              </button>{" "}
              setelah lulus nanti.&rdquo;
            </p>
            {commentPreviewOpen && (
              <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-border bg-background px-2.5 py-2 text-[12px] text-muted-foreground">
                <MessageSquare
                  className="h-3.5 w-3.5 mt-0.5 text-[var(--badge-amber-fg)] shrink-0"
                  strokeWidth={1.7}
                />
                <span>
                  <strong className="font-medium text-foreground">
                    Catatan Mentor:
                  </strong>{" "}
                  Sebutkan bidang spesifik dan contoh proyek yang pernah kamu
                  kerjakan agar lebih kuat.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Action Hint */}
        <div className="flex items-center gap-2 pt-1 border-t border-[var(--border-subtle)] text-[12px] text-foreground/90">
          {current.id === "approved" ? (
            <Check
              className="h-3.5 w-3.5 text-[var(--badge-green-fg)] shrink-0"
              strokeWidth={2.2}
            />
          ) : (
            <Send
              className="h-3.5 w-3.5 text-primary shrink-0"
              strokeWidth={1.7}
            />
          )}
          <span>{current.actionHint}</span>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  MessageSquare,
  Palette,
  Play,
  Radio,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BrandMark } from "@/components/ui/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type WorkspaceTab = "review" | "attendance" | "library";
type RoleTab = "mentee" | "mentor" | "admin";

interface DemoComment {
  id: string;
  quote: string;
  author: string;
  body: string;
  resolved: boolean;
}

const INITIAL_COMMENTS: DemoComment[] = [
  {
    id: "c1",
    quote: "edge computing for rural clinics",
    author: "Fajar Pratama · Mentor",
    body: "Tambahkan metrik konkret hasil uji coba (latensi atau jumlah pasien) agar dampak riset langsung terukur.",
    resolved: false,
  },
  {
    id: "c2",
    quote: "distributed telemetry systems at ITU",
    author: "Fajar Pratama · Mentor",
    body: "Hubungkan langsung dengan laboratorium atau dosen pembimbing tujuan agar rencana studi lebih tajam.",
    resolved: true,
  },
];

interface AttendanceRow {
  id: string;
  name: string;
  track: string;
  status: "PRESENT" | "EXCUSED" | "ABSENT";
}

const INITIAL_ATTENDANCE: AttendanceRow[] = [
  { id: "m1", name: "Nadia Kusuma", track: "S2 · Computer Eng", status: "PRESENT" },
  { id: "m2", name: "Raka Wijaya", track: "S1 · Industrial Eng", status: "PRESENT" },
  { id: "m3", name: "Aisyah Rahman", track: "S2 · Public Policy", status: "EXCUSED" },
  { id: "m4", name: "Dimas Saputra", track: "S1 · Architecture", status: "PRESENT" },
];

const LIBRARY_ITEMS = [
  {
    id: "l1",
    title: "Kerangka Letter of Intent: Riset, Motivasi & Rencana Kontribusi",
    tag: "Esai & LoI",
    type: "Dokumen",
    replies: 14,
  },
  {
    id: "l2",
    title: "Rekaman Bedah Proposal Riset & Pemilihan Universitas Tujuan",
    tag: "Rekaman",
    type: "Video",
    replies: 8,
  },
  {
    id: "l3",
    title: "Checklist Kelengkapan Berkas, Transkrip & Surat Rekomendasi",
    tag: "Berkas",
    type: "Checklist",
    replies: 19,
  },
  {
    id: "l4",
    title: "Simulasi Pertanyaan Wawancara Panel & Teknik Menjawab Terstruktur",
    tag: "Wawancara",
    type: "Dokumen",
    replies: 11,
  },
];

const ROLE_DATA: Record<
  RoleTab,
  {
    label: string;
    badgeTone: "green" | "blue" | "purple";
    headline: string;
    summary: string;
    highlights: { title: string; detail: string }[];
    previewTitle: string;
    previewRows: { label: string; meta: string; tone: "blue" | "green" | "amber" | "purple" | "gray"; status: string }[];
  }
> = {
  mentee: {
    label: "Mentee",
    badgeTone: "green",
    headline: "Fokus belajar dan revisi dokumen tanpa berpindah aplikasi.",
    summary:
      "Satu ruang kelas yang merangkum jadwal sesi aktif, materi belajar, rekaman video, checklist berkas kolaboratif, hingga editor penulisan dengan umpan balik langsung dari mentor.",
    highlights: [
      {
        title: "Drafting dengan Auto-Save & Riwayat Revisi",
        detail: "Tulis esai atau LoI langsung di kanvas bersih dan lihat setiap sorotan komentar mentor secara kontekstual.",
      },
      {
        title: "Checklist Kolaboratif & Diskusi Q&A",
        detail: "Pantau progres kelengkapan berkas bersama rekan satu cohort dan ajukan pertanyaan langsung di tiap materi.",
      },
      {
        title: "Sinkronisasi Kalender & Notifikasi Instan",
        detail: "Langganan kalender .ics sekali klik serta pengingat otomatis saat sesi baru atau hasil review diterbitkan.",
      },
    ],
    previewTitle: "Dashboard Mentee · YTB Batch 2026",
    previewRows: [
      { label: "Draft Letter of Intent — Bab 2", meta: "2 komentar mentor menunggu revisi", tone: "amber", status: "REVISION" },
      { label: "Checklist Berkas Pendaftaran", meta: "6 dari 8 item selesai", tone: "blue", status: "IN PROGRESS" },
      { label: "Bedah Struktur Riset & CV Akademik", meta: "Sesi aktif · Ruang Grup A", tone: "green", status: "HADIR" },
    ],
  },
  mentor: {
    label: "Mentor",
    badgeTone: "blue",
    headline: "Review tulisan lebih tajam, absensi dan jam mengajar tercatat otomatis.",
    summary:
      "Dirancang untuk mentor yang mengajar lintas kelas maupun sesi pengganti. Sorot kalimat untuk memberi catatan inline, catat kehadiran dalam satu klik, dan kunci jam mengajar tanpa spreadsheet manual.",
    highlights: [
      {
        title: "Inline Highlight & Proteksi Komentar",
        detail: "Sorot frasa spesifik untuk meninggalkan catatan; kutipan asli tetap tersimpan meski teks direvisi mentee.",
      },
      {
        title: "Absensi Optimistik & Kunci Jam Mengajar",
        detail: "Toggle kehadiran tersimpan otomatis (debounced bulk-save) dan rekap jam mengajar terkunci rapi per sesi.",
      },
      {
        title: "Profil Ringkas Mentee di Sisi Review",
        detail: "Akses latar belakang akademik, target jurusan, dan universitas mentee langsung saat meninjau draf.",
      },
    ],
    previewTitle: "Antrean Review & Sesi · Mentor",
    previewRows: [
      { label: "Nadia Kusuma — Letter of Intent", meta: "Target: ITU · Computer Engineering", tone: "blue", status: "SUBMITTED" },
      { label: "Raka Wijaya — Study Plan", meta: "Revisi ke-2 selesai ditinjau", tone: "green", status: "APPROVED" },
      { label: "Sesi Grup A · 2 Jam Mengajar", meta: "Absensi lengkap · 12/12 mentee", tone: "gray", status: "LOCKED" },
    ],
  },
  admin: {
    label: "Admin",
    badgeTone: "purple",
    headline: "Kontrol penuh atas cohort, akses privat, dan transparansi operasional.",
    summary:
      "Kelola seluruh kelas, penugasan mentor utama maupun pengganti, whitelist email secara massal, dan gunakan Inspect Mode untuk melihat pengalaman persis seperti yang dilihat mentor atau mentee.",
    highlights: [
      {
        title: "First-Admin Bootstrap & Whitelist Massal",
        detail: "Akun Google pertama di produksi menjadi Admin utama dan langsung mengunci pendaftaran menjadi privat.",
      },
      {
        title: "Admin Inspect Mode",
        detail: "Tinjau dashboard dan kalender milik mentor atau mentee mana pun secara read-only untuk dukungan cepat.",
      },
      {
        title: "Satu Model Kelas untuk Grup & Privat",
        detail: "Buat kelas kelompok atau mentoring 1-on-1 dengan struktur yang seragam tanpa duplikasi konfigurasi.",
      },
    ],
    previewTitle: "Panel Operasional · Admin",
    previewRows: [
      { label: "Bulk Whitelist Cohort Baru", meta: "42 email diimpor + auto-enroll kelas", tone: "purple", status: "ACTIVE" },
      { label: "Pengalihan Mentor Pengganti", meta: "Sesi 4 · Grup B dialihkan", tone: "blue", status: "ASSIGNED" },
      { label: "Inspect Mode · Nadia Kusuma", meta: "Pratinjau dashboard & kalender", tone: "gray", status: "READ-ONLY" },
    ],
  },
};

const USE_CASES = [
  {
    title: "Mentoring Beasiswa & Aplikasi Kampus",
    description:
      "Dipakai langsung untuk cohort persiapan YTB & TDV — ideal juga untuk LPDP, Fulbright, Chevening, atau bimbingan pascasarjana berbasis review esai intensif.",
    tags: ["Review LoI Inline", "Checklist Berkas", "Profil Akademik"],
  },
  {
    title: "Bootcamp & Akademi Berbasis Cohort",
    description:
      "Satukan jadwal kelas live, rekaman video unlisted, materi terstruktur, dan tanya-jawab berjenjang tanpa biaya platform LMS yang membengkak.",
    tags: ["Unified Classroom", "Resource Library", "2-Level Q&A"],
  },
  {
    title: "Fellowship & Kelompok Riset",
    description:
      "Kelola tinjauan proposal, manuskrip, dan milestone riset bersama antar-fellow dengan riwayat komentar yang tidak hilang saat dokumen disunting.",
    tags: ["Document Engine", "Orphaned Quote", "Peer Checklist"],
  },
  {
    title: "Coaching 1-on-1 & Mentoring Eksekutif",
    description:
      "Model kelas yang sama langsung bekerja untuk sesi privat satu mentee: catat kehadiran, simpan catatan sesi, dan rekap jam mentor secara otomatis.",
    tags: ["1-on-1 & Grup", "Rekap Jam Mentor", "Akses Whitelist"],
  },
];

const CUSTOMIZABILITY_PILLARS = [
  {
    icon: Layers,
    title: "Arsitektur 1 Engine, Multiple Modes",
    detail:
      "Tiga modul inti (<DocumentEngine />, <UnifiedCalendar />, dan sistem notifikasi) dipakai ulang di seluruh portal sehingga perilaku UI konsisten dan mudah diperluas.",
  },
  {
    icon: Palette,
    title: "Token Desain Terpusat di CSS Variables",
    detail:
      "Seluruh palet warna, status pill, tipografi, radius, dan kurva animasi dikendalikan dari satu berkas globals.css — ganti identitas brand dalam hitungan menit.",
  },
  {
    icon: SlidersHorizontal,
    title: "Kurikulum & Program Tanpa Hardcode",
    detail:
      "Timeline program, panduan berkas, hingga template tugas dikelola sebagai Shared Materials dinamis, sehingga portal dapat langsung dipakai ulang untuk batch atau domain baru.",
  },
  {
    icon: Code2,
    title: "Schema Terbuka & Zero-Setup Preview",
    detail:
      "Dibangun di atas Next.js App Router, Drizzle ORM, dan PostgreSQL dengan Preview Mode lokal berbasis PGlite untuk uji coba instan semua peran tanpa konfigurasi eksternal.",
  },
];

export function HomeClient() {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceBodyRef = useRef<HTMLDivElement>(null);
  const rolePanelRef = useRef<HTMLDivElement>(null);

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("review");
  const [comments, setComments] = useState<DemoComment[]>(INITIAL_COMMENTS);
  const [activeCommentId, setActiveCommentId] = useState<string>("c1");
  const [attendance, setAttendance] = useState<AttendanceRow[]>(INITIAL_ATTENDANCE);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [libraryTag, setLibraryTag] = useState<string>("Semua");
  const [roleTab, setRoleTab] = useState<RoleTab>("mentee");

  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Crisp, restrained hero entrance (never from scale(0))
        gsap.from(".hero-stagger", {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.07,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        gsap.from(".hero-canvas", {
          y: 22,
          scale: 0.985,
          opacity: 0,
          duration: 0.8,
          delay: 0.14,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        // 2. Scroll-triggered editorial sections (once, non-blocking)
        gsap.utils.toArray<HTMLElement>(".reveal-section").forEach((section) => {
          gsap.from(section, {
            y: 24,
            opacity: 0,
            duration: 0.7,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: section,
              start: "top 86%",
              once: true,
            },
          });
        });

        // 3. Staggered reveal for use-case & customizability items
        gsap.utils.toArray<HTMLElement>(".stagger-group").forEach((group) => {
          const items = group.querySelectorAll(".stagger-item");
          if (!items.length) return;
          gsap.from(items, {
            y: 16,
            opacity: 0,
            duration: 0.55,
            stagger: 0.06,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 85%",
              once: true,
            },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const handleSwitchWorkspaceTab = contextSafe((nextTab: WorkspaceTab) => {
    if (nextTab === workspaceTab) return;
    setWorkspaceTab(nextTab);
    if (workspaceBodyRef.current) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced) {
        gsap.fromTo(
          workspaceBodyRef.current,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.22,
            ease: "power2.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          }
        );
      }
    }
  });

  const handleSwitchRole = contextSafe((nextRole: RoleTab) => {
    if (nextRole === roleTab) return;
    setRoleTab(nextRole);
    if (rolePanelRef.current) {
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced) {
        gsap.fromTo(
          rolePanelRef.current,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.24,
            ease: "power2.out",
            overwrite: "auto",
            clearProps: "transform,opacity",
          }
        );
      }
    }
  });

  const toggleCommentResolved = (id: string) => {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c))
    );
  };

  const cycleAttendance = (id: string) => {
    setAttendance((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const next =
          row.status === "PRESENT"
            ? "EXCUSED"
            : row.status === "EXCUSED"
              ? "ABSENT"
              : "PRESENT";
        return { ...row, status: next };
      })
    );
  };

  const markAllPresent = () => {
    setAttendance((prev) => prev.map((r) => ({ ...r, status: "PRESENT" })));
  };

  const presentCount = attendance.filter((r) => r.status === "PRESENT").length;
  const unresolvedCount = comments.filter((c) => !c.resolved).length;
  const activeComment =
    comments.find((c) => c.id === activeCommentId) ?? comments[0];

  const filteredLibrary = LIBRARY_ITEMS.filter((item) => {
    const matchTag = libraryTag === "Semua" || item.tag === libraryTag;
    const matchQuery =
      !libraryQuery.trim() ||
      item.title.toLowerCase().includes(libraryQuery.toLowerCase()) ||
      item.tag.toLowerCase().includes(libraryQuery.toLowerCase());
    return matchTag && matchQuery;
  });

  const currentRole = ROLE_DATA[roleTab];

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-background text-foreground flex flex-col"
    >
      {/* Minimal Sticky Navigation */}
      <header className="sticky top-0 z-30 h-14 bg-background/95 backdrop-blur-xs border-b border-[var(--border-subtle)]">
        <div className="max-w-[1120px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 group">
            <BrandMark size="md" />
            <span className="text-[14.5px] font-semibold tracking-[-0.015em]">
              EgimuLMS
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-[13px] text-muted-foreground"
          >
            <a
              href="#fitur"
              className="hover:text-foreground transition-colors"
            >
              Fitur Utama
            </a>
            <a
              href="#peran"
              className="hover:text-foreground transition-colors"
            >
              Alur Peran
            </a>
            <a
              href="#use-case"
              className="hover:text-foreground transition-colors"
            >
              Use Case
            </a>
            <a
              href="#kustomisasi"
              className="hover:text-foreground transition-colors"
            >
              Kustomisasi
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "rounded-full px-3.5"
              )}
            >
              Masuk
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ===================================================================
            SECTION 1: FIRST VIEWPORT — THESIS + LIVE INTERACTIVE WORKSPACE
           =================================================================== */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Thesis & Primary Action */}
            <div className="lg:col-span-5 lg:pt-4 space-y-5">
              <h1 className="hero-stagger text-[34px] sm:text-[44px] font-bold tracking-[-0.032em] leading-[1.1] text-foreground text-balance">
                Satu ruang kerja tenang untuk mentoring berbasis cohort.
              </h1>

              <p className="hero-stagger text-[15.5px] text-muted-foreground leading-[1.65] max-w-[46ch]">
                Satukan ruang kelas, review dokumen inline layaknya Google Docs,
                absensi sesi, resource library, dan manajemen akses privat dalam
                satu portal yang cepat dan mudah dikustomisasi.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "lg" }),
                    "rounded-full px-5 h-10 text-[14px]"
                  )}
                >
                  Masuk ke Portal
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <a
                  href="#fitur"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-full px-4 h-10 text-[14px]"
                  )}
                >
                  Lihat Kemampuan
                </a>
              </div>

              <div className="hero-stagger pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-subtle-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Akses Cohort Privat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Editor & Review Inline
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Modular & Open-Schema
                </span>
              </div>
            </div>

            {/* Right: Live Interactive Product Surface */}
            <div className="hero-canvas lg:col-span-7">
              <div className="rounded-[var(--radius-lg)] border border-border bg-background shadow-[var(--shadow-popover)] overflow-hidden">
                {/* Workspace Window Chrome + Mode Tabs */}
                <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-secondary/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandMark size="sm" />
                    <span className="text-[12.5px] font-semibold text-foreground truncate">
                      Cohort Fellowship 2026 — Grup A
                    </span>
                  </div>

                  {/* Interactive Demo Mode Switcher */}
                  <div
                    role="tablist"
                    aria-label="Coba tampilan workspace"
                    className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-background p-0.5 border border-border"
                  >
                    {(
                      [
                        { id: "review", label: "Review Dokumen", icon: FileText },
                        { id: "attendance", label: "Sesi & Absensi", icon: ClipboardCheck },
                        { id: "library", label: "Library", icon: BookOpen },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = workspaceTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSwitchWorkspaceTab(tab.id)}
                          className={cn(
                            "egimu-press inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1 text-[11.5px] font-medium cursor-pointer",
                            active
                              ? "bg-foreground text-background shadow-[var(--shadow-xs)]"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Icon className="h-3 w-3" strokeWidth={1.8} />
                          <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive Workspace Content */}
                <div ref={workspaceBodyRef} className="p-4 sm:p-5 min-h-[340px]">
                  {workspaceTab === "review" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-semibold text-foreground">
                              Draft Letter of Intent — Nadia Kusuma
                            </span>
                            <Badge tone={unresolvedCount === 0 ? "green" : "amber"}>
                              {unresolvedCount === 0 ? "APPROVED" : "REVISION"}
                            </Badge>
                          </div>
                          <p className="text-[12px] text-subtle-foreground mt-0.5">
                            Klik sorotan teks atau tombol Selesai untuk mencoba alur review inline.
                          </p>
                        </div>
                        <span className="text-[11.5px] text-subtle-foreground tabular-nums">
                          {comments.length - unresolvedCount}/{comments.length} catatan selesai
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                        {/* Document Canvas */}
                        <div className="sm:col-span-7 space-y-3 text-[13.5px] leading-[1.7] text-foreground/90">
                          <p>
                            My undergraduate research focused on{" "}
                            <button
                              type="button"
                              onClick={() => setActiveCommentId("c1")}
                              className={cn(
                                "inline rounded-[2px] px-1 text-left cursor-pointer transition-colors",
                                comments[0].resolved
                                  ? "bg-[var(--badge-green-bg)] text-foreground"
                                  : "bg-[var(--badge-amber-bg)] border-b border-[var(--badge-amber-border)] text-foreground",
                                activeCommentId === "c1" && "ring-1 ring-primary/50"
                              )}
                            >
                              edge computing for rural clinics
                            </button>{" "}
                            across Eastern Indonesia, reducing diagnostic wait times
                            for community health workers.
                          </p>
                          <p>
                            Through the graduate program in{" "}
                            <button
                              type="button"
                              onClick={() => setActiveCommentId("c2")}
                              className={cn(
                                "inline rounded-[2px] px-1 text-left cursor-pointer transition-colors",
                                comments[1].resolved
                                  ? "bg-[var(--badge-green-bg)] text-foreground"
                                  : "bg-[var(--badge-amber-bg)] border-b border-[var(--badge-amber-border)] text-foreground",
                                activeCommentId === "c2" && "ring-1 ring-primary/50"
                              )}
                            >
                              distributed telemetry systems at ITU
                            </button>
                            , I aim to scale low-bandwidth medical monitoring for
                            underserved regions.
                          </p>
                        </div>

                        {/* Inline Review Rail */}
                        <div className="sm:col-span-5 rounded-[var(--radius)] bg-secondary/60 p-3 space-y-2.5 border border-[var(--border-subtle)]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-foreground truncate">
                              {activeComment.author}
                            </span>
                            <Badge tone={activeComment.resolved ? "green" : "amber"}>
                              {activeComment.resolved ? "Done" : "Open"}
                            </Badge>
                          </div>
                          <p className="text-[11.5px] italic text-subtle-foreground border-l-2 border-border pl-2 line-clamp-1">
                            “{activeComment.quote}”
                          </p>
                          <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                            {activeComment.body}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleCommentResolved(activeComment.id)}
                            className={cn(
                              buttonVariants({
                                variant: activeComment.resolved ? "outline" : "primary",
                                size: "sm",
                              }),
                              "w-full mt-1"
                            )}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {activeComment.resolved
                              ? "Buka Kembali Catatan"
                              : "Tandai Selesai (Done)"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {workspaceTab === "attendance" && (
                    <div className="space-y-3.5">
                      {/* Active Live Session Bar */}
                      <div className="rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--badge-blue-fg)]">
                            <Radio className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                            <span>Sesi 4 · Jam 1 — Bedah Proposal & Esai</span>
                          </div>
                          <p className="text-[12px] text-muted-foreground mt-0.5">
                            Klik status mentee untuk mencoba absensi optimistik.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={markAllPresent}
                            className={buttonVariants({ variant: "outline", size: "sm" })}
                          >
                            Hadir Semua
                          </button>
                          <button
                            type="button"
                            onClick={() => setSessionLocked((v) => !v)}
                            className={buttonVariants({
                              variant: sessionLocked ? "secondary" : "primary",
                              size: "sm",
                            })}
                          >
                            {sessionLocked ? "Jam Terkunci" : "Selesaikan Sesi"}
                          </button>
                        </div>
                      </div>

                      {/* Roll-call Rows */}
                      <div className="divide-y divide-[var(--border-subtle)] border border-border rounded-[var(--radius)] overflow-hidden">
                        {attendance.map((row) => {
                          const tone =
                            row.status === "PRESENT"
                              ? "green"
                              : row.status === "EXCUSED"
                                ? "amber"
                                : "red";
                          const label =
                            row.status === "PRESENT"
                              ? "Hadir"
                              : row.status === "EXCUSED"
                                ? "Izin"
                                : "Absen";
                          return (
                            <div
                              key={row.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-background hover:bg-secondary/40 transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-foreground truncate">
                                  {row.name}
                                </p>
                                <p className="text-[11.5px] text-subtle-foreground truncate">
                                  {row.track}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => cycleAttendance(row.id)}
                                className="egimu-press cursor-pointer"
                                aria-label={`Ubah status kehadiran ${row.name}`}
                              >
                                <Badge tone={tone}>{label}</Badge>
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between text-[12px] text-subtle-foreground pt-0.5 tabular-nums">
                        <span>
                          Kehadiran: <strong className="text-foreground">{presentCount}/{attendance.length}</strong> mentee
                        </span>
                        <span>
                          {sessionLocked
                            ? "Rekap jam mengajar mentor terkunci"
                            : "Auto-save aktif · perubahan tersimpan otomatis"}
                        </span>
                      </div>
                    </div>
                  )}

                  {workspaceTab === "library" && (
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[180px]">
                          <Search className="h-3.5 w-3.5 text-subtle-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={libraryQuery}
                            onChange={(e) => setLibraryQuery(e.target.value)}
                            placeholder="Cari materi, panduan, atau rekaman..."
                            aria-label="Cari di demo Resource Library"
                            className="w-full h-8 pl-8 pr-3 rounded-[var(--radius)] border border-border bg-background text-[12.5px] text-foreground placeholder:text-subtle-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {["Semua", "Esai & LoI", "Rekaman", "Berkas"].map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setLibraryTag(tag)}
                              className={cn(
                                "egimu-press rounded-full px-2.5 py-1 text-[11.5px] font-medium border cursor-pointer",
                                libraryTag === tag
                                  ? "bg-foreground text-background border-foreground"
                                  : "bg-background text-muted-foreground border-border hover:bg-secondary"
                              )}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="divide-y divide-[var(--border-subtle)] border border-border rounded-[var(--radius)] overflow-hidden">
                        {filteredLibrary.length > 0 ? (
                          filteredLibrary.map((item) => (
                            <div
                              key={item.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-background hover:bg-secondary/40 transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-foreground truncate">
                                  {item.title}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge tone="blue">{item.tag}</Badge>
                                  <span className="text-[11.5px] text-subtle-foreground">
                                    {item.type}
                                  </span>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[11.5px] text-subtle-foreground shrink-0 tabular-nums">
                                <MessageSquare className="h-3 w-3" />
                                {item.replies}
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="px-4 py-8 text-center text-[12.5px] text-subtle-foreground">
                            Tidak ada materi yang cocok dengan kata kunci tersebut.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 2: CORE CAPABILITIES (ASYMMETRIC EDITORIAL SHOWCASE)
           =================================================================== */}
        <section
          id="fitur"
          className="border-t border-border bg-secondary/35 scroll-mt-14"
        >
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-16">
            <div className="reveal-section max-w-[62ch] space-y-2.5">
              <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                Dibangun untuk mentoring yang intensif, bukan sekadar portal video pasif.
              </h2>
              <p className="text-[15px] text-muted-foreground leading-relaxed">
                Banyak LMS hanya menaruh video dan kuis pilihan ganda. EgimuLMS
                dirancang dari kebutuhan nyata program mentoring: penulisan
                berulang, sesi kelas terstruktur, dan diskusi dua arah.
              </p>
            </div>

            {/* Capability 1: DocumentEngine */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <FileText className="h-4 w-4" strokeWidth={1.8} />
                  <span>Document Engine & Inline Review</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Tulis, sorot kalimat, dan selesaikan revisi di kanvas yang sama.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Mentee menulis draf langsung dengan editor Tiptap yang bersih
                  (mendukung heading, daftar, dan tabel). Mentor cukup menyorot
                  kalimat tertentu untuk meninggalkan komentar inline—tanpa perlu
                  berbagi tautan Google Docs terpisah.
                </p>
                <ul className="space-y-2 pt-1 text-[13.5px] text-foreground/90">
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Kutipan asli tetap terjaga meski teks disunting atau dihapus (orphaned-quote protection).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Validasi server memastikan hanya mentor yang dapat menandai catatan sebagai selesai.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Template tugas otomatis tersalin saat mentee mulai mengerjakan draf pertama.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-7 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-foreground">
                      Alur Status Penulisan
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="gray">DRAFT</Badge>
                    <ArrowRight className="h-3 w-3 text-subtle-foreground" />
                    <Badge tone="blue">SUBMITTED</Badge>
                    <ArrowRight className="h-3 w-3 text-subtle-foreground" />
                    <Badge tone="amber">REVISION</Badge>
                    <ArrowRight className="h-3 w-3 text-subtle-foreground" />
                    <Badge tone="green">APPROVED</Badge>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                  <div className="rounded-[var(--radius)] bg-secondary/60 p-3.5 space-y-1.5">
                    <p className="font-semibold text-foreground">
                      Mode Penulisan & Pembacaan
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      Satu mesin editor yang sama menggerakkan penulisan materi,
                      panduan penggunaan, instruksi tugas, dan ruang review LoI.
                    </p>
                  </div>
                  <div className="rounded-[var(--radius)] bg-secondary/60 p-3.5 space-y-1.5">
                    <p className="font-semibold text-foreground">
                      Profil Mentee Kontekstual
                    </p>
                    <p className="text-muted-foreground leading-relaxed">
                      Kartu ringkasan latar belakang akademik dan target studi
                      muncul di samping editor agar feedback mentor selalu relevan.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Capability 2: Unified Classrooms & Session Operations */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <span className="text-[13px] font-semibold text-foreground">
                    Struktur Ruang Kelas (5 Tab Terfokus)
                  </span>
                  <span className="text-[12px] text-subtle-foreground">
                    Seragam untuk Grup & 1-on-1
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  {[
                    { name: "Sesi & Absensi", icon: Calendar, active: true },
                    { name: "Materi", icon: BookOpen, active: false },
                    { name: "Video", icon: Play, active: false },
                    { name: "Tugas", icon: ClipboardCheck, active: false },
                    { name: "Daftar Mentee", icon: Users, active: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.name}
                        className={cn(
                          "rounded-[var(--radius)] px-2.5 py-3 border flex flex-col items-center gap-1.5",
                          item.active
                            ? "border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]"
                            : "border-border bg-secondary/40 text-muted-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.7} />
                        <span className="text-[11.5px] font-medium leading-tight">
                          {item.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[12.5px] text-muted-foreground">
                  <span>• Pengalihan mentor pengganti per sesi</span>
                  <span>• Langganan kalender personal .ics</span>
                  <span>• Web Push non-blocking</span>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <Calendar className="h-4 w-4" strokeWidth={1.8} />
                  <span>Operasional Kelas & Sesi</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Satu model kelas untuk grup besar maupun mentoring privat.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Tidak ada logika paket terpisah yang rumit. Setiap sesi
                  terpecah ke blok jam mengajar lengkap dengan tautan meeting,
                  absensi optimistik yang tersimpan otomatis, dan penguncian jam
                  mengajar untuk kebutuhan rekap mentor.
                </p>
              </div>
            </div>

            {/* Capability 3: Shared Resource Library & Collaborative Checklists */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <BookOpen className="h-4 w-4" strokeWidth={1.8} />
                  <span>Resource Library & Diskusi Q&A</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Satu sumber kebenaran untuk materi, rekaman, dan tanya-jawab.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Perbarui satu materi di Resource Library dan perubahan langsung
                  tersinkron ke semua kelas yang menautkannya. Dilengkapi filter,
                  pengelompokan, dan pengurutan ala Notion serta thread Q&A
                  2-level dengan <code className="text-[12.5px] bg-background px-1 py-0.5 rounded-[var(--radius-sm)] border border-border">@mention</code> dan badge Mentor.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-foreground">
                    Checklist Kolaboratif & Indikator Progres Kelas
                  </span>
                  <Badge tone="green">Sosial · Transparan</Badge>
                </div>
                <div className="space-y-2">
                  {[
                    { text: "Legalisir ijazah & transkrip nilai bahasa Inggris", done: true, peers: "11/12 mentee selesai" },
                    { text: "Minta dua surat rekomendasi dari dosen / atasan", done: true, peers: "9/12 mentee selesai" },
                    { text: "Finalisasi Letter of Intent & unggah ke portal", done: false, peers: "5/12 mentee selesai" },
                  ].map((item) => (
                    <div
                      key={item.text}
                      className="rounded-[var(--radius)] border border-border px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "h-4 w-4 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 border",
                            item.done
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-border bg-background"
                          )}
                        >
                          {item.done && <Check className="h-3 w-3" strokeWidth={2.2} />}
                        </span>
                        <span
                          className={cn(
                            "text-[13px] truncate",
                            item.done ? "text-muted-foreground line-through" : "text-foreground"
                          )}
                        >
                          {item.text}
                        </span>
                      </div>
                      <span className="text-[11.5px] text-subtle-foreground shrink-0 tabular-nums">
                        {item.peers}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: ROLE WORKFLOWS (INTERACTIVE PERSPECTIVE SWITCHER)
           =================================================================== */}
        <section id="peran" className="border-t border-border bg-background scroll-mt-14">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
            <div className="reveal-section flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-[56ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Pengalaman yang tepat untuk setiap peran.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Pilih peran di bawah untuk melihat bagaimana Mentee, Mentor,
                  dan Admin bekerja di atas sistem data yang sama.
                </p>
              </div>

              {/* Segmented Role Switcher */}
              <div
                role="tablist"
                aria-label="Pilih peran pengguna"
                className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-secondary p-1 border border-border self-start"
              >
                {(
                  [
                    { id: "mentee", label: "Mentee", icon: GraduationCap },
                    { id: "mentor", label: "Mentor", icon: UserCheck },
                    { id: "admin", label: "Admin", icon: ShieldCheck },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = roleTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSwitchRole(item.id)}
                      className={cn(
                        "egimu-press inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-1.5 text-[13px] font-medium cursor-pointer",
                        active
                          ? "bg-background text-foreground shadow-[var(--shadow-xs)]"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Role Panel */}
            <div
              ref={rolePanelRef}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start rounded-[var(--radius-lg)] border border-border bg-secondary/30 p-5 sm:p-8"
            >
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-2">
                  <Badge tone={currentRole.badgeTone}>{currentRole.label}</Badge>
                  <h3 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                    {currentRole.headline}
                  </h3>
                  <p className="text-[14.5px] text-muted-foreground leading-relaxed max-w-[60ch]">
                    {currentRole.summary}
                  </p>
                </div>

                <div className="space-y-3.5 pt-1">
                  {currentRole.highlights.map((h) => (
                    <div key={h.title} className="flex items-start gap-3">
                      <CheckCircle2
                        className="h-4 w-4 text-primary shrink-0 mt-1"
                        strokeWidth={1.8}
                      />
                      <div>
                        <p className="text-[14px] font-semibold text-foreground">
                          {h.title}
                        </p>
                        <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                          {h.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-[var(--radius)] border border-border bg-background overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-secondary/50 flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    {currentRole.previewTitle}
                  </span>
                  <Eye className="h-3.5 w-3.5 text-subtle-foreground" />
                </div>
                <div className="divide-y divide-[var(--border-subtle)]">
                  {currentRole.previewRows.map((row) => (
                    <div
                      key={row.label}
                      className="px-4 py-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-foreground">
                          {row.label}
                        </p>
                        <p className="text-[12px] text-subtle-foreground mt-0.5">
                          {row.meta}
                        </p>
                      </div>
                      <Badge tone={row.tone}>{row.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 4: USE CASES & CUSTOMIZABILITY
           =================================================================== */}
        <section
          id="use-case"
          className="border-t border-border bg-secondary/35 scroll-mt-14"
        >
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-16">
            {/* Use Cases */}
            <div className="space-y-8">
              <div className="reveal-section max-w-[60ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Lahir dari program beasiswa, siap untuk berbagai model cohort.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Karena materi, timeline, dan template tugas tidak di-hardcode,
                  EgimuLMS dapat langsung dipakai untuk berbagai jenis program
                  pendampingan dan pembelajaran privat.
                </p>
              </div>

              <div className="stagger-group grid grid-cols-1 md:grid-cols-2 gap-5">
                {USE_CASES.map((uc) => (
                  <article
                    key={uc.title}
                    className="stagger-item rounded-[var(--radius-lg)] border border-border bg-background p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-2">
                      <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground">
                        {uc.title}
                      </h3>
                      <p className="text-[14px] text-muted-foreground leading-relaxed">
                        {uc.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {uc.tags.map((tag) => (
                        <Badge key={tag} tone="gray">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Customizability & Open Architecture */}
            <div
              id="kustomisasi"
              className="pt-8 border-t border-border space-y-8 scroll-mt-20"
            >
              <div className="reveal-section max-w-[60ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Mudah disesuaikan dengan alur dan identitas program Anda.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Dirancang dengan modularitas tinggi agar tim teknis maupun
                  koordinator program dapat melakukan rebranding, penyesuaian
                  kurikulum, atau self-hosting dengan cepat.
                </p>
              </div>

              <div className="stagger-group grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
                {CUSTOMIZABILITY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="stagger-item flex items-start gap-4"
                    >
                      <div className="h-9 w-9 rounded-[var(--radius)] border border-border bg-background flex items-center justify-center text-primary shrink-0">
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-[15.5px] font-semibold text-foreground">
                          {pillar.title}
                        </h3>
                        <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 5: CLOSING CALL TO ACTION
           =================================================================== */}
        <section className="border-t border-border bg-background">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="reveal-section rounded-[var(--radius-lg)] border border-border bg-secondary/45 px-6 py-10 sm:px-10 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-[56ch]">
                <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-foreground leading-snug">
                  Siap masuk ke ruang mentoring cohort Anda?
                </h2>
                <p className="text-[14.5px] text-muted-foreground leading-relaxed">
                  Masuk menggunakan akun Google yang telah diundang oleh Admin,
                  atau jalankan Preview Mode secara lokal untuk mencoba seluruh
                  peran dalam satu menit.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "lg" }),
                    "rounded-full px-5 h-10 text-[14px]"
                  )}
                >
                  Masuk ke Portal
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <a
                  href="mailto:egimuturki@gmail.com"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-full px-4 h-10 text-[14px]"
                  )}
                >
                  Hubungi Tim Egimu
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-subtle-foreground">
          <div className="flex items-center gap-2">
            <BrandMark size="sm" />
            <span>
              © {new Date().getFullYear()} EgimuLMS · Cohort & Mentoring Portal
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="hover:text-foreground transition-colors"
            >
              Kebijakan Privasi
            </Link>
            <Link
              href="/terms"
              className="hover:text-foreground transition-colors"
            >
              Syarat & Ketentuan
            </Link>
            <a
              href="mailto:egimuturki@gmail.com"
              className="hover:text-foreground transition-colors"
            >
              egimuturki@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

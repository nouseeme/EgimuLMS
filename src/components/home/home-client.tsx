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
    body: "Tambahkan angka hasil uji coba (misalnya penurunan waktu tunggu atau jumlah pasien) supaya dampaknya langsung kelihatan.",
    resolved: false,
  },
  {
    id: "c2",
    quote: "distributed telemetry systems at ITU",
    author: "Fajar Pratama · Mentor",
    body: "Sebutkan nama lab atau dosen yang dituju agar rencana studimu lebih spesifik.",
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
    title: "Panduan Menulis Letter of Intent: Riset, Motivasi & Rencana Studi",
    tag: "Esai & LoI",
    type: "Dokumen",
    replies: 14,
  },
  {
    id: "l2",
    title: "Rekaman Bedah Proposal Riset & Cara Memilih Universitas",
    tag: "Rekaman",
    type: "Video",
    replies: 8,
  },
  {
    id: "l3",
    title: "Checklist Berkas Pendaftaran, Transkrip & Surat Rekomendasi",
    tag: "Berkas",
    type: "Checklist",
    replies: 19,
  },
  {
    id: "l4",
    title: "Latihan Pertanyaan Wawancara Panel & Contoh Jawaban",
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
    previewRows: {
      label: string;
      meta: string;
      tone: "blue" | "green" | "amber" | "purple" | "gray";
      status: string;
    }[];
  }
> = {
  mentee: {
    label: "Mentee",
    badgeTone: "green",
    headline: "Belajar, mengerjakan tugas, dan revisi esai di satu tempat.",
    summary:
      "Mentee tidak perlu bolak-balik mencari link kelas, materi, atau catatan revisi di grup chat. Semuanya sudah rapi di halaman kelas masing-masing.",
    highlights: [
      {
        title: "Tulis draf langsung di portal",
        detail: "Draf esai tersimpan otomatis saat diketik. Catatan dari mentor langsung muncul di kalimat yang dituju.",
      },
      {
        title: "Checklist berkas & tanya-jawab",
        detail: "Lihat progres kelengkapan berkas bersama teman sekelas dan tanyakan hal yang belum jelas langsung di bawah materi.",
      },
      {
        title: "Jadwal tersambung ke kalender HP",
        detail: "Langganan jadwal kelas ke Google Calendar atau Apple Calendar dalam satu klik, plus pengingat saat ada tugas atau review baru.",
      },
    ],
    previewTitle: "Dashboard Mentee · YTB Batch 2026",
    previewRows: [
      { label: "Draft Letter of Intent — Bab 2", meta: "2 catatan mentor perlu diperbaiki", tone: "amber", status: "REVISION" },
      { label: "Checklist Berkas Pendaftaran", meta: "6 dari 8 berkas selesai", tone: "blue", status: "PROGRES" },
      { label: "Bedah Struktur Riset & CV Akademik", meta: "Sesi aktif · Kelas Grup A", tone: "green", status: "HADIR" },
    ],
  },
  mentor: {
    label: "Mentor",
    badgeTone: "blue",
    headline: "Review tulisan lebih cepat, absensi dan jam mengajar langsung terekap.",
    summary:
      "Mentor bisa mengajar di beberapa kelas sekaligus atau menggantikan sesi mentor lain. Semua antrean review dan rekap jam mengajar tercatat otomatis.",
    highlights: [
      {
        title: "Komentar langsung pada kalimat",
        detail: "Blok kalimat di draf mentee untuk memberi catatan. Kutipan aslinya tetap tersimpan meskipun teksnya sudah diedit mentee.",
      },
      {
        title: "Absensi cepat & rekap jam otomatis",
        detail: "Klik status kehadiran mentee saat kelas berjalan, lalu kunci sesi saat selesai untuk merekap jam mengajar.",
      },
      {
        title: "Profil mentee tampil di samping draf",
        detail: "Lihat latar belakang pendidikan, jurusan, dan kampus tujuan mentee tanpa perlu membuka tab lain saat mereview.",
      },
    ],
    previewTitle: "Antrean Review & Sesi · Mentor",
    previewRows: [
      { label: "Nadia Kusuma — Letter of Intent", meta: "Target: ITU · Computer Engineering", tone: "blue", status: "SUBMITTED" },
      { label: "Raka Wijaya — Study Plan", meta: "Revisi ke-2 sudah disetujui", tone: "green", status: "APPROVED" },
      { label: "Sesi Grup A · 2 Jam Mengajar", meta: "Absensi lengkap · 12/12 mentee", tone: "gray", status: "SELESAI" },
    ],
  },
  admin: {
    label: "Admin",
    badgeTone: "purple",
    headline: "Atur kelas, pantau kehadiran mentee, dan lacak jam mengajar mentor.",
    summary:
      "Kelola seluruh operasional program dari satu tempat: undang peserta massal, atur mentor utama maupun pengganti, pantau rekap jam kerja mentor dan absensi mentee, serta cek tampilan akun peserta kapan saja.",
    highlights: [
      {
        title: "Rekap jam kerja mentor & kehadiran mentee",
        detail: "Lihat total jam mengajar setiap mentor yang sudah terkunci per sesi sekaligus pantau tingkat kehadiran mentee di semua kelas.",
      },
      {
        title: "Akses privat khusus peserta terdaftar",
        detail: "Hanya email Google yang didaftarkan Admin yang bisa masuk. Akun pertama yang login otomatis jadi Admin utama.",
      },
      {
        title: "Mode pantau akun (Inspect Mode)",
        detail: "Buka dashboard dan jadwal milik mentor atau mentee mana pun untuk membantu mereka saat ada kendala.",
      },
    ],
    previewTitle: "Panel Admin & Manajemen Mentor",
    previewRows: [
      { label: "Rekap Jam Mengajar · Fajar Pratama", meta: "18 jam terkunci · 3 kelas aktif", tone: "green", status: "18 JAM" },
      { label: "Ganti Mentor Sesi 4 · Grup B", meta: "Dialihkan ke mentor pengganti", tone: "blue", status: "DIATUR" },
      { label: "Kehadiran Mentee · Batch 2026", meta: "Rata-rata hadir 94% di 12 sesi", tone: "purple", status: "94% HADIR" },
    ],
  },
};

const USE_CASES = [
  {
    title: "Mentoring Beasiswa & Kuliah Luar Negeri",
    description:
      "Dipakai untuk program persiapan YTB dan TDV. Cocok juga untuk bimbingan LPDP, Fulbright, Chevening, atau pendaftaran kampus yang butuh banyak revisi esai.",
    tags: ["Review LoI", "Checklist Berkas", "Profil Akademik"],
  },
  {
    title: "Bootcamp & Kelas Intensif",
    description:
      "Kumpulkan jadwal kelas live, rekaman video, materi bacaan, dan diskusi kelas di satu portal tanpa biaya langganan LMS per peserta.",
    tags: ["Jadwal Kelas", "Bank Materi", "Tanya-Jawab"],
  },
  {
    title: "Program Fellowship & Riset",
    description:
      "Bantu pembimbing mereview proposal dan naskah penelitian secara bertahap dengan riwayat komentar yang rapi.",
    tags: ["Review Naskah", "Riwayat Revisi", "Checklist Tugas"],
  },
  {
    title: "Coaching & Mentoring 1-on-1",
    description:
      "Bisa dipakai langsung untuk kelas privat satu mentor satu mentee, lengkap dengan absensi, catatan sesi, dan rekap jam mengajar.",
    tags: ["Kelas Privat", "Rekap Jam Mentor", "Akses Khusus"],
  },
];

const CUSTOMIZABILITY_PILLARS = [
  {
    icon: Layers,
    title: "Satu editor untuk semua halaman",
    detail:
      "Menulis materi, panduan program, instruksi tugas, sampai mereview esai mentee semuanya memakai editor yang sama. Tampilan konsisten dan gampang dipelajari.",
  },
  {
    icon: Palette,
    title: "Ganti warna & logo dengan cepat",
    detail:
      "Warna utama, gaya tombol, dan tipografi diatur di satu tempat. Instansi atau komunitas lain bisa mengganti branding tanpa membongkar banyak file.",
  },
  {
    icon: SlidersHorizontal,
    title: "Materi & jadwal bisa diubah kapan saja",
    detail:
      "Panduan berkas, timeline program, dan template tugas dikelola langsung dari dalam aplikasi. Saat batch baru dibuka, tidak perlu mengubah kode.",
  },
  {
    icon: Code2,
    title: "Bisa dicoba langsung & mudah dikembangkan",
    detail:
      "Tersedia mode demo lokal untuk mencoba semua akun (Admin, Mentor, Mentee) tanpa setup database. Kodenya rapi untuk tim developer yang ingin menambah fitur.",
  },
];

const REVIEW_STAGES = [
  {
    id: "draft",
    label: "Draft",
    tone: "gray" as const,
    actor: "Mentee",
    title: "Menulis draf dengan template otomatis",
    detail:
      "Mentee mengetik esai langsung di portal dengan simpan otomatis. Profil pendidikan dan target kampus sudah tersambung ke dokumen.",
  },
  {
    id: "submitted",
    label: "Dikumpulkan",
    tone: "blue" as const,
    actor: "Mentee → Mentor",
    title: "Masuk ke antrean review mentor",
    detail:
      "Begitu dikumpulkan, mentor menerima notifikasi dan draf muncul di daftar antrean review pada dashboard mentor.",
  },
  {
    id: "revision",
    label: "Perlu Revisi",
    tone: "amber" as const,
    actor: "Mentor",
    title: "Komentar langsung pada kalimat terkait",
    detail:
      "Mentor memblok kalimat untuk memberi catatan. Kutipan asli tetap tersimpan meski teks direvisi sampai mentor menandainya selesai.",
  },
  {
    id: "approved",
    label: "Disetujui",
    tone: "green" as const,
    actor: "Mentor",
    title: "Draf final siap digunakan",
    detail:
      "Seluruh catatan selesai dan status tugas berubah menjadi Disetujui, terekam rapi di progres kelas mentee.",
  },
] as const;

const CLASSROOM_TABS = [
  {
    id: "sessions",
    name: "Sesi & Absensi",
    icon: Calendar,
    badge: "2 Jam · Terkunci",
    title: "Pertemuan 4 · Bedah Proposal & LoI",
    meta: "Mentor: Fajar Pratama · Hadir 12/12 mentee · Link Google Meet per jam",
  },
  {
    id: "materials",
    name: "Materi",
    icon: BookOpen,
    badge: "Terhubung Bank Materi",
    title: "Kerangka Letter of Intent & Riset",
    meta: "Diedit sekali di Bank Materi, otomatis terbarui di semua kelas tertaut.",
  },
  {
    id: "videos",
    name: "Video",
    icon: Play,
    badge: "Rekaman Kelas",
    title: "Rekaman Bedah Esai Batch 2026 — Sesi 3",
    meta: "Putar rekaman unlisted langsung di halaman kelas tanpa perlu buka link terpisah.",
  },
  {
    id: "assignments",
    name: "Tugas",
    icon: ClipboardCheck,
    badge: "Esai & Checklist",
    title: "Draft Letter of Intent + Checklist Berkas",
    meta: "Gabungkan tugas menulis ber-review inline dan checklist kelengkapan berkas.",
  },
  {
    id: "mentees",
    name: "Daftar Mentee",
    icon: Users,
    badge: "12 Peserta",
    title: "Direktori Profil Akademik Mentee",
    meta: "Lihat asal kampus, nilai akhir, jurusan, dan target universitas tiap peserta.",
  },
] as const;

const INITIAL_DEMO_CHECKLIST = [
  {
    id: "chk1",
    text: "Legalisir ijazah & transkrip nilai bahasa Inggris",
    done: true,
    basePeers: 10,
  },
  {
    id: "chk2",
    text: "Minta dua surat rekomendasi dari dosen / atasan",
    done: true,
    basePeers: 8,
  },
  {
    id: "chk3",
    text: "Finalisasi Letter of Intent & unggah ke portal",
    done: false,
    basePeers: 5,
  },
];

export function HomeClient() {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const heroTiltRef = useRef<HTMLDivElement>(null);
  const workspaceBodyRef = useRef<HTMLDivElement>(null);
  const stageDetailRef = useRef<HTMLDivElement>(null);
  const stageProgressRef = useRef<HTMLDivElement>(null);
  const classroomPreviewRef = useRef<HTMLDivElement>(null);
  const checklistBarRef = useRef<HTMLDivElement>(null);
  const rolePanelRef = useRef<HTMLDivElement>(null);
  const rolePillRef = useRef<HTMLDivElement>(null);
  const roleBtnRefs = useRef<Record<RoleTab, HTMLButtonElement | null>>({
    mentee: null,
    mentor: null,
    admin: null,
  });

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("review");
  const [comments, setComments] = useState<DemoComment[]>(INITIAL_COMMENTS);
  const [activeCommentId, setActiveCommentId] = useState<string>("c1");
  const [attendance, setAttendance] = useState<AttendanceRow[]>(INITIAL_ATTENDANCE);
  const [sessionLocked, setSessionLocked] = useState(false);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [libraryTag, setLibraryTag] = useState<string>("Semua");
  const [stageIdx, setStageIdx] = useState<number>(2);
  const [classroomTabIdx, setClassroomTabIdx] = useState<number>(0);
  const [demoChecklist, setDemoChecklist] = useState(INITIAL_DEMO_CHECKLIST);
  const [roleTab, setRoleTab] = useState<RoleTab>("mentee");

  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();

      // Position initial Role Switcher sliding pill
      const initialBtn = roleBtnRefs.current[roleTab];
      if (initialBtn && rolePillRef.current) {
        gsap.set(rolePillRef.current, {
          x: initialBtn.offsetLeft,
          width: initialBtn.offsetWidth,
        });
      }

      // Initial checklist progress bar scale
      if (checklistBarRef.current) {
        const doneCount = demoChecklist.filter((i) => i.done).length;
        gsap.set(checklistBarRef.current, {
          scaleX: doneCount / demoChecklist.length,
        });
      }

      // Initial stage progress bar scale
      if (stageProgressRef.current) {
        gsap.set(stageProgressRef.current, {
          scaleX: (stageIdx + 1) / REVIEW_STAGES.length,
        });
      }

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Scroll progress hairline under sticky header
        if (progressBarRef.current) {
          gsap.fromTo(
            progressBarRef.current,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: containerRef.current,
                start: "top top",
                end: "bottom bottom",
                scrub: 0.2,
              },
            }
          );
        }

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

      // Subtle pointer perspective tilt on desktop fine-pointer only (gsap.quickTo)
      mm.add(
        "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
        () => {
          const el = heroTiltRef.current;
          if (!el) return;
          gsap.set(el, { transformPerspective: 1000 });
          const rotX = gsap.quickTo(el, "rotationX", {
            duration: 0.45,
            ease: "power3.out",
          });
          const rotY = gsap.quickTo(el, "rotationY", {
            duration: 0.45,
            ease: "power3.out",
          });

          const onMove = (e: MouseEvent) => {
            const rect = el.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            rotY(nx * 3);
            rotX(-ny * 3);
          };
          const onLeave = () => {
            rotX(0);
            rotY(0);
          };

          el.addEventListener("mousemove", onMove);
          el.addEventListener("mouseleave", onLeave);
          return () => {
            el.removeEventListener("mousemove", onMove);
            el.removeEventListener("mouseleave", onLeave);
          };
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef }
  );

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const handleSwitchWorkspaceTab = contextSafe((nextTab: WorkspaceTab) => {
    if (nextTab === workspaceTab) return;
    setWorkspaceTab(nextTab);
    if (workspaceBodyRef.current && !prefersReducedMotion()) {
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
  });

  const handleSelectStage = contextSafe((idx: number) => {
    if (idx === stageIdx) return;
    setStageIdx(idx);
    const reduced = prefersReducedMotion();
    if (stageProgressRef.current) {
      gsap.to(stageProgressRef.current, {
        scaleX: (idx + 1) / REVIEW_STAGES.length,
        duration: reduced ? 0 : 0.32,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
    if (stageDetailRef.current && !reduced) {
      gsap.fromTo(
        stageDetailRef.current,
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
  });

  const handleSelectClassroomTab = contextSafe((idx: number) => {
    if (idx === classroomTabIdx) return;
    setClassroomTabIdx(idx);
    if (classroomPreviewRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        classroomPreviewRef.current,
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
  });

  const handleToggleDemoChecklist = contextSafe(
    (id: string, checkboxEl: HTMLSpanElement | null) => {
      const next = demoChecklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      );
      setDemoChecklist(next);
      const reduced = prefersReducedMotion();
      const doneCount = next.filter((i) => i.done).length;
      if (checklistBarRef.current) {
        gsap.to(checklistBarRef.current, {
          scaleX: doneCount / next.length,
          duration: reduced ? 0 : 0.35,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
      if (checkboxEl && !reduced) {
        gsap.fromTo(
          checkboxEl,
          { scale: 0.72 },
          {
            scale: 1,
            duration: 0.3,
            ease: "back.out(2.2)",
            overwrite: "auto",
            clearProps: "transform",
          }
        );
      }
    }
  );

  const handleSwitchRole = contextSafe((nextRole: RoleTab) => {
    if (nextRole === roleTab) return;
    setRoleTab(nextRole);
    const reduced = prefersReducedMotion();
    const btn = roleBtnRefs.current[nextRole];
    if (btn && rolePillRef.current) {
      gsap.to(rolePillRef.current, {
        x: btn.offsetLeft,
        width: btn.offsetWidth,
        duration: reduced ? 0 : 0.28,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
    if (rolePanelRef.current && !reduced) {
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
  const currentStage = REVIEW_STAGES[stageIdx];
  const currentClassroomTab = CLASSROOM_TABS[classroomTabIdx];
  const demoChecklistDoneCount = demoChecklist.filter((i) => i.done).length;

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-background text-foreground flex flex-col"
    >
      {/* Sticky Navigation + GSAP Scroll Progress Hairline */}
      <header className="sticky top-0 z-30 h-14 bg-background/95 backdrop-blur-xs border-b border-[var(--border-subtle)]">
        <div
          ref={progressBarRef}
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary origin-left scale-x-0 pointer-events-none"
        />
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
              Fitur
            </a>
            <a
              href="#peran"
              className="hover:text-foreground transition-colors"
            >
              Untuk Siapa
            </a>
            <a
              href="#use-case"
              className="hover:text-foreground transition-colors"
            >
              Contoh Penggunaan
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
            SECTION 1: FIRST VIEWPORT — CLEAR VALUE + INTERACTIVE DEMO
           =================================================================== */}
        <section className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left: Clear headline & Primary CTA */}
            <div className="lg:col-span-5 lg:pt-4 space-y-5">
              <h1 className="hero-stagger text-[34px] sm:text-[44px] font-bold tracking-[-0.032em] leading-[1.1] text-foreground text-balance">
                LMS dan manajemen mentor untuk program pendampingan.
              </h1>

              <p className="hero-stagger text-[15.5px] text-muted-foreground leading-[1.65] max-w-[46ch]">
                Kelola ruang kelas, review esai mentee, pantau absensi peserta,
                dan lacak jam kerja mentor di satu portal—tanpa spreadsheet
                terpisah atau grup chat yang berantakan.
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
                  Lihat Fitur
                </a>
              </div>

              <div className="hero-stagger pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-subtle-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Login Khusus Peserta
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Review Esai Langsung
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardCheck className="h-3.5 w-3.5 text-foreground/70" strokeWidth={1.7} />
                  Tracking Jam Mentor &amp; Absensi
                </span>
              </div>
            </div>

            {/* Right: Interactive Product Preview (with subtle quickTo pointer tilt on desktop) */}
            <div className="hero-canvas lg:col-span-7">
              <div
                ref={heroTiltRef}
                className="rounded-[var(--radius-lg)] border border-border bg-background shadow-[var(--shadow-popover)] overflow-hidden will-change-transform"
              >
                {/* Window Bar + Tabs */}
                <div className="px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-secondary/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandMark size="sm" />
                    <span className="text-[12.5px] font-semibold text-foreground truncate">
                      Kelas Beasiswa 2026 — Grup A
                    </span>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Coba tampilan aplikasi"
                    className="inline-flex items-center gap-1 rounded-[var(--radius)] bg-background p-0.5 border border-border"
                  >
                    {(
                      [
                        { id: "review", label: "Review Esai", icon: FileText },
                        { id: "attendance", label: "Absensi", icon: ClipboardCheck },
                        { id: "library", label: "Bank Materi", icon: BookOpen },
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

                {/* Interactive Demo Body */}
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
                            Coba klik teks yang disorot atau tekan tombol Selesai di sebelah kanan.
                          </p>
                        </div>
                        <span className="text-[11.5px] text-subtle-foreground tabular-nums">
                          {comments.length - unresolvedCount}/{comments.length} catatan selesai
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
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

                        <div className="sm:col-span-5 rounded-[var(--radius)] bg-secondary/60 p-3 space-y-2.5 border border-[var(--border-subtle)]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-foreground truncate">
                              {activeComment.author}
                            </span>
                            <Badge tone={activeComment.resolved ? "green" : "amber"}>
                              {activeComment.resolved ? "Selesai" : "Perlu Revisi"}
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
                              : "Tandai Selesai"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {workspaceTab === "attendance" && (
                    <div className="space-y-3.5">
                      <div className="rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--badge-blue-fg)]">
                            <Radio className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                            <span>Pertemuan 4 · Bedah Proposal & Esai</span>
                          </div>
                          <p className="text-[12px] text-muted-foreground mt-0.5">
                            Klik status di kanan untuk mengganti kehadiran peserta.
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
                          Hadir: <strong className="text-foreground">{presentCount}/{attendance.length}</strong> mentee
                        </span>
                        <span>
                          {sessionLocked
                            ? "Rekap jam mengajar mentor terkunci"
                            : "Perubahan tersimpan otomatis"}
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
                            aria-label="Cari di contoh Bank Materi"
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
                            Tidak ada materi yang cocok.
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
            SECTION 2: CORE FEATURES (PLAIN LANGUAGE, REAL WORKFLOWS)
           =================================================================== */}
        <section
          id="fitur"
          className="border-t border-border bg-secondary/35 scroll-mt-14"
        >
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-16">
            <div className="reveal-section max-w-[60ch] space-y-2.5">
              <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                Semua kegiatan kelas mentoring dalam satu aplikasi.
              </h2>
              <p className="text-[15px] text-muted-foreground leading-relaxed">
                Dirancang khusus untuk kelas yang banyak praktik, revisi tulisan,
                dan diskusi langsung antara mentor dan peserta.
              </p>
            </div>

            {/* Feature 1: Essay & Document Review */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <FileText className="h-4 w-4" strokeWidth={1.8} />
                  <span>Review Esai & Dokumen</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Tulis draf, beri catatan per kalimat, dan pantau revisi di halaman yang sama.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Mentee mengetik esai atau Letter of Intent langsung di dalam
                  portal. Mentor tinggal memblok kalimat yang perlu diperbaiki
                  untuk meninggalkan catatan—tanpa perlu kirim-kirim file atau
                  tautan dokumen terpisah.
                </p>
                <ul className="space-y-2 pt-1 text-[13.5px] text-foreground/90">
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Kutipan asli tetap tersimpan meski teksnya sudah diubah atau dihapus mentee.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Hanya mentor yang bisa menandai catatan revisi sebagai selesai.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" strokeWidth={2} />
                    <span>
                      Template tugas otomatis tersalin saat mentee mulai mengerjakan.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-7 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6 space-y-4">
                <div className="space-y-3 pb-3.5 border-b border-[var(--border-subtle)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-foreground">
                      Tahap Pengerjaan &amp; Review
                    </span>
                    <span className="text-[11.5px] text-subtle-foreground">
                      Klik tahap untuk melihat alurnya
                    </span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="Tahap pengerjaan dokumen"
                    className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  >
                    {REVIEW_STAGES.map((stage, idx) => {
                      const active = idx === stageIdx;
                      return (
                        <button
                          key={stage.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => handleSelectStage(idx)}
                          className={cn(
                            "egimu-press rounded-[var(--radius)] border px-2.5 py-2 text-left cursor-pointer transition-colors",
                            active
                              ? "border-primary bg-[var(--badge-blue-bg)]/50"
                              : "border-border bg-secondary/35 hover:bg-secondary/70"
                          )}
                        >
                          <Badge tone={stage.tone}>{stage.label}</Badge>
                          <p className="text-[11px] text-subtle-foreground mt-1 truncate">
                            {stage.actor}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      ref={stageProgressRef}
                      className="h-full w-full bg-primary origin-left rounded-full"
                    />
                  </div>
                </div>
                <div
                  ref={stageDetailRef}
                  className="rounded-[var(--radius)] bg-secondary/50 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[13.5px] font-semibold text-foreground">
                      {currentStage.title}
                    </p>
                    <Badge tone={currentStage.tone}>{currentStage.label}</Badge>
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">
                    {currentStage.detail}
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 2: Classes & Attendance */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                  <span className="text-[13px] font-semibold text-foreground">
                    Isi Setiap Ruang Kelas
                  </span>
                  <span className="text-[12px] text-subtle-foreground">
                    Bisa untuk Grup maupun Privat
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label="Eksplorasi tab ruang kelas"
                  className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center"
                >
                  {CLASSROOM_TABS.map((item, idx) => {
                    const Icon = item.icon;
                    const active = idx === classroomTabIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectClassroomTab(idx)}
                        className={cn(
                          "egimu-press rounded-[var(--radius)] px-2.5 py-3 border flex flex-col items-center gap-1.5 cursor-pointer transition-colors",
                          active
                            ? "border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]"
                            : "border-border bg-secondary/40 text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.7} />
                        <span className="text-[11.5px] font-medium leading-tight">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div
                  ref={classroomPreviewRef}
                  className="rounded-[var(--radius)] border border-[var(--border-subtle)] bg-secondary/40 px-4 py-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-foreground">
                      {currentClassroomTab.title}
                    </p>
                    <Badge tone="blue">{currentClassroomTab.badge}</Badge>
                  </div>
                  <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                    {currentClassroomTab.meta}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <Calendar className="h-4 w-4" strokeWidth={1.8} />
                  <span>Manajemen Mentor, Jadwal &amp; Absensi</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Lacak jam kerja mentor dan kehadiran mentee di kelas grup maupun 1-on-1.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Setiap pertemuan memuat tautan Google Meet, absensi mentee yang
                  tersimpan otomatis, penugasan mentor pengganti, serta penguncian
                  sesi untuk merekap total jam kerja setiap mentor secara akurat
                  tanpa spreadsheet manual.
                </p>
              </div>
            </div>

            {/* Feature 3: Shared Materials & Checklists */}
            <div className="reveal-section grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-3.5">
                <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-primary">
                  <BookOpen className="h-4 w-4" strokeWidth={1.8} />
                  <span>Bank Materi & Diskusi</span>
                </div>
                <h3 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-foreground leading-snug">
                  Edit materi sekali, langsung terbarui di semua kelas.
                </h3>
                <p className="text-[14px] text-muted-foreground leading-relaxed">
                  Simpan panduan, rekaman video, dan modul di Bank Materi lalu
                  tautkan ke kelas mana saja. Peserta bisa menyaring berdasarkan
                  topik dan langsung berdiskusi dengan mentor di kolom tanya-jawab.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-[var(--radius-lg)] border border-border bg-background p-5 sm:p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[13px] font-semibold text-foreground">
                      Checklist Berkas Bersama
                    </span>
                    <p className="text-[11.5px] text-subtle-foreground">
                      Klik item untuk mencoba progres checklist
                    </p>
                  </div>
                  <Badge tone={demoChecklistDoneCount === demoChecklist.length ? "green" : "blue"}>
                    {demoChecklistDoneCount}/{demoChecklist.length} selesai
                  </Badge>
                </div>
                <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    ref={checklistBarRef}
                    className="h-full w-full bg-primary origin-left rounded-full"
                  />
                </div>
                <div className="space-y-2">
                  {demoChecklist.map((item) => {
                    const peersDone = item.basePeers + (item.done ? 1 : 0);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={(e) => {
                          const box = e.currentTarget.querySelector<HTMLSpanElement>(
                            "[data-chk-box]"
                          );
                          handleToggleDemoChecklist(item.id, box);
                        }}
                        className="egimu-press w-full text-left rounded-[var(--radius)] border border-border px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-secondary/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            data-chk-box="true"
                            className={cn(
                              "h-4 w-4 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 border transition-colors",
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
                          {peersDone}/12 mentee selesai
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: ROLES (MENTEE / MENTOR / ADMIN)
           =================================================================== */}
        <section id="peran" className="border-t border-border bg-background scroll-mt-14">
          <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-8">
            <div className="reveal-section flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-[54ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Tampilan khusus untuk Mentee, Mentor, dan Admin.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Pilih peran di bawah untuk melihat apa saja yang bisa dilakukan
                  masing-masing pengguna.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Pilih peran pengguna"
                className="relative inline-flex items-center gap-1 rounded-[var(--radius)] bg-secondary p-1 border border-border self-start"
              >
                <div
                  ref={rolePillRef}
                  aria-hidden="true"
                  className="absolute top-1 bottom-1 left-0 rounded-[var(--radius-sm)] bg-background shadow-[var(--shadow-xs)] pointer-events-none"
                />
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
                      ref={(el) => {
                        roleBtnRefs.current[item.id] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSwitchRole(item.id)}
                      className={cn(
                        "relative z-10 inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-3.5 py-1.5 text-[13px] font-medium cursor-pointer transition-colors",
                        active
                          ? "text-foreground"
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
            <div className="space-y-8">
              <div className="reveal-section max-w-[60ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Cocok untuk berbagai program pendampingan.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Materi, jadwal, dan daftar tugas bisa diatur bebas dari dalam
                  aplikasi, sehingga EgimuLMS mudah dipakai ulang untuk program
                  lain di luar beasiswa.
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

            <div
              id="kustomisasi"
              className="pt-8 border-t border-border space-y-8 scroll-mt-20"
            >
              <div className="reveal-section max-w-[60ch] space-y-2">
                <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
                  Mudah disesuaikan untuk organisasi Anda.
                </h2>
                <p className="text-[15px] text-muted-foreground leading-relaxed">
                  Dari ganti warna dan logo sampai menambah alur baru, semuanya
                  dibuat sederhana agar gampang dikelola.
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
              <div className="space-y-2 max-w-[54ch]">
                <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-foreground leading-snug">
                  Mulai gunakan EgimuLMS.
                </h2>
                <p className="text-[14.5px] text-muted-foreground leading-relaxed">
                  Masuk dengan akun Google yang sudah didaftarkan oleh Admin
                  kelas, atau hubungi kami jika ingin memakai EgimuLMS untuk
                  program Anda.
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
                  href="mailto:lms-support@egimu.com"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-full px-4 h-10 text-[14px]"
                  )}
                >
                  Hubungi Kami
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
              © {new Date().getFullYear()} EgimuLMS · Created by{" "}
              <a
                href="https://github.com/nouseeme"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground hover:text-primary underline-offset-4 hover:underline transition-colors"
              >
                Noufal Rizka
              </a>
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
              href="mailto:lms-support@egimu.com"
              className="hover:text-foreground transition-colors"
            >
              lms-support@egimu.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

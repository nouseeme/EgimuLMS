import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Radio,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "EgimuLMS — Portal Mentoring Beasiswa Turki YTB & TDV",
  description:
    "Ruang kelas, jadwal lintas zona waktu Indonesia–Turki, review Letter of Intent, dan resource library untuk cohort mentoring YTB & TDV.",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role !== "ADMIN" && !user.hasCompletedOnboarding) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Minimal Notion-style Header */}
      <header className="sticky top-0 z-20 h-14 bg-background/95 backdrop-blur-xs border-b border-[var(--border-subtle)]">
        <div className="max-w-[1040px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="h-6 w-6 rounded-[var(--radius-sm)] bg-foreground text-background flex items-center justify-center text-[12px] font-semibold">
              E
            </span>
            <span className="text-[14.5px] font-semibold tracking-[-0.015em]">
              EgimuLMS
            </span>
          </Link>

          <nav className="flex items-center gap-4 text-[13px]">
            <Link
              href="/privacy"
              className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors"
            >
              Privasi
            </Link>
            <Link
              href="/terms"
              className="hidden sm:inline text-muted-foreground hover:text-foreground transition-colors"
            >
              Syarat & Ketentuan
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Masuk
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </Link>
          </nav>
        </div>
      </header>

      {/* First Screen: Main Action + Product Preview */}
      <main className="flex-1">
        <section className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left: Clear Product Story + Primary CTA */}
            <div className="lg:col-span-6 space-y-5">
              <Badge tone="blue">Cohort YTB & TDV · lms.egimu.com</Badge>
              <h1 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.03em] leading-[1.15] text-foreground">
                Satu ruang tenang untuk mentoring beasiswa Turki.
              </h1>
              <p className="text-[15px] text-muted-foreground leading-relaxed max-w-[480px]">
                Kelola jadwal kelas lintas zona waktu Indonesia (WIB/WITA/WIT)
                dan Turki (TRT), review Letter of Intent secara inline, serta
                materi cohort YTB & TDV dalam satu portal privat.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ variant: "primary", size: "lg" }),
                    "rounded-full px-5"
                  )}
                >
                  Masuk ke Portal
                  <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
                </Link>
                <Link
                  href="/privacy"
                  className={buttonVariants({ variant: "ghost", size: "lg" })}
                >
                  Kebijakan Privasi
                </Link>
              </div>

              <p className="text-[12px] text-subtle-foreground">
                Akses menggunakan akun Google yang telah terdaftar oleh Admin
                cohort Egimu.
              </p>
            </div>

            {/* Right: Product Preview Surface (showing actual EgimuLMS UI) */}
            <div className="lg:col-span-6">
              <div className="rounded-[var(--radius-lg)] border border-border bg-secondary/50 p-3 sm:p-4 shadow-[var(--shadow-card)]">
                <div className="rounded-[var(--radius)] border border-border bg-background overflow-hidden">
                  {/* Mock window bar */}
                  <div className="h-9 px-3.5 border-b border-[var(--border-subtle)] bg-secondary/40 flex items-center justify-between text-[11.5px] text-subtle-foreground">
                    <span className="font-medium text-foreground">
                      YTB Batch 2026 — Grup A
                    </span>
                    <span>WIB ↔ TRT</span>
                  </div>

                  <div className="p-4 space-y-3.5">
                    {/* Live Session Preview */}
                    <div className="rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] p-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Radio
                            className="h-3.5 w-3.5 text-primary shrink-0"
                            strokeWidth={1.8}
                          />
                          <span className="text-[11px] font-semibold text-[var(--badge-blue-fg)]">
                            LIVE · Jam 1
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            19:00–19:45 WIB
                          </span>
                        </div>
                        <p className="text-[13px] font-semibold text-foreground mt-0.5 truncate">
                          Bedah Struktur Letter of Intent
                        </p>
                      </div>
                      <span className="shrink-0 rounded-[var(--radius-sm)] bg-primary text-primary-foreground px-2.5 py-1 text-[11px] font-medium">
                        Join GMeet
                      </span>
                    </div>

                    {/* Inline LoI Review Preview */}
                    <div className="rounded-[var(--radius)] border border-border p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-foreground">
                          Draft Letter of Intent
                        </span>
                        <Badge tone="amber">REVISION</Badge>
                      </div>
                      <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                        My undergraduate thesis focused on{" "}
                        <mark className="rounded-[2px] bg-[var(--badge-amber-bg)] border-b border-[var(--badge-amber-border)] px-1 text-foreground">
                          edge computing for rural clinics
                        </mark>{" "}
                        in Indonesia...
                      </p>
                      <div className="rounded-[var(--radius-sm)] bg-secondary/60 px-2.5 py-1.5 text-[11.5px] text-muted-foreground flex items-center justify-between gap-2">
                        <span>
                          <strong className="text-foreground">Mentor:</strong>{" "}
                          Tambahkan metrik hasil uji coba.
                        </span>
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[var(--badge-green-fg)] shrink-0"
                          strokeWidth={1.7}
                        />
                      </div>
                    </div>

                    {/* Bottom compact strip */}
                    <div className="flex items-center justify-between text-[11.5px] text-subtle-foreground pt-1 border-t border-[var(--border-subtle)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Sinkron Kalender .ics
                      </span>
                      <span>Checklist Berkas 2/3</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Strip */}
        <section className="border-t border-border bg-secondary/35">
          <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <Calendar
                className="h-4 w-4 text-primary"
                strokeWidth={1.7}
              />
              <h2 className="text-[14.5px] font-semibold text-foreground">
                Jadwal Lintas Zona Waktu
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Otomatis menyesuaikan waktu perangkat mentee di Indonesia dan
                mentor di Turki, lengkap dengan langganan kalender `.ics`.
              </p>
            </div>
            <div className="space-y-1.5">
              <FileText
                className="h-4 w-4 text-primary"
                strokeWidth={1.7}
              />
              <h2 className="text-[14.5px] font-semibold text-foreground">
                Review Dokumen & LoI Inline
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Tulis draft Letter of Intent langsung di portal dengan komentar
                sorotan per kalimat dan riwayat revisi yang terjaga.
              </p>
            </div>
            <div className="space-y-1.5">
              <BookOpen
                className="h-4 w-4 text-primary"
                strokeWidth={1.7}
              />
              <h2 className="text-[14.5px] font-semibold text-foreground">
                Materi, Video & Diskusi Q&A
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Akses modul beasiswa, rekaman sesi kelas, dan tanya-jawab
                terstruktur bersama mentor alumni Turki.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Privacy & Terms links */}
      <footer className="border-t border-border bg-background">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-subtle-foreground">
          <span>
            © {new Date().getFullYear()} EgimuLMS · Mentoring Beasiswa Turki YTB
            & TDV
          </span>
          <div className="flex items-center gap-4">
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

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Syarat & Ketentuan — EgimuLMS",
  description:
    "Syarat dan ketentuan penggunaan portal mentoring beasiswa EgimuLMS (lms.egimu.com).",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-20 h-14 bg-background/95 backdrop-blur-xs border-b border-[var(--border-subtle)]">
        <div className="max-w-[740px] h-full mx-auto px-4 sm:px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-[var(--radius-sm)] bg-foreground text-background flex items-center justify-center text-[12px] font-semibold">
              E
            </span>
            <span className="text-[14px] font-semibold tracking-[-0.015em]">
              EgimuLMS
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            Beranda
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[740px] w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="space-y-2 border-b border-border pb-6">
          <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
            Legal · lms.egimu.com
          </p>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-tight">
            Syarat &amp; Ketentuan
          </h1>
          <p className="text-[13px] text-subtle-foreground">
            Terakhir diperbarui: Desember 2026
          </p>
        </div>

        <article className="space-y-6 text-[14.5px] leading-relaxed text-foreground/90">
          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              1. Akses &amp; Akun Pengguna
            </h2>
            <p className="text-muted-foreground">
              EgimuLMS diperuntukkan khusus bagi peserta, mentor, dan admin yang
              email Google-nya terdaftar secara resmi pada program mentoring
              Egimu. Pengguna bertanggung jawab menjaga kerahasiaan akses akun
              dan tautan kalender pribadi (`.ics`) masing-masing.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              2. Materi Pembelajaran &amp; Hak Cipta
            </h2>
            <p className="text-muted-foreground">
              Seluruh modul tertulis, rekaman sesi kelas, template dokumen, dan
              materi di Resource Library disediakan hanya untuk keperluan
              belajar pribadi peserta terdaftar. Pengguna dilarang menyebarluaskan
              atau mengomersialkan materi tanpa izin tertulis dari pengelola
              Egimu.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              3. Etika Interaksi
            </h2>
            <p className="text-muted-foreground">
              Pengguna wajib menjaga komunikasi yang sopan, konstruktif, dan
              profesional di seluruh ruang kelas, sesi langsung, maupun kolom
              diskusi Q&amp;A. Admin berhak mencabut akses akun apabila terjadi
              pelanggaran.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              4. Kontak
            </h2>
            <p className="text-muted-foreground">
              Pertanyaan terkait syarat penggunaan ini dapat dikirimkan ke{" "}
              <a
                href="mailto:egimuturki@gmail.com"
                className="text-primary hover:underline"
              >
                egimuturki@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>

      <footer className="border-t border-border py-5">
        <div className="max-w-[740px] mx-auto px-4 sm:px-6 flex items-center justify-between text-[12px] text-subtle-foreground">
          <span>EgimuLMS</span>
          <Link
            href="/privacy"
            className="hover:text-foreground transition-colors"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}

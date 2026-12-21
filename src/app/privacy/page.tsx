import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Kebijakan Privasi — EgimuLMS",
  description:
    "Kebijakan privasi penggunaan data pengguna pada portal pembelajaran EgimuLMS (lms.egimu.com).",
};

export default function PrivacyPolicyPage() {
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
            Kebijakan Privasi
          </h1>
          <p className="text-[13px] text-subtle-foreground">
            Terakhir diperbarui: Desember 2026
          </p>
        </div>

        <article className="space-y-6 text-[14.5px] leading-relaxed text-foreground/90">
          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              1. Data yang Kami Kumpulkan
            </h2>
            <p className="text-muted-foreground">
              EgimuLMS adalah portal pembelajaran privat bagi peserta (mentee),
              mentor, dan admin program mentoring beasiswa Turki (YTB &amp;
              TDV). Saat kamu masuk menggunakan Google Sign-In, kami hanya
              menerima informasi dasar profil Google berupa{" "}
              <strong className="text-foreground">
                nama lengkap, alamat email, dan foto profil
              </strong>
              .
            </p>
            <p className="text-muted-foreground">
              Selama penggunaan portal, kami juga menyimpan data yang kamu
              masukkan secara sukarela seperti profil akademik onboarding,
              catatan kehadiran sesi, tugas tulisan (mis. draft Letter of
              Intent), checklist berkas, dan komentar diskusi.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              2. Penggunaan Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
              <li>
                Memverifikasi akses akun terhadap daftar whitelist cohort
                EgimuLMS.
              </li>
              <li>
                Menampilkan jadwal kelas sesuai zona waktu perangkat serta
                menyediakan langganan kalender pribadi (`.ics`).
              </li>
              <li>
                Memfasilitasi pendampingan mentor, review dokumen tugas, dan
                notifikasi aktivitas kelas.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              3. Berbagi &amp; Keamanan Data
            </h2>
            <p className="text-muted-foreground">
              Kami tidak pernah menjual, menyewakan, atau membagikan data
              pribadi pengguna kepada pihak ketiga untuk kepentingan iklan. Data
              disimpan secara terenkripsi pada layanan basis data terkelola dan
              hanya dapat diakses oleh pemilik akun, mentor kelas terkait, serta
              admin pengelola program.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-[17px] font-semibold text-foreground">
              4. Retensi &amp; Penghapusan Data
            </h2>
            <p className="text-muted-foreground">
              Kamu berhak meminta pembaruan atau penghapusan akun beserta data
              pribadi kapan saja dengan menghubungi tim pengelola Egimu melalui
              email{" "}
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
          <Link href="/terms" className="hover:text-foreground transition-colors">
            Syarat &amp; Ketentuan
          </Link>
        </div>
      </footer>
    </div>
  );
}

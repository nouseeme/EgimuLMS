import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Akun Belum Terdaftar",
};

export default function UnauthorizedPage() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[420px] egimu-panel-enter">
        <div className="h-10 w-10 rounded-[var(--radius)] bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)] flex items-center justify-center mb-5">
          <ShieldAlert className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <h1 className="text-[24px] font-bold tracking-[-0.02em] text-foreground">
          Akun Google Belum Terdaftar
        </h1>
        <p className="mt-2.5 text-[14px] text-muted-foreground leading-relaxed">
          Pastikan alamat Gmail yang dipilih sama persis dengan yang didaftarkan
          ke program. Jika tetap ditolak, hubungi Admin agar emailmu diperiksa
          di daftar peserta, atau kirim email ke{" "}
          <a
            href="mailto:lms-support@egimu.com"
            className="text-primary hover:underline"
          >
            lms-support@egimu.com
          </a>
          .
        </p>
        <div className="mt-6 pt-5 border-t border-border flex items-center gap-3">
          <Link
            href="/login"
            className={buttonVariants({ variant: "outline", size: "md" })}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
            Kembali ke Halaman Login
          </Link>
        </div>
      </div>
    </main>
  );
}

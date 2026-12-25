"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandMark } from "@/components/ui/brand-mark";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { UserRole } from "@/db/schema";

interface PreviewAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  subtitle: string;
  onboardingDone: boolean;
}

interface LocalDevUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  hasCompletedOnboarding: boolean;
}

export function LoginClient({
  previewMode,
  localDevBypass = false,
  localDevUsers = [],
  needsFirstAdminSetup = false,
  previewAccounts,
}: {
  previewMode: boolean;
  localDevBypass?: boolean;
  localDevUsers?: LocalDevUser[];
  needsFirstAdminSetup?: boolean;
  previewAccounts: PreviewAccount[];
}) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [devEmail, setDevEmail] = useState("");
  const [devRole, setDevRole] = useState<UserRole>("ADMIN");
  const [devSubmitting, setDevSubmitting] = useState(false);
  const [devCleaning, setDevCleaning] = useState(false);

  const devCreatedCount = localDevUsers.filter((u) =>
    u.id.startsWith("dev-")
  ).length;

  async function handleGoogleLogin() {
    try {
      setGoogleLoading(true);
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/unauthorized",
      });
    } catch {
      toast.error(
        "Gagal memulai login Google. Silakan coba lagi atau hubungi lms-support@egimu.com."
      );
      setGoogleLoading(false);
    }
  }

  async function handlePreviewLogin(userId: string) {
    try {
      setLoadingId(userId);
      const res = await fetch("/api/preview/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch", userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal masuk ke akun demo.");
        setLoadingId(null);
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
      setLoadingId(null);
    }
  }

  async function handleLocalDevSwitch(userId: string) {
    try {
      setLoadingId(userId);
      const res = await fetch("/api/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch", userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal masuk dengan bypass lokal.");
        setLoadingId(null);
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
      setLoadingId(null);
    }
  }

  async function handleLocalDevQuickLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!devEmail.trim()) return;
    try {
      setDevSubmitting(true);
      const res = await fetch("/api/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "quick",
          email: devEmail.trim(),
          role: devRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal login lokal.");
        setDevSubmitting(false);
        return;
      }
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
      setDevSubmitting(false);
    }
  }

  async function handleLocalDevCleanup() {
    try {
      setDevCleaning(true);
      const res = await fetch("/api/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cleanup" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal membersihkan akun dev.");
        return;
      }
      toast.success(
        `${data.deletedCount ?? 0} akun dev beserta konten & interaksinya dibersihkan.`
      );
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan jaringan.");
    } finally {
      setDevCleaning(false);
    }
  }

  const mainAccounts = previewAccounts.filter((a) => a.onboardingDone);
  const onboardingAccounts = previewAccounts.filter((a) => !a.onboardingDone);

  return (
    <main className="min-h-screen bg-background flex flex-col justify-between px-6 py-10">
      {/* Top minimal header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BrandMark size="md" />
          <span className="font-semibold text-[15px] tracking-[-0.015em]">
            EgimuLMS
          </span>
        </div>
        <span className="text-[12px] text-subtle-foreground">
          lms.egimu.com
        </span>
      </header>

      {/* Center login card */}
      <section className="w-full max-w-[440px] mx-auto my-auto py-10 egimu-panel-enter">
        <div className="mb-7">
          {previewMode && (
            <Badge tone="blue" className="mb-3">
              <Sparkles className="h-3 w-3" strokeWidth={1.75} />
              Mode Demo · Data Contoh Lokal
            </Badge>
          )}
          {!previewMode && needsFirstAdminSetup && (
            <Badge tone="purple" className="mb-3">
              <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
              Setup Admin Pertama
            </Badge>
          )}
          <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-[1.2] text-foreground">
            {!previewMode && needsFirstAdminSetup
              ? "Atur Admin Pertama"
              : "Masuk ke Portal Mentoring"}
          </h1>
          <p className="mt-2 text-[14px] text-muted-foreground leading-relaxed">
            {previewMode
              ? "Pilih peran di bawah untuk meninjau aplikasi langsung dengan data contoh cohort YTB & TDV."
              : needsFirstAdminSetup
                ? "Belum ada Admin terdaftar. Akun Google pertama yang masuk akan menjadi Admin utama, lalu akses login hanya terbuka untuk email yang diundang."
                : "Gunakan akun Google yang sudah didaftarkan oleh Admin EgimuLMS."}
          </p>
        </div>

        {!previewMode ? (
          <div className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full h-11 text-[14px] font-medium justify-center bg-background hover:bg-secondary border-border"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {googleLoading ? "Mengarahkan ke Google..." : "Lanjutkan dengan Google"}
            </Button>

            <div className="pt-4 border-t border-border text-[12.5px] text-muted-foreground space-y-1.5">
              <p className="font-medium text-foreground">
                {needsFirstAdminSetup
                  ? "Pengaturan Awal (Sekali Saja)"
                  : "Akses Cohort Privat"}
              </p>
              <p>
                {needsFirstAdminSetup ? (
                  "Setelah Admin pertama masuk, akses login otomatis terkunci khusus untuk email yang diundang oleh Admin."
                ) : (
                  <>
                    Pastikan alamat Gmail yang dipilih sama persis dengan yang
                    didaftarkan ke program. Jika tetap ditolak, hubungi Admin
                    agar emailmu diperiksa di daftar peserta, atau kirim email
                    ke{" "}
                    <a
                      href="mailto:lms-support@egimu.com"
                      className="text-primary hover:underline"
                    >
                      lms-support@egimu.com
                    </a>
                    .
                  </>
                )}
              </p>
            </div>

            {localDevBypass && (
              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-muted-foreground">
                    Local Dev Bypass · Real DB
                  </p>
                  <Badge tone="amber">Localhost Only</Badge>
                </div>

                {localDevUsers.length > 0 && (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                    {localDevUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        disabled={loadingId !== null || devSubmitting}
                        onClick={() => handleLocalDevSwitch(u.id)}
                        className="egimu-press w-full text-left flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-secondary/35 px-3 py-2 hover:bg-secondary/70 cursor-pointer disabled:opacity-60"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-medium text-foreground truncate">
                              {u.name}
                            </span>
                            <Badge
                              tone={
                                u.role === "ADMIN"
                                  ? "purple"
                                  : u.role === "MENTOR"
                                    ? "blue"
                                    : "green"
                              }
                            >
                              {u.role}
                            </Badge>
                          </div>
                          <p className="text-[11.5px] text-subtle-foreground truncate">
                            {u.email}
                          </p>
                        </div>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-subtle-foreground shrink-0"
                          strokeWidth={1.6}
                        />
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleLocalDevQuickLogin}
                  className="space-y-2 pt-1"
                >
                  <p className="text-[11.5px] text-subtle-foreground">
                    Atau masuk / buat user baru di DB lokal:
                  </p>
                  <div className="flex gap-1.5">
                    <Input
                      type="email"
                      value={devEmail}
                      onChange={(e) => setDevEmail(e.target.value)}
                      placeholder="email@contoh.com"
                      className="h-8 text-[12.5px]"
                      required
                    />
                    <Select
                      value={devRole}
                      onChange={(e) => setDevRole(e.target.value as UserRole)}
                      className="h-8 w-[108px] shrink-0 text-[12px]"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="MENTOR">MENTOR</option>
                      <option value="MENTEE">MENTEE</option>
                    </Select>
                  </div>
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={devSubmitting || devCleaning || !devEmail.trim()}
                    className="w-full justify-center"
                  >
                    {devSubmitting ? "Masuk..." : "Masuk Tanpa Google OAuth"}
                  </Button>
                </form>

                {devCreatedCount > 0 && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <span className="text-[11.5px] text-subtle-foreground">
                      {devCreatedCount} akun dev (`dev-*`) di DB
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={devCleaning || devSubmitting}
                      onClick={handleLocalDevCleanup}
                      className="text-destructive hover:text-destructive hover:bg-[var(--badge-red-bg)] h-7 px-2 text-[12px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                      {devCleaning ? "Membersihkan..." : "Bersihkan Akun Dev"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              {mainAccounts.map((acc) => {
                const Icon =
                  acc.role === "ADMIN"
                    ? ShieldCheck
                    : acc.role === "MENTOR"
                      ? UserCheck
                      : GraduationCap;
                const tone =
                  acc.role === "ADMIN"
                    ? "purple"
                    : acc.role === "MENTOR"
                      ? "blue"
                      : "green";
                const isLoading = loadingId === acc.id;

                return (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={loadingId !== null}
                    onClick={() => handlePreviewLogin(acc.id)}
                    className="egimu-press w-full text-left flex items-center justify-between gap-3 rounded-[var(--radius)] border border-border bg-background px-3.5 py-3 hover:bg-secondary/70 hover:border-foreground/20 cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 h-8 w-8 rounded-[var(--radius-sm)] bg-secondary flex items-center justify-center text-foreground shrink-0">
                        <Icon className="h-4 w-4" strokeWidth={1.6} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[14px] text-foreground truncate">
                            {acc.name}
                          </span>
                          <Badge tone={tone}>
                            {acc.role === "ADMIN"
                              ? "Admin"
                              : acc.role === "MENTOR"
                                ? "Mentor"
                                : "Mentee"}
                          </Badge>
                        </div>
                        <p className="text-[12.5px] text-muted-foreground truncate mt-0.5">
                          {acc.subtitle}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-subtle-foreground shrink-0"
                      strokeWidth={1.6}
                    />
                    {isLoading && (
                      <span className="sr-only">Memuat...</span>
                    )}
                  </button>
                );
              })}
            </div>

            {onboardingAccounts.length > 0 && (
              <div className="pt-4 border-t border-border">
                <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground mb-2">
                  Uji Coba Formulir Profil Awal
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onboardingAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      disabled={loadingId !== null}
                      onClick={() => handlePreviewLogin(acc.id)}
                      className="egimu-press text-left rounded-[var(--radius)] border border-border bg-secondary/40 px-3 py-2.5 hover:bg-secondary cursor-pointer disabled:opacity-60"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[13px] font-medium text-foreground truncate">
                          {acc.name}
                        </span>
                        <Badge tone={acc.role === "MENTOR" ? "blue" : "amber"}>
                          {acc.role === "MENTOR" ? "Mentor" : "Mentee"}
                        </Badge>
                      </div>
                      <p className="text-[11.5px] text-muted-foreground mt-0.5 line-clamp-1">
                        {acc.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Minimal footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-subtle-foreground/80">
        <span>
          © {new Date().getFullYear()} EgimuLMS · Created by{" "}
          <a
            href="https://github.com/nouseeme"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground underline-offset-4 hover:underline transition-colors"
          >
            Noufal Rizka
          </a>
        </span>
        <div className="flex items-center gap-4">
          <Link
            href="/privacy"
            className="hover:text-foreground transition-colors"
          >
            Privasi
          </Link>
          <Link
            href="/terms"
            className="hover:text-foreground transition-colors"
          >
            Syarat & Ketentuan
          </Link>
        </div>
      </footer>
    </main>
  );
}

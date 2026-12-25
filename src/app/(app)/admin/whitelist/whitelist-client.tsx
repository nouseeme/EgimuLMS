"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { addBulkWhitelist } from "../actions";
import type { UserRole } from "@/db/schema";

export function BulkWhitelistClient({
  classes,
}: {
  classes: { id: string; name: string; program: string }[];
}) {
  const router = useRouter();
  const [rawEmails, setRawEmails] = useState("");
  const [emailsTouched, setEmailsTouched] = useState(false);
  const [role, setRole] = useState<UserRole>("MENTEE");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const parsedTokens = rawEmails
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const invalidEmails = parsedTokens.filter(
    (token) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(token)
  );
  const validEmailsCount = parsedTokens.length - invalidEmails.length;
  const emailError =
    emailsTouched && parsedTokens.length === 0
      ? "Masukkan minimal 1 alamat email."
      : emailsTouched && invalidEmails.length > 0
        ? `Format email tidak valid: ${invalidEmails.slice(0, 2).join(", ")}${invalidEmails.length > 2 ? ` (+${invalidEmails.length - 2} lainnya)` : ""}`
        : undefined;

  function toggleClass(id: string) {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailsTouched(true);
    if (parsedTokens.length === 0 || invalidEmails.length > 0) {
      toast.error(emailError || "Periksa kembali daftar email.");
      return;
    }
    startTransition(async () => {
      const res = await addBulkWhitelist({
        rawEmails,
        role,
        defaultClassIds: selectedClassIds,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`${res.count} email berhasil ditambahkan ke daftar akses.`);
      router.push("/admin/users");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[640px] mx-auto px-6 py-10 space-y-7 egimu-panel-enter"
    >
      <div className="flex items-center gap-2">
        <BackIconButton href="/admin/users" />
        <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
          Undang Email Massal
        </h1>
      </div>

      <div className="space-y-5 pt-5 border-t border-border">
        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Daftar Alamat Email Google
          </span>
          <Textarea
            value={rawEmails}
            onChange={(e) => {
              setRawEmails(e.target.value);
              setEmailsTouched(true);
            }}
            rows={6}
            placeholder={"peserta1@gmail.com\npeserta2@gmail.com\nmentor.baru@gmail.com"}
            aria-invalid={Boolean(emailError)}
            className={emailError ? "border-destructive" : undefined}
            required
          />
          {emailError ? (
            <span className="block text-[11.5px] text-destructive">
              {emailError}
            </span>
          ) : (
            <span className="block text-[11.5px] text-subtle-foreground">
              {validEmailsCount > 0
                ? `${validEmailsCount} email valid terdeteksi. Email yang sudah ada akan diperbarui role & kelas default-nya.`
                : "Email yang sudah ada akan diperbarui role & kelas default-nya."}
            </span>
          )}
        </label>

        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Role Awal
          </span>
          <Select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            <option value="MENTEE">Mentee (Peserta Program)</option>
            <option value="MENTOR">Mentor (Mengisi profil awal saat pertama masuk)</option>
            <option value="ADMIN">Admin (Akses Penuh)</option>
          </Select>
        </label>

        <div className="space-y-2">
          <span className="block text-[12.5px] font-medium text-foreground">
            Masukkan Otomatis ke Kelas (Opsional)
          </span>
          <div className="space-y-1.5">
            {classes.map((cls) => {
              const checked = selectedClassIds.includes(cls.id);
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => toggleClass(cls.id)}
                  className="egimu-press w-full text-left flex items-center justify-between gap-3 rounded-[var(--radius-sm)] border border-border px-3 py-2 hover:bg-secondary/60 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`h-4 w-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-input bg-background"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" strokeWidth={2.2} />}
                    </span>
                    <span className="text-[13px] text-foreground truncate">
                      {cls.name}
                    </span>
                  </div>
                  <Badge tone="gray">{cls.program}</Badge>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-border flex items-center justify-end gap-2">
        <Link
          href="/admin/users"
          className={buttonVariants({ variant: "outline" })}
        >
          Batal
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan Daftar Akses"}
        </Button>
      </div>
    </form>
  );
}

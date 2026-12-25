"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { saveMenteeOnboarding, saveMentorOnboarding } from "./actions";

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[12.5px] font-medium text-foreground">
        {label}
      </span>
      {children}
      {error ? (
        <span className="block text-[11.5px] text-destructive">{error}</span>
      ) : (
        hint && (
          <span className="block text-[11.5px] text-subtle-foreground">
            {hint}
          </span>
        )
      )}
    </label>
  );
}

interface MenteeFormState {
  fullName: string;
  phone: string;
  educationLevel: "SMA" | "S1" | "S2";
  graduationYear: string;
  schoolOrUniversity: string;
  major: string;
  gradeSource: "IJAZAH" | "RAPOR" | "TRANSKRIP";
  lastGrade: string;
  targetScholarship: "YTB" | "TDV";
  targetDegree: string;
  targetMajor: string;
  targetUniversity: string;
}

function validateMenteeField(
  field: keyof MenteeFormState,
  value: string
): string | undefined {
  const v = value.trim();
  switch (field) {
    case "fullName":
      return v.length < 2 ? "Nama lengkap minimal 2 karakter." : undefined;
    case "phone":
      return v.replace(/[^0-9+]/g, "").length < 8
        ? "Nomor WhatsApp minimal 8 digit."
        : undefined;
    case "graduationYear": {
      const n = Number(v);
      return !Number.isInteger(n) || n < 1990 || n > 2035
        ? "Tahun lulus harus antara 1990–2035."
        : undefined;
    }
    case "schoolOrUniversity":
      return v.length < 2
        ? "Asal sekolah/universitas minimal 2 karakter."
        : undefined;
    case "major":
      return v.length < 2 ? "Jurusan/peminatan minimal 2 karakter." : undefined;
    case "lastGrade":
      return v.length < 1 ? "Nilai kelulusan wajib diisi." : undefined;
    case "targetMajor":
      return v.length < 2 ? "Target jurusan minimal 2 karakter." : undefined;
    case "targetUniversity":
      return v.length < 2 ? "Target universitas minimal 2 karakter." : undefined;
    default:
      return undefined;
  }
}

export function MenteeOnboardingForm({
  defaultName,
  email,
}: {
  defaultName: string;
  email: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const storageKey = `egimu:onboarding:mentee:${email}`;

  const [form, setForm] = useState<MenteeFormState>({
    fullName: defaultName,
    phone: "",
    educationLevel: "SMA",
    graduationYear: "2026",
    schoolOrUniversity: "",
    major: "",
    gradeSource: "IJAZAH",
    lastGrade: "",
    targetScholarship: "YTB",
    targetDegree: "S1 (Sarjana)",
    targetMajor: "",
    targetUniversity: "",
  });
  const [touched, setTouched] = useState<
    Partial<Record<keyof MenteeFormState, boolean>>
  >({});

  // Restore draft from sessionStorage on mount
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<MenteeFormState>;
        setForm((prev) => ({ ...prev, ...saved }));
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  function updateField<K extends keyof MenteeFormState>(
    key: K,
    value: MenteeFormState[K]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "educationLevel") {
        next.gradeSource = value === "SMA" ? "IJAZAH" : "TRANSKRIP";
        next.targetDegree =
          value === "SMA"
            ? "S1 (Sarjana)"
            : value === "S1"
              ? "S2 (Master)"
              : "S3 (Doktoral)";
      }
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  const errors: Partial<Record<keyof MenteeFormState, string>> = {};
  (Object.keys(form) as (keyof MenteeFormState)[]).forEach((k) => {
    if (touched[k]) {
      const err = validateMenteeField(k, String(form[k]));
      if (err) errors[k] = err;
    }
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const allTouched: Partial<Record<keyof MenteeFormState, boolean>> = {};
    let firstError: string | undefined;

    (Object.keys(form) as (keyof MenteeFormState)[]).forEach((k) => {
      allTouched[k] = true;
      const err = validateMenteeField(k, String(form[k]));
      if (err && !firstError) firstError = err;
    });
    setTouched(allTouched);

    if (firstError) {
      toast.error(firstError);
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => formData.set(k, String(v)));

    startTransition(async () => {
      const res = await saveMenteeOnboarding(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
      toast.success("Profil berhasil disimpan. Selamat datang di EgimuLMS!");
      router.push("/dashboard?setup=1");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-8 egimu-panel-enter"
    >
      <div>
        <div className="flex items-center gap-2 mb-2.5">
          <Badge tone="green">Profil Awal Mentee</Badge>
          <span className="text-[12px] text-subtle-foreground">{email}</span>
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Lengkapi Profil Peserta
        </h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Data ini akan tampil di kartu ringkasan profilmu agar mentor langsung
          memahami latar belakang &amp; target beasiswamu saat mereview tugasmu.
        </p>
      </div>

      {/* Section 1: Biodata */}
      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          1. Biodata Dasar
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nama Lengkap" error={errors.fullName}>
            <Input
              name="fullName"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder="Contoh: Aulia Rahma"
              aria-invalid={Boolean(errors.fullName)}
              className={cn(errors.fullName && "border-destructive")}
              required
            />
          </Field>
          <Field label="Nomor WhatsApp" error={errors.phone}>
            <Input
              name="phone"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="+62 812-3456-7890"
              aria-invalid={Boolean(errors.phone)}
              className={cn(errors.phone && "border-destructive")}
              required
            />
          </Field>
        </div>
      </section>

      {/* Section 2: Pendidikan Terakhir */}
      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          2. Pendidikan Terakhir
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Jenjang Terakhir">
            <Select
              name="educationLevel"
              value={form.educationLevel}
              onChange={(e) =>
                updateField(
                  "educationLevel",
                  e.target.value as "SMA" | "S1" | "S2"
                )
              }
            >
              <option value="SMA">SMA / MA / SMK (Pelamar S1)</option>
              <option value="S1">S1 / D4 (Pelamar S2)</option>
              <option value="S2">S2 (Pelamar S3)</option>
            </Select>
          </Field>
          <Field label="Tahun Lulus" error={errors.graduationYear}>
            <Input
              name="graduationYear"
              type="number"
              min={1990}
              max={2035}
              value={form.graduationYear}
              onChange={(e) => updateField("graduationYear", e.target.value)}
              aria-invalid={Boolean(errors.graduationYear)}
              className={cn(errors.graduationYear && "border-destructive")}
              required
            />
          </Field>
          <Field
            label={
              form.educationLevel === "SMA"
                ? "Asal Sekolah (SMA / MA / SMK)"
                : "Asal Universitas"
            }
            error={errors.schoolOrUniversity}
          >
            <Input
              name="schoolOrUniversity"
              value={form.schoolOrUniversity}
              onChange={(e) =>
                updateField("schoolOrUniversity", e.target.value)
              }
              placeholder={
                form.educationLevel === "SMA"
                  ? "Contoh: MAN Insan Cendekia Serpong"
                  : "Contoh: Institut Teknologi Bandung"
              }
              aria-invalid={Boolean(errors.schoolOrUniversity)}
              className={cn(errors.schoolOrUniversity && "border-destructive")}
              required
            />
          </Field>
          <Field
            label={
              form.educationLevel === "SMA"
                ? "Jurusan / Peminatan"
                : "Program Studi / Jurusan"
            }
            error={errors.major}
          >
            <Input
              name="major"
              value={form.major}
              onChange={(e) => updateField("major", e.target.value)}
              placeholder={
                form.educationLevel === "SMA"
                  ? "Contoh: MIPA / IPS / Keagamaan"
                  : "Contoh: Teknik Informatika"
              }
              aria-invalid={Boolean(errors.major)}
              className={cn(errors.major && "border-destructive")}
              required
            />
          </Field>
          <Field label="Sumber Nilai Kelulusan">
            <Select
              name="gradeSource"
              value={form.gradeSource}
              onChange={(e) =>
                updateField(
                  "gradeSource",
                  e.target.value as "IJAZAH" | "RAPOR" | "TRANSKRIP"
                )
              }
            >
              <option value="IJAZAH">Ijazah Akhir</option>
              <option value="RAPOR">Rapor Semester Terakhir</option>
              <option value="TRANSKRIP">Transkrip Nilai / IPK</option>
            </Select>
          </Field>
          <Field
            label="Nilai Kelulusan Terakhir"
            hint={
              form.educationLevel === "SMA"
                ? "Skala 100 (mis. 91.5 / 100)"
                : "Skala IPK 4.00 (mis. 3.75 / 4.00)"
            }
            error={errors.lastGrade}
          >
            <Input
              name="lastGrade"
              value={form.lastGrade}
              onChange={(e) => updateField("lastGrade", e.target.value)}
              placeholder={
                form.educationLevel === "SMA" ? "91.5 / 100" : "3.75 / 4.00"
              }
              aria-invalid={Boolean(errors.lastGrade)}
              className={cn(errors.lastGrade && "border-destructive")}
              required
            />
          </Field>
        </div>
      </section>

      {/* Section 3: Target Beasiswa */}
      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          3. Target Beasiswa Turki
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Program Beasiswa">
            <Select
              name="targetScholarship"
              value={form.targetScholarship}
              onChange={(e) =>
                updateField("targetScholarship", e.target.value as "YTB" | "TDV")
              }
            >
              <option value="YTB">YTB (Türkiye Bursları)</option>
              <option value="TDV">TDV (Türkiye Diyanet Vakfı)</option>
            </Select>
          </Field>
          <Field label="Target Jenjang">
            <Select
              name="targetDegree"
              value={form.targetDegree}
              onChange={(e) => updateField("targetDegree", e.target.value)}
            >
              <option value="S1 (Sarjana)">S1 (Sarjana)</option>
              <option value="S2 (Master)">S2 (Master)</option>
              <option value="S3 (Doktoral)">S3 (Doktoral)</option>
            </Select>
          </Field>
          <Field label="Target Jurusan" error={errors.targetMajor}>
            <Input
              name="targetMajor"
              value={form.targetMajor}
              onChange={(e) => updateField("targetMajor", e.target.value)}
              placeholder="Contoh: Computer Engineering"
              aria-invalid={Boolean(errors.targetMajor)}
              className={cn(errors.targetMajor && "border-destructive")}
              required
            />
          </Field>
          <Field label="Target Universitas Utama" error={errors.targetUniversity}>
            <Input
              name="targetUniversity"
              value={form.targetUniversity}
              onChange={(e) => updateField("targetUniversity", e.target.value)}
              placeholder="Contoh: METU / ITU / Marmara"
              aria-invalid={Boolean(errors.targetUniversity)}
              className={cn(errors.targetUniversity && "border-destructive")}
              required
            />
          </Field>
        </div>
      </section>

      <div className="pt-6 border-t border-border flex items-center justify-end">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan & Masuk ke Dashboard"}
          <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
        </Button>
      </div>
    </form>
  );
}

interface MentorFormState {
  fullName: string;
  phone: string;
  university: string;
  major: string;
  domicile: string;
  arrivalYear: string;
  scholarshipStatus: "YTB" | "TDV" | "ALUMNI" | "MANDIRI";
}

function validateMentorField(
  field: keyof MentorFormState,
  value: string
): string | undefined {
  const v = value.trim();
  switch (field) {
    case "fullName":
      return v.length < 2 ? "Nama lengkap minimal 2 karakter." : undefined;
    case "phone":
      return v.replace(/[^0-9+]/g, "").length < 8
        ? "Nomor WhatsApp minimal 8 digit."
        : undefined;
    case "university":
      return v.length < 2 ? "Universitas minimal 2 karakter." : undefined;
    case "major":
      return v.length < 2 ? "Jurusan minimal 2 karakter." : undefined;
    case "domicile":
      return v.length < 2 ? "Domisili minimal 2 karakter." : undefined;
    case "arrivalYear": {
      const n = Number(v);
      return !Number.isInteger(n) || n < 2000 || n > 2035
        ? "Tahun kedatangan harus antara 2000–2035."
        : undefined;
    }
    default:
      return undefined;
  }
}

export function MentorOnboardingForm({
  defaultName,
  email,
}: {
  defaultName: string;
  email: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const storageKey = `egimu:onboarding:mentor:${email}`;

  const [form, setForm] = useState<MentorFormState>({
    fullName: defaultName,
    phone: "",
    university: "",
    major: "",
    domicile: "",
    arrivalYear: "2022",
    scholarshipStatus: "YTB",
  });
  const [touched, setTouched] = useState<
    Partial<Record<keyof MentorFormState, boolean>>
  >({});

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<MentorFormState>;
        setForm((prev) => ({ ...prev, ...saved }));
      }
    } catch {
      // Ignore
    }
  }, [storageKey]);

  function updateField<K extends keyof MentorFormState>(
    key: K,
    value: MentorFormState[K]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  const errors: Partial<Record<keyof MentorFormState, string>> = {};
  (Object.keys(form) as (keyof MentorFormState)[]).forEach((k) => {
    if (touched[k]) {
      const err = validateMentorField(k, String(form[k]));
      if (err) errors[k] = err;
    }
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const allTouched: Partial<Record<keyof MentorFormState, boolean>> = {};
    let firstError: string | undefined;

    (Object.keys(form) as (keyof MentorFormState)[]).forEach((k) => {
      allTouched[k] = true;
      const err = validateMentorField(k, String(form[k]));
      if (err && !firstError) firstError = err;
    });
    setTouched(allTouched);

    if (firstError) {
      toast.error(firstError);
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([k, v]) => formData.set(k, String(v)));

    startTransition(async () => {
      const res = await saveMentorOnboarding(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }
      toast.success("Profil mentor tersimpan. Selamat bertugas!");
      router.push("/dashboard?setup=1");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-8 egimu-panel-enter"
    >
      <div>
        <div className="flex items-center gap-2 mb-2.5">
          <Badge tone="blue">Profil Awal Mentor</Badge>
          <span className="text-[12px] text-subtle-foreground">{email}</span>
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Lengkapi Profil Mentor
        </h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Akunmu terdaftar sebagai Mentor. Lengkapi data berikut untuk direktori
          mentor &amp; penugasan kelas.
        </p>
      </div>

      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          1. Identitas &amp; Kontak
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nama Lengkap" error={errors.fullName}>
            <Input
              name="fullName"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder="Contoh: Farhan Pratama"
              aria-invalid={Boolean(errors.fullName)}
              className={cn(errors.fullName && "border-destructive")}
              required
            />
          </Field>
          <Field label="Nomor WhatsApp" error={errors.phone}>
            <Input
              name="phone"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="+90 555 214 8890"
              aria-invalid={Boolean(errors.phone)}
              className={cn(errors.phone && "border-destructive")}
              required
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          2. Akademik &amp; Domisili di Turki
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Universitas" error={errors.university}>
            <Input
              name="university"
              value={form.university}
              onChange={(e) => updateField("university", e.target.value)}
              placeholder="Contoh: Middle East Technical University"
              aria-invalid={Boolean(errors.university)}
              className={cn(errors.university && "border-destructive")}
              required
            />
          </Field>
          <Field label="Jurusan" error={errors.major}>
            <Input
              name="major"
              value={form.major}
              onChange={(e) => updateField("major", e.target.value)}
              placeholder="Contoh: Computer Engineering"
              aria-invalid={Boolean(errors.major)}
              className={cn(errors.major && "border-destructive")}
              required
            />
          </Field>
          <Field label="Domisili (Kota)" error={errors.domicile}>
            <Input
              name="domicile"
              value={form.domicile}
              onChange={(e) => updateField("domicile", e.target.value)}
              placeholder="Contoh: Ankara / Istanbul / Bursa"
              aria-invalid={Boolean(errors.domicile)}
              className={cn(errors.domicile && "border-destructive")}
              required
            />
          </Field>
          <Field label="Tahun Kedatangan ke Turki" error={errors.arrivalYear}>
            <Input
              name="arrivalYear"
              type="number"
              min={2000}
              max={2035}
              value={form.arrivalYear}
              onChange={(e) => updateField("arrivalYear", e.target.value)}
              aria-invalid={Boolean(errors.arrivalYear)}
              className={cn(errors.arrivalYear && "border-destructive")}
              required
            />
          </Field>
          <Field label="Status Beasiswa">
            <Select
              name="scholarshipStatus"
              value={form.scholarshipStatus}
              onChange={(e) =>
                updateField(
                  "scholarshipStatus",
                  e.target.value as "YTB" | "TDV" | "ALUMNI" | "MANDIRI"
                )
              }
            >
              <option value="YTB">Awardee YTB</option>
              <option value="TDV">Awardee TDV</option>
              <option value="ALUMNI">Alumni Turki</option>
              <option value="MANDIRI">Mandiri</option>
            </Select>
          </Field>
        </div>
      </section>

      <div className="pt-6 border-t border-border flex items-center justify-end">
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Simpan & Masuk ke Dashboard"}
          <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
        </Button>
      </div>
    </form>
  );
}

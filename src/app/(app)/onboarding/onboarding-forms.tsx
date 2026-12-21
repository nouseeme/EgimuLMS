"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { saveMenteeOnboarding, saveMentorOnboarding } from "./actions";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-[12.5px] font-medium text-foreground">
        {label}
      </span>
      {children}
      {hint && (
        <span className="block text-[11.5px] text-subtle-foreground">
          {hint}
        </span>
      )}
    </label>
  );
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
  const [educationLevel, setEducationLevel] = useState<"SMA" | "S1" | "S2">(
    "SMA"
  );

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await saveMenteeOnboarding(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Profil onboarding tersimpan. Selamat datang di EgimuLMS!");
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="space-y-8 egimu-panel-enter">
      <div>
        <div className="flex items-center gap-2 mb-2.5">
          <Badge tone="green">Onboarding Mentee</Badge>
          <span className="text-[12px] text-subtle-foreground">{email}</span>
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Lengkapi Profil Peserta
        </h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Data ini diringkas menjadi Mentee Snapshot Card agar mentor dapat
          langsung memahami latar belakang & target beasiswamu saat review LoI.
        </p>
      </div>

      {/* Section 1: Biodata */}
      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          1. Biodata Dasar
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nama Lengkap">
            <Input
              name="fullName"
              defaultValue={defaultName}
              placeholder="Contoh: Aulia Rahma"
              required
            />
          </Field>
          <Field label="Nomor WhatsApp">
            <Input
              name="phone"
              placeholder="+62 812-3456-7890"
              required
            />
          </Field>
        </div>
      </section>

      {/* Section 2: Pendidikan Terakhir (Separated fields, supports SMA & S1/S2) */}
      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          2. Pendidikan Terakhir
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Jenjang Terakhir">
            <Select
              name="educationLevel"
              value={educationLevel}
              onChange={(e) =>
                setEducationLevel(e.target.value as "SMA" | "S1" | "S2")
              }
            >
              <option value="SMA">SMA / MA / SMK (Pelamar S1)</option>
              <option value="S1">S1 / D4 (Pelamar S2)</option>
              <option value="S2">S2 (Pelamar S3)</option>
            </Select>
          </Field>
          <Field label="Tahun Lulus">
            <Input
              name="graduationYear"
              type="number"
              min={1995}
              max={2035}
              defaultValue={2026}
              required
            />
          </Field>
          <Field
            label={
              educationLevel === "SMA"
                ? "Asal Sekolah (SMA / MA / SMK)"
                : "Asal Universitas"
            }
          >
            <Input
              name="schoolOrUniversity"
              placeholder={
                educationLevel === "SMA"
                  ? "Contoh: MAN Insan Cendekia Serpong"
                  : "Contoh: Institut Teknologi Bandung"
              }
              required
            />
          </Field>
          <Field
            label={
              educationLevel === "SMA"
                ? "Jurusan / Peminatan"
                : "Program Studi / Jurusan"
            }
          >
            <Input
              name="major"
              placeholder={
                educationLevel === "SMA"
                  ? "Contoh: MIPA / IPS / Keagamaan"
                  : "Contoh: Teknik Informatika"
              }
              required
            />
          </Field>
          <Field label="Sumber Nilai Kelulusan">
            <Select
              name="gradeSource"
              defaultValue={educationLevel === "SMA" ? "IJAZAH" : "TRANSKRIP"}
            >
              <option value="IJAZAH">Ijazah Akhir</option>
              <option value="RAPOR">Rapor Semester Terakhir</option>
              <option value="TRANSKRIP">Transkrip Nilai / IPK</option>
            </Select>
          </Field>
          <Field
            label="Nilai Kelulusan Terakhir"
            hint={
              educationLevel === "SMA"
                ? "Skala 100 (mis. 91.5 / 100)"
                : "Skala IPK 4.00 (mis. 3.75 / 4.00)"
            }
          >
            <Input
              name="lastGrade"
              placeholder={
                educationLevel === "SMA" ? "91.5 / 100" : "3.75 / 4.00"
              }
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
            <Select name="targetScholarship" defaultValue="YTB">
              <option value="YTB">YTB (Türkiye Bursları)</option>
              <option value="TDV">TDV (Türkiye Diyanet Vakfı)</option>
            </Select>
          </Field>
          <Field label="Target Jenjang">
            <Select
              name="targetDegree"
              defaultValue={
                educationLevel === "SMA"
                  ? "S1 (Sarjana)"
                  : educationLevel === "S1"
                    ? "S2 (Master)"
                    : "S3 (Doktoral)"
              }
            >
              <option value="S1 (Sarjana)">S1 (Sarjana)</option>
              <option value="S2 (Master)">S2 (Master)</option>
              <option value="S3 (Doktoral)">S3 (Doktoral)</option>
            </Select>
          </Field>
          <Field label="Target Jurusan">
            <Input
              name="targetMajor"
              placeholder="Contoh: Computer Engineering"
              required
            />
          </Field>
          <Field label="Target Universitas Utama">
            <Input
              name="targetUniversity"
              placeholder="Contoh: METU / ITU / Marmara"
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

export function MentorOnboardingForm({
  defaultName,
  email,
}: {
  defaultName: string;
  email: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await saveMentorOnboarding(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Profil mentor tersimpan. Selamat bertugas!");
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="space-y-8 egimu-panel-enter">
      <div>
        <div className="flex items-center gap-2 mb-2.5">
          <Badge tone="blue">Onboarding Mentor</Badge>
          <span className="text-[12px] text-subtle-foreground">{email}</span>
        </div>
        <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Lengkapi Profil Mentor
        </h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          Akun kamu terdaftar sebagai Mentor di whitelist cohort. Lengkapi data
          berikut untuk direktori mentor & rekap penugasan kelas.
        </p>
      </div>

      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          1. Identitas & Kontak
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nama Lengkap">
            <Input
              name="fullName"
              defaultValue={defaultName}
              placeholder="Contoh: Farhan Pratama"
              required
            />
          </Field>
          <Field label="Nomor WhatsApp">
            <Input name="phone" placeholder="+90 555 214 8890" required />
          </Field>
        </div>
      </section>

      <section className="space-y-4 pt-6 border-t border-border">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          2. Akademik & Domisili di Turki
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Universitas">
            <Input
              name="university"
              placeholder="Contoh: Middle East Technical University"
              required
            />
          </Field>
          <Field label="Jurusan">
            <Input
              name="major"
              placeholder="Contoh: Computer Engineering"
              required
            />
          </Field>
          <Field label="Domisili (Kota)">
            <Input
              name="domicile"
              placeholder="Contoh: Ankara / Istanbul / Bursa"
              required
            />
          </Field>
          <Field label="Tahun Kedatangan ke Turki">
            <Input
              name="arrivalYear"
              type="number"
              min={2005}
              max={2035}
              defaultValue={2022}
              required
            />
          </Field>
          <Field label="Status Beasiswa">
            <Select name="scholarshipStatus" defaultValue="YTB">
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

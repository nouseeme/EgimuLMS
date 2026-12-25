"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type {
  EducationLevel,
  GradeSource,
  ScholarshipTarget,
  UserRole,
} from "@/db/schema";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  removeAvatarAction,
  revertGoogleAvatarAction,
  updateMenteeAcademicProfileAction,
} from "./actions";

export interface ProfileMenteeData {
  phone: string;
  educationLevel: EducationLevel;
  schoolOrUniversity: string;
  major: string;
  graduationYear: number;
  gradeSource: GradeSource;
  lastGrade: string;
  targetScholarship: ScholarshipTarget;
  targetDegree: string;
  targetMajor: string;
  targetUniversity: string;
}

export interface ProfileMentorData {
  phone: string;
  university: string;
  major: string;
  domicile: string;
  arrivalYear: number;
  scholarshipStatus: string;
}

export function ProfileClient({
  user,
  menteeProfile,
  mentorProfile,
}: {
  user: {
    name: string;
    email: string;
    role: UserRole;
    image: string | null;
    googleImage: string | null;
  };
  menteeProfile: ProfileMenteeData | null;
  mentorProfile: ProfileMentorData | null;
}) {
  const router = useRouter();
  const [avatarPending, startAvatarTransition] = useTransition();
  const [savePending, startSaveTransition] = useTransition();

  const [currentImage, setCurrentImage] = useState<string | null>(user.image);
  const [googleImage, setGoogleImage] = useState<string | null>(
    user.googleImage ?? user.image
  );

  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    menteeProfile?.educationLevel ?? "SMA"
  );
  const [schoolOrUniversity, setSchoolOrUniversity] = useState(
    menteeProfile?.schoolOrUniversity ?? ""
  );
  const [major, setMajor] = useState(menteeProfile?.major ?? "");
  const [graduationYear, setGraduationYear] = useState(
    String(menteeProfile?.graduationYear ?? 2026)
  );
  const [gradeSource, setGradeSource] = useState<GradeSource>(
    menteeProfile?.gradeSource ?? "IJAZAH"
  );
  const [lastGrade, setLastGrade] = useState(menteeProfile?.lastGrade ?? "");
  const [targetScholarship, setTargetScholarship] = useState<ScholarshipTarget>(
    menteeProfile?.targetScholarship ?? "YTB"
  );
  const [targetDegree, setTargetDegree] = useState(
    menteeProfile?.targetDegree ?? "S1 (Sarjana)"
  );
  const [targetMajor, setTargetMajor] = useState(
    menteeProfile?.targetMajor ?? ""
  );
  const [targetUniversity, setTargetUniversity] = useState(
    menteeProfile?.targetUniversity ?? ""
  );

  const canRemovePhoto = Boolean(currentImage);
  const canRevertGooglePhoto =
    Boolean(googleImage) && currentImage !== googleImage;

  function handleRemoveAvatar() {
    startAvatarTransition(async () => {
      const res = await removeAvatarAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCurrentImage(res.image);
      setGoogleImage(res.googleImage);
      toast.success("Foto profil dihapus.");
      router.refresh();
    });
  }

  function handleRevertAvatar() {
    startAvatarTransition(async () => {
      const res = await revertGoogleAvatarAction();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCurrentImage(res.image);
      setGoogleImage(res.googleImage);
      toast.success("Foto profil Google dipulihkan.");
      router.refresh();
    });
  }

  function handleSaveMenteeProfile(e: React.FormEvent) {
    e.preventDefault();
    startSaveTransition(async () => {
      const res = await updateMenteeAcademicProfileAction({
        educationLevel,
        schoolOrUniversity,
        major,
        graduationYear: Number(graduationYear),
        gradeSource,
        lastGrade,
        targetScholarship,
        targetDegree,
        targetMajor,
        targetUniversity,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Data pendidikan dan target beasiswa berhasil diperbarui.");
      router.refresh();
    });
  }

  const roleBadgeTone =
    user.role === "ADMIN" ? "purple" : user.role === "MENTOR" ? "blue" : "green";
  const roleLabel =
    user.role === "ADMIN"
      ? "Admin"
      : user.role === "MENTOR"
        ? "Mentor"
        : "Mentee";

  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 egimu-panel-enter">
      <div className="space-y-1">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Profil Saya
        </h1>
        <p className="text-[14px] text-muted-foreground">
          {user.role === "MENTEE"
            ? "Kelola foto profil serta perbarui data pendidikan dan target beasiswamu."
            : "Informasi akun dan pengaturan foto profilmu."}
        </p>
      </div>

      {/* Account & Avatar Card */}
      <section className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              name={user.name}
              image={currentImage}
              size="md"
              className="h-12 w-12 text-[15px]"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[16px] font-semibold text-foreground truncate">
                  {user.name}
                </h2>
                <Badge tone={roleBadgeTone}>{roleLabel}</Badge>
              </div>
              <p className="text-[13px] text-muted-foreground truncate">
                {user.email}
              </p>
              {(menteeProfile?.phone || mentorProfile?.phone) && (
                <p className="text-[12px] text-subtle-foreground">
                  WhatsApp: {menteeProfile?.phone || mentorProfile?.phone}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {canRevertGooglePhoto && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={avatarPending}
                onClick={handleRevertAvatar}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                Gunakan Foto Google
              </Button>
            )}
            {canRemovePhoto && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={avatarPending}
                onClick={handleRemoveAvatar}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                Hapus Foto
              </Button>
            )}
          </div>
        </div>

        <p className="text-[12px] text-subtle-foreground pt-3 border-t border-[var(--border-subtle)]">
          Nama dan email mengikuti data pendaftaran akunmu. Untuk foto profil,
          kamu dapat menghapus foto agar menampilkan inisial atau mengembalikan
          foto dari akun Google.
        </p>
      </section>

      {/* Mentee Editable Academic & Scholarship Form */}
      {user.role === "MENTEE" && menteeProfile && (
        <form onSubmit={handleSaveMenteeProfile} className="space-y-6">
          {/* Data Pendidikan */}
          <section className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-5 space-y-4">
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                Edit Profil
              </p>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground mt-0.5">
                Data Pendidikan
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Jenjang Pendidikan Terakhir
                </span>
                <Select
                  value={educationLevel}
                  onChange={(e) =>
                    setEducationLevel(e.target.value as EducationLevel)
                  }
                >
                  <option value="SMA">SMA / MA / SMK</option>
                  <option value="S1">S1 / D4</option>
                  <option value="S2">S2</option>
                </Select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Tahun Lulus
                </span>
                <Input
                  type="number"
                  min={1990}
                  max={2035}
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Asal Sekolah / Universitas
                </span>
                <Input
                  value={schoolOrUniversity}
                  onChange={(e) => setSchoolOrUniversity(e.target.value)}
                  placeholder="Contoh: SMAN 1 Bandung / ITB"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Jurusan / Peminatan
                </span>
                <Input
                  value={major}
                  onChange={(e) => setMajor(e.target.value)}
                  placeholder="Contoh: IPA / Teknik Informatika"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Sumber Nilai
                </span>
                <Select
                  value={gradeSource}
                  onChange={(e) =>
                    setGradeSource(e.target.value as GradeSource)
                  }
                >
                  <option value="IJAZAH">Ijazah</option>
                  <option value="RAPOR">Rapor</option>
                  <option value="TRANSKRIP">Transkrip</option>
                </Select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Nilai Terakhir / IPK
                </span>
                <Input
                  value={lastGrade}
                  onChange={(e) => setLastGrade(e.target.value)}
                  placeholder="Contoh: 91.5 / 3.75"
                  required
                />
              </label>
            </div>
          </section>

          {/* Target Beasiswa */}
          <section className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-5 space-y-4">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
              Target Beasiswa
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Program Beasiswa
                </span>
                <Select
                  value={targetScholarship}
                  onChange={(e) =>
                    setTargetScholarship(e.target.value as ScholarshipTarget)
                  }
                >
                  <option value="YTB">YTB (Türkiye Bursları)</option>
                  <option value="TDV">TDV (Türkiye Diyanet Vakfı)</option>
                </Select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Jenjang Tujuan
                </span>
                <Select
                  value={targetDegree}
                  onChange={(e) => setTargetDegree(e.target.value)}
                >
                  <option value="S1 (Sarjana)">S1 (Sarjana)</option>
                  <option value="S2 (Magister)">S2 (Magister)</option>
                  <option value="S3 (Doktor)">S3 (Doktor)</option>
                </Select>
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Target Jurusan
                </span>
                <Input
                  value={targetMajor}
                  onChange={(e) => setTargetMajor(e.target.value)}
                  placeholder="Contoh: Computer Engineering"
                  required
                />
              </label>

              <label className="block space-y-1.5">
                <span className="block text-[12.5px] font-medium text-foreground">
                  Target Universitas
                </span>
                <Input
                  value={targetUniversity}
                  onChange={(e) => setTargetUniversity(e.target.value)}
                  placeholder="Contoh: METU / ITU / Ankara University"
                  required
                />
              </label>
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="md" disabled={savePending}>
              <Save className="h-4 w-4" strokeWidth={1.7} />
              {savePending ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      )}

      {/* Mentor Read-Only Profile Summary */}
      {user.role === "MENTOR" && mentorProfile && (
        <section className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-5 space-y-3">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
            Informasi Mentor
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
            <div>
              <p className="text-[12px] text-subtle-foreground">Universitas</p>
              <p className="font-medium text-foreground mt-0.5">
                {mentorProfile.university}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-subtle-foreground">Jurusan</p>
              <p className="font-medium text-foreground mt-0.5">
                {mentorProfile.major}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-subtle-foreground">
                Domisili di Turki
              </p>
              <p className="font-medium text-foreground mt-0.5">
                {mentorProfile.domicile} (sejak {mentorProfile.arrivalYear})
              </p>
            </div>
            <div>
              <p className="text-[12px] text-subtle-foreground">
                Status Beasiswa
              </p>
              <p className="font-medium text-foreground mt-0.5">
                {mentorProfile.scholarshipStatus}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

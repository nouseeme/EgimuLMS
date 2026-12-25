"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  getDb,
  menteeProfiles,
  users,
  type EducationLevel,
  type GradeSource,
  type ScholarshipTarget,
} from "@/db";
import { requireUser } from "@/lib/auth";

export async function removeAvatarAction() {
  const user = await requireUser();
  const db = await getDb();

  const [existing] = await db
    .select({ image: users.image, googleImage: users.googleImage })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!existing) {
    return { ok: false as const, error: "Pengguna tidak ditemukan." };
  }

  // Preserve current Google image before clearing so user can always revert
  const preservedGoogleImage = existing.googleImage ?? existing.image ?? null;

  await db
    .update(users)
    .set({
      image: null,
      googleImage: preservedGoogleImage,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return {
    ok: true as const,
    image: null as string | null,
    googleImage: preservedGoogleImage,
  };
}

export async function revertGoogleAvatarAction() {
  const user = await requireUser();
  const db = await getDb();

  const [existing] = await db
    .select({ image: users.image, googleImage: users.googleImage })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!existing?.googleImage) {
    return {
      ok: false as const,
      error: "Foto profil Google tidak tersedia untuk akun ini.",
    };
  }

  await db
    .update(users)
    .set({
      image: existing.googleImage,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return {
    ok: true as const,
    image: existing.googleImage,
    googleImage: existing.googleImage,
  };
}

export async function updateMenteeAcademicProfileAction(input: {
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
}) {
  const user = await requireUser({ roles: ["MENTEE"] });

  const schoolOrUniversity = input.schoolOrUniversity.trim();
  const major = input.major.trim();
  const lastGrade = input.lastGrade.trim();
  const targetDegree = input.targetDegree.trim();
  const targetMajor = input.targetMajor.trim();
  const targetUniversity = input.targetUniversity.trim();

  if (
    schoolOrUniversity.length < 2 ||
    major.length < 2 ||
    lastGrade.length < 1 ||
    targetDegree.length < 2 ||
    targetMajor.length < 2 ||
    targetUniversity.length < 2
  ) {
    return {
      ok: false as const,
      error: "Mohon lengkapi semua data pendidikan dan target beasiswa.",
    };
  }

  if (
    !Number.isInteger(input.graduationYear) ||
    input.graduationYear < 1990 ||
    input.graduationYear > 2035
  ) {
    return {
      ok: false as const,
      error: "Tahun lulus harus antara 1990–2035.",
    };
  }

  const db = await getDb();
  const [existing] = await db
    .select({ userId: menteeProfiles.userId })
    .from(menteeProfiles)
    .where(eq(menteeProfiles.userId, user.id))
    .limit(1);

  if (!existing) {
    return {
      ok: false as const,
      error: "Data profil mentee belum tersedia.",
    };
  }

  await db
    .update(menteeProfiles)
    .set({
      educationLevel: input.educationLevel,
      schoolOrUniversity,
      major,
      graduationYear: input.graduationYear,
      gradeSource: input.gradeSource,
      lastGrade,
      targetScholarship: input.targetScholarship,
      targetDegree,
      targetMajor,
      targetUniversity,
      updatedAt: new Date(),
    })
    .where(eq(menteeProfiles.userId, user.id));

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

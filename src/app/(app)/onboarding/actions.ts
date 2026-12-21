"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, menteeProfiles, mentorProfiles, users } from "@/db";
import { requireUser } from "@/lib/auth";

const menteeSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter"),
  phone: z.string().trim().min(8, "Nomor WhatsApp tidak valid"),
  educationLevel: z.enum(["SMA", "S1", "S2"]),
  schoolOrUniversity: z
    .string()
    .trim()
    .min(2, "Asal sekolah/universitas wajib diisi"),
  major: z.string().trim().min(2, "Jurusan/peminatan wajib diisi"),
  graduationYear: z.coerce.number().int().min(1990).max(2035),
  gradeSource: z.enum(["IJAZAH", "RAPOR", "TRANSKRIP"]),
  lastGrade: z.string().trim().min(1, "Nilai kelulusan terakhir wajib diisi"),
  targetScholarship: z.enum(["YTB", "TDV"]),
  targetDegree: z.string().trim().min(2, "Target jenjang wajib diisi"),
  targetMajor: z.string().trim().min(2, "Target jurusan wajib diisi"),
  targetUniversity: z.string().trim().min(2, "Target universitas wajib diisi"),
});

const mentorSchema = z.object({
  fullName: z.string().trim().min(2, "Nama lengkap minimal 2 karakter"),
  phone: z.string().trim().min(8, "Nomor WhatsApp tidak valid"),
  university: z.string().trim().min(2, "Universitas wajib diisi"),
  major: z.string().trim().min(2, "Jurusan wajib diisi"),
  domicile: z.string().trim().min(2, "Domisili wajib diisi"),
  arrivalYear: z.coerce.number().int().min(2000).max(2035),
  scholarshipStatus: z.enum(["YTB", "TDV", "ALUMNI", "MANDIRI"]),
});

export async function saveMenteeOnboarding(formData: FormData) {
  const user = await requireUser({ allowIncompleteOnboarding: true });
  const parsed = menteeSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    educationLevel: formData.get("educationLevel"),
    schoolOrUniversity: formData.get("schoolOrUniversity"),
    major: formData.get("major"),
    graduationYear: formData.get("graduationYear"),
    gradeSource: formData.get("gradeSource"),
    lastGrade: formData.get("lastGrade"),
    targetScholarship: formData.get("targetScholarship"),
    targetDegree: formData.get("targetDegree"),
    targetMajor: formData.get("targetMajor"),
    targetUniversity: formData.get("targetUniversity"),
  });

  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Periksa kembali data form.",
    };
  }

  const db = await getDb();
  const data = parsed.data;

  await db
    .insert(menteeProfiles)
    .values({
      userId: user.id,
      phone: data.phone,
      educationLevel: data.educationLevel,
      schoolOrUniversity: data.schoolOrUniversity,
      major: data.major,
      graduationYear: data.graduationYear,
      gradeSource: data.gradeSource,
      lastGrade: data.lastGrade,
      targetScholarship: data.targetScholarship,
      targetDegree: data.targetDegree,
      targetMajor: data.targetMajor,
      targetUniversity: data.targetUniversity,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: menteeProfiles.userId,
      set: {
        phone: data.phone,
        educationLevel: data.educationLevel,
        schoolOrUniversity: data.schoolOrUniversity,
        major: data.major,
        graduationYear: data.graduationYear,
        gradeSource: data.gradeSource,
        lastGrade: data.lastGrade,
        targetScholarship: data.targetScholarship,
        targetDegree: data.targetDegree,
        targetMajor: data.targetMajor,
        targetUniversity: data.targetUniversity,
        updatedAt: new Date(),
      },
    });

  await db
    .update(users)
    .set({
      name: data.fullName,
      hasCompletedOnboarding: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  return { ok: true as const };
}

export async function saveMentorOnboarding(formData: FormData) {
  const user = await requireUser({ allowIncompleteOnboarding: true });
  const parsed = mentorSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    university: formData.get("university"),
    major: formData.get("major"),
    domicile: formData.get("domicile"),
    arrivalYear: formData.get("arrivalYear"),
    scholarshipStatus: formData.get("scholarshipStatus"),
  });

  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Periksa kembali data form.",
    };
  }

  const db = await getDb();
  const data = parsed.data;

  await db
    .insert(mentorProfiles)
    .values({
      userId: user.id,
      phone: data.phone,
      university: data.university,
      major: data.major,
      domicile: data.domicile,
      arrivalYear: data.arrivalYear,
      scholarshipStatus: data.scholarshipStatus,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: mentorProfiles.userId,
      set: {
        phone: data.phone,
        university: data.university,
        major: data.major,
        domicile: data.domicile,
        arrivalYear: data.arrivalYear,
        scholarshipStatus: data.scholarshipStatus,
        updatedAt: new Date(),
      },
    });

  await db
    .update(users)
    .set({
      name: data.fullName,
      hasCompletedOnboarding: true,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/dashboard");
  revalidatePath("/onboarding");
  return { ok: true as const };
}

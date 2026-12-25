"use server";

import crypto from "crypto";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  classMembers,
  classSessions,
  getDb,
  notifications,
  sessionSlotAttendance,
  sessionSlots,
  type AttendanceStatus,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { schedulePushNotification } from "@/lib/push";

const createSessionSchema = z.object({
  classId: z.string().min(1),
  title: z.string().trim().min(3, "Judul sesi minimal 3 karakter"),
  firstSlotStartUtcIso: z.string().datetime(),
  meetLinks: z
    .array(z.string().trim())
    .min(1, "Minimal 1 blok jam")
    .max(6, "Maksimal 6 blok jam"),
});

export async function createSessionAction(input: {
  classId: string;
  title: string;
  firstSlotStartUtcIso: string;
  meetLinks: string[];
}) {
  const user = await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const parsed = createSessionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Periksa kembali input sesi.",
    };
  }

  const db = await getDb();
  const { classId, title, firstSlotStartUtcIso, meetLinks } = parsed.data;
  const sessionId = `ses-${crypto.randomUUID().slice(0, 8)}`;
  const startBase = new Date(firstSlotStartUtcIso);

  await db.insert(classSessions).values({
    id: sessionId,
    classId,
    mentorId: user.id,
    title,
    totalHours: meetLinks.length,
    status: "UPCOMING",
  });

  // 1 blok jam = 45 menit aktif + 15 menit istirahat (60 menit total)
  const slotRows = meetLinks.map((meetLink, i) => {
    const slotStart = new Date(startBase.getTime() + i * 60 * 60 * 1000);
    const slotEnd = new Date(slotStart.getTime() + 45 * 60 * 1000);
    const breakEnd = new Date(slotStart.getTime() + 60 * 60 * 1000);
    return {
      id: `slot-${sessionId}-${i + 1}`,
      sessionId,
      hourIndex: i + 1,
      startTimeUtc: slotStart,
      endTimeUtc: slotEnd,
      breakEndUtc: breakEnd,
      meetLink: meetLink || "",
    };
  });
  await db.insert(sessionSlots).values(slotRows);

  // Notify mentees in class
  const members = await db
    .select({ userId: classMembers.userId })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, classId),
        eq(classMembers.roleInClass, "MENTEE")
      )
    );

  if (members.length > 0) {
    await db.insert(notifications).values(
      members.map((m) => ({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: m.userId,
        title: "Jadwal Sesi Baru",
        message: `${user.name} menjadwalkan "${title}" (${meetLinks.length} jam).`,
        targetUrl: `/classes/${classId}`,
      }))
    );
  }

  schedulePushNotification({
    userIds: members.map((m) => m.userId),
    title: "Jadwal Sesi Baru",
    body: `${user.name} menjadwalkan "${title}" (${meetLinks.length} jam).`,
    url: `/classes/${classId}`,
  });

  revalidatePath(`/classes/${classId}`);
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
  revalidatePath("/admin/classes");
  return { ok: true as const, sessionId };
}

export async function saveBulkSlotAttendanceAction(input: {
  classId: string;
  slotId: string;
  entries: { menteeId: string; status: AttendanceStatus }[];
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  if (input.entries.length === 0) return { ok: true as const };

  const db = await getDb();
  const now = new Date();

  await db
    .insert(sessionSlotAttendance)
    .values(
      input.entries.map((entry) => ({
        slotId: input.slotId,
        menteeId: entry.menteeId,
        status: entry.status,
        updatedAt: now,
      }))
    )
    .onConflictDoUpdate({
      target: [sessionSlotAttendance.slotId, sessionSlotAttendance.menteeId],
      set: {
        status: sql`excluded.status`,
        updatedAt: now,
      },
    });

  return { ok: true as const };
}

export async function setSlotAttendanceAction(input: {
  classId: string;
  slotId: string;
  menteeId: string;
  status: AttendanceStatus;
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const db = await getDb();

  await db
    .insert(sessionSlotAttendance)
    .values({
      slotId: input.slotId,
      menteeId: input.menteeId,
      status: input.status,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [sessionSlotAttendance.slotId, sessionSlotAttendance.menteeId],
      set: {
        status: input.status,
        updatedAt: new Date(),
      },
    });

  revalidatePath(`/classes/${input.classId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function markAllPresentForSlotAction(input: {
  classId: string;
  slotId: string;
  menteeIds: string[];
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  if (input.menteeIds.length === 0) return { ok: true as const };
  const db = await getDb();
  const now = new Date();

  await db
    .insert(sessionSlotAttendance)
    .values(
      input.menteeIds.map((menteeId) => ({
        slotId: input.slotId,
        menteeId,
        status: "PRESENT" as const,
        updatedAt: now,
      }))
    )
    .onConflictDoUpdate({
      target: [sessionSlotAttendance.slotId, sessionSlotAttendance.menteeId],
      set: {
        status: "PRESENT",
        updatedAt: now,
      },
    });

  revalidatePath(`/classes/${input.classId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

/**
 * Tombol "Selesaikan Sesi": meng-override & menyelesaikan seluruh blok jam dalam sesi,
 * mengunci status COMPLETED + totalHours (hanya Admin yang bisa membuka kembali),
 * sambil tetap mengizinkan koreksi absensi per jam oleh Mentor.
 */
export async function completeSessionAction(input: {
  classId: string;
  sessionId: string;
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const db = await getDb();

  await db
    .update(classSessions)
    .set({
      status: "COMPLETED",
      completedAt: new Date(),
    })
    .where(eq(classSessions.id, input.sessionId));

  revalidatePath(`/classes/${input.classId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin/classes");
  revalidatePath("/admin/users");
  return { ok: true as const };
}

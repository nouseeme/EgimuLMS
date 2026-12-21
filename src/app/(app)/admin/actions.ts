"use server";

import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  allowedEmails,
  classes,
  classMembers,
  classSessions,
  getDb,
  users,
  type ProgramType,
  type UserRole,
} from "@/db";
import { requireUser } from "@/lib/auth";

export async function addBulkWhitelist(input: {
  rawEmails: string;
  role: UserRole;
  defaultClassIds: string[];
}) {
  const admin = await requireUser({ roles: ["ADMIN"] });

  const parsedEmails = Array.from(
    new Set(
      input.rawEmails
        .split(/[\n,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    )
  );

  if (parsedEmails.length === 0) {
    return {
      ok: false as const,
      error: "Tidak ditemukan alamat email yang valid.",
    };
  }

  const db = await getDb();
  let added = 0;

  for (const email of parsedEmails) {
    await db
      .insert(allowedEmails)
      .values({
        id: `wl-${crypto.randomUUID().slice(0, 8)}`,
        email,
        role: input.role,
        defaultClassIds: input.defaultClassIds,
        invitedBy: admin.id,
      })
      .onConflictDoUpdate({
        target: allowedEmails.email,
        set: {
          role: input.role,
          defaultClassIds: input.defaultClassIds,
        },
      });
    added++;
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/whitelist");
  return { ok: true as const, count: added };
}

export async function removeWhitelistEntry(id: string) {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();
  await db.delete(allowedEmails).where(eq(allowedEmails.id, id));
  revalidatePath("/admin/users");
  return { ok: true as const };
}

export async function updateUserRole(userId: string, role: UserRole) {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  const [target] = await db
    .select({ id: users.id, role: users.role })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!target) {
    return { ok: false as const, error: "Pengguna tidak ditemukan." };
  }

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const allAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, "ADMIN"));
    if (allAdmins.length <= 1) {
      return {
        ok: false as const,
        error: "Minimal harus ada 1 Admin aktif di sistem.",
      };
    }
  }

  await db
    .update(users)
    .set({ role, updatedAt: new Date() })
    .where(eq(users.id, userId));

  revalidatePath("/admin/users");
  revalidatePath("/dashboard");
  revalidatePath("/classes");
  return { ok: true as const };
}

export async function addAdminByEmailAction(rawEmail: string) {
  const admin = await requireUser({ roles: ["ADMIN"] });
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false as const, error: "Format alamat email tidak valid." };
  }

  const db = await getDb();

  // Ensure email is whitelisted as ADMIN
  await db
    .insert(allowedEmails)
    .values({
      id: `wl-${crypto.randomUUID().slice(0, 8)}`,
      email,
      role: "ADMIN",
      defaultClassIds: [],
      invitedBy: admin.id,
    })
    .onConflictDoUpdate({
      target: allowedEmails.email,
      set: { role: "ADMIN" },
    });

  // If user already exists, promote immediately to ADMIN
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let promotedExisting = false;
  if (existing.length > 0) {
    await db
      .update(users)
      .set({ role: "ADMIN", updatedAt: new Date() })
      .where(eq(users.id, existing[0].id));
    promotedExisting = true;
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/whitelist");
  return { ok: true as const, promotedExisting };
}

const createClassSchema = z.object({
  name: z.string().trim().min(3, "Nama kelas minimal 3 karakter"),
  program: z.enum(["YTB", "TDV", "GENERAL"]),
  description: z.string().trim().optional(),
  mentorIds: z.array(z.string()).default([]),
  menteeIds: z.array(z.string()).default([]),
});

export async function createClassAction(input: {
  name: string;
  program: ProgramType;
  description?: string;
  mentorIds: string[];
  menteeIds: string[];
}) {
  await requireUser({ roles: ["ADMIN"] });
  const parsed = createClassSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Periksa kembali data kelas.",
    };
  }

  const db = await getDb();
  const classId = `cls-${crypto.randomUUID().slice(0, 8)}`;

  await db.insert(classes).values({
    id: classId,
    name: parsed.data.name,
    program: parsed.data.program,
    description: parsed.data.description ?? "",
  });

  for (const userId of parsed.data.mentorIds) {
    await db
      .insert(classMembers)
      .values({ classId, userId, roleInClass: "MENTOR" })
      .onConflictDoNothing();
  }
  for (const userId of parsed.data.menteeIds) {
    await db
      .insert(classMembers)
      .values({ classId, userId, roleInClass: "MENTEE" })
      .onConflictDoNothing();
  }

  revalidatePath("/admin/classes");
  revalidatePath("/classes");
  revalidatePath("/dashboard");
  return { ok: true as const, classId };
}

export async function toggleClassMemberAction(input: {
  classId: string;
  userId: string;
  roleInClass: "MENTOR" | "MENTEE";
  action: "add" | "remove";
}) {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  if (input.action === "add") {
    await db
      .insert(classMembers)
      .values({
        classId: input.classId,
        userId: input.userId,
        roleInClass: input.roleInClass,
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(classMembers)
      .where(
        and(
          eq(classMembers.classId, input.classId),
          eq(classMembers.userId, input.userId)
        )
      );
  }

  revalidatePath("/admin/classes");
  revalidatePath("/admin/users");
  revalidatePath("/classes");
  return { ok: true as const };
}

export async function adminChangeSessionMentorAction(input: {
  sessionId: string;
  mentorId: string;
}) {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  await db
    .update(classSessions)
    .set({ mentorId: input.mentorId })
    .where(eq(classSessions.id, input.sessionId));

  revalidatePath("/admin/classes");
  revalidatePath("/admin/users");
  revalidatePath("/calendar");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function adminToggleSessionLockAction(input: {
  sessionId: string;
  status: "UPCOMING" | "COMPLETED";
}) {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  await db
    .update(classSessions)
    .set({
      status: input.status,
      completedAt: input.status === "COMPLETED" ? new Date() : null,
    })
    .where(eq(classSessions.id, input.sessionId));

  revalidatePath("/admin/classes");
  revalidatePath("/admin/users");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

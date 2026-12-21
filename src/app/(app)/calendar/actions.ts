"use server";

import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, personalTasks } from "@/db";
import { requireUser } from "@/lib/auth";

export async function addPersonalTaskAction(title: string) {
  const user = await requireUser();
  const clean = title.trim();
  if (!clean) return { ok: false as const };

  const db = await getDb();
  await db.insert(personalTasks).values({
    id: `pt-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    title: clean,
    isCompleted: false,
  });

  revalidatePath("/calendar");
  return { ok: true as const };
}

export async function togglePersonalTaskAction(
  id: string,
  isCompleted: boolean
) {
  const user = await requireUser();
  const db = await getDb();
  await db
    .update(personalTasks)
    .set({ isCompleted })
    .where(and(eq(personalTasks.id, id), eq(personalTasks.userId, user.id)));

  revalidatePath("/calendar");
  return { ok: true as const };
}

export async function deletePersonalTaskAction(id: string) {
  const user = await requireUser();
  const db = await getDb();
  await db
    .delete(personalTasks)
    .where(and(eq(personalTasks.id, id), eq(personalTasks.userId, user.id)));

  revalidatePath("/calendar");
  return { ok: true as const };
}

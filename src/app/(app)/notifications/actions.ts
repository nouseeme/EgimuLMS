"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, notifications, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { scheduleNotificationPrune } from "@/lib/notifications";

export async function markAllNotificationsReadAction() {
  const user = await requireUser();
  const db = await getDb();
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(eq(notifications.userId, user.id));
  scheduleNotificationPrune();
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function markNotificationReadAction(id: string) {
  const user = await requireUser();
  const db = await getDb();
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));
  scheduleNotificationPrune();
  revalidatePath("/", "layout");
  return { ok: true as const };
}

export async function completeTourAction() {
  const user = await requireUser();
  const db = await getDb();
  await db
    .update(users)
    .set({ hasCompletedTour: true, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  revalidatePath("/dashboard");
  return { ok: true as const };
}

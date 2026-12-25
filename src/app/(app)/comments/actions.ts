"use server";

import crypto from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { assignments, comments, getDb, materials, notifications } from "@/db";
import { requireUser } from "@/lib/auth";
import { scheduleNotificationPrune } from "@/lib/notifications";
import { schedulePushNotification } from "@/lib/push";

const DELETED_COMMENT_SENTINEL = "__EGIMU_DELETED_COMMENT__";

export async function postCommentAction(input: {
  materialId?: string;
  assignmentId?: string;
  parentId?: string | null;
  mentionedUserIds?: string[];
  content: string;
  revalidateTarget: string;
}) {
  const user = await requireUser();
  const clean = input.content.trim();
  if (!clean) {
    return { ok: false as const, error: "Komentar tidak boleh kosong." };
  }

  const db = await getDb();

  // Strictly enforce max 2 levels: if parentId points to a reply, snap to its root parentId
  let resolvedParentId: string | null = input.parentId ?? null;
  let parentAuthorId: string | null = null;
  if (resolvedParentId) {
    const [parentRow] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, resolvedParentId))
      .limit(1);
    if (parentRow) {
      parentAuthorId = parentRow.userId;
      if (parentRow.parentId) {
        resolvedParentId = parentRow.parentId;
      }
    }
  }

  const uniqueMentionIds = Array.from(
    new Set((input.mentionedUserIds ?? []).filter((id) => id && id !== user.id))
  );

  await db.insert(comments).values({
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    materialId: input.materialId ?? null,
    assignmentId: input.assignmentId ?? null,
    parentId: resolvedParentId,
    mentionedUserIds: uniqueMentionIds,
    content: clean,
  });

  // 1. Notify explicitly mentioned users
  for (const targetUserId of uniqueMentionIds) {
    await db.insert(notifications).values({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: targetUserId,
      title: `${user.name} menyebut kamu di diskusi`,
      message: clean.slice(0, 110),
      targetUrl: input.revalidateTarget,
    });
  }

  if (uniqueMentionIds.length > 0) {
    schedulePushNotification({
      userIds: uniqueMentionIds,
      title: `${user.name} menyebut kamu di diskusi`,
      body: clean.slice(0, 110),
      url: input.revalidateTarget,
    });
  }

  // 2. Notify content author (and parent comment author on reply), excluding self & already-mentioned
  const alreadyNotified = new Set<string>([user.id, ...uniqueMentionIds]);
  let contentAuthorId: string | null = null;
  let contentTitle = "diskusi";

  if (input.materialId) {
    const [mat] = await db
      .select({ authorId: materials.authorId, title: materials.title })
      .from(materials)
      .where(eq(materials.id, input.materialId))
      .limit(1);
    if (mat) {
      contentAuthorId = mat.authorId;
      contentTitle = mat.title;
    }
  } else if (input.assignmentId) {
    const [asg] = await db
      .select({ authorId: assignments.authorId, title: assignments.title })
      .from(assignments)
      .where(eq(assignments.id, input.assignmentId))
      .limit(1);
    if (asg) {
      contentAuthorId = asg.authorId;
      contentTitle = asg.title;
    }
  }

  const authorNotifyIds: string[] = [];
  if (parentAuthorId && !alreadyNotified.has(parentAuthorId)) {
    alreadyNotified.add(parentAuthorId);
    authorNotifyIds.push(parentAuthorId);
  }
  if (contentAuthorId && !alreadyNotified.has(contentAuthorId)) {
    alreadyNotified.add(contentAuthorId);
    authorNotifyIds.push(contentAuthorId);
  }

  if (authorNotifyIds.length > 0) {
    const title = resolvedParentId
      ? `${user.name} membalas di "${contentTitle}"`
      : `${user.name} berkomentar di "${contentTitle}"`;

    for (const targetUserId of authorNotifyIds) {
      await db.insert(notifications).values({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: targetUserId,
        title,
        message: clean.slice(0, 110),
        targetUrl: input.revalidateTarget,
      });
    }

    schedulePushNotification({
      userIds: authorNotifyIds,
      title,
      body: clean.slice(0, 110),
      url: input.revalidateTarget,
    });
  }

  scheduleNotificationPrune();
  revalidatePath(input.revalidateTarget);
  return { ok: true as const };
}

/**
 * Soft-delete komentar: mengganti isi menjadi sentinel agar thread balasan di bawahnya
 * tetap utuh dan tidak ikut terhapus. Hanya pemilik komentar atau ADMIN yang diizinkan.
 */
export async function deleteCommentAction(input: {
  commentId: string;
  revalidateTarget: string;
}) {
  const user = await requireUser();
  const db = await getDb();

  const [target] = await db
    .select()
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1);

  if (!target) {
    return { ok: false as const, error: "Komentar tidak ditemukan." };
  }

  if (target.userId !== user.id && user.role !== "ADMIN") {
    return { ok: false as const, error: "Tidak punya izin menghapus komentar ini." };
  }

  await db
    .update(comments)
    .set({ content: DELETED_COMMENT_SENTINEL, mentionedUserIds: [] })
    .where(eq(comments.id, target.id));

  scheduleNotificationPrune();
  revalidatePath(input.revalidateTarget);
  return { ok: true as const };
}

"use server";

import crypto from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { comments, getDb, notifications } from "@/db";
import { requireUser } from "@/lib/auth";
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
  if (resolvedParentId) {
    const [parentRow] = await db
      .select()
      .from(comments)
      .where(eq(comments.id, resolvedParentId))
      .limit(1);
    if (parentRow?.parentId) {
      resolvedParentId = parentRow.parentId;
    }
  }

  await db.insert(comments).values({
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    userId: user.id,
    materialId: input.materialId ?? null,
    assignmentId: input.assignmentId ?? null,
    parentId: resolvedParentId,
    mentionedUserIds: input.mentionedUserIds ?? [],
    content: clean,
  });

  const notifyTargetIds = (input.mentionedUserIds ?? []).filter(
    (id) => id !== user.id
  );
  for (const targetUserId of notifyTargetIds) {
    await db.insert(notifications).values({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: targetUserId,
      title: `${user.name} menyebut kamu di diskusi`,
      message: clean.slice(0, 110),
      targetUrl: input.revalidateTarget,
    });
  }

  if (notifyTargetIds.length > 0) {
    schedulePushNotification({
      userIds: notifyTargetIds,
      title: `${user.name} menyebut kamu di diskusi`,
      body: clean.slice(0, 110),
      url: input.revalidateTarget,
    });
  }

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

  revalidatePath(input.revalidateTarget);
  return { ok: true as const };
}

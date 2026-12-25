"use server";

import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { JSONContent } from "@tiptap/react";
import {
  classMaterials,
  classMembers,
  getDb,
  materials,
  notifications,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function createMaterialAction(input: {
  classId: string;
  type: "MATERI" | "VIDEO";
  title: string;
  contentDoc: JSONContent;
  youtubeUrl?: string;
  tags: string[];
  isShared: boolean;
}) {
  const user = await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const title = input.title.trim();
  if (title.length < 3) {
    return { ok: false as const, error: "Judul minimal 3 karakter." };
  }

  let youtubeVideoId: string | null = null;
  if (input.type === "VIDEO") {
    youtubeVideoId = extractYouTubeVideoId(input.youtubeUrl ?? "");
    if (!youtubeVideoId) {
      return { ok: false as const, error: "Link YouTube tidak valid." };
    }
  }

  const db = await getDb();
  const materialId = `mat-${crypto.randomUUID().slice(0, 8)}`;

  await db.insert(materials).values({
    id: materialId,
    authorId: user.id,
    type: input.type,
    title,
    content: [input.contentDoc],
    youtubeUrl: input.type === "VIDEO" ? input.youtubeUrl?.trim() : null,
    youtubeVideoId,
    tags: input.tags,
    isShared: input.isShared,
  });

  await db.insert(classMaterials).values({
    classId: input.classId,
    materialId,
    orderIndex: 99,
  });

  const mentees = await db
    .select({ userId: classMembers.userId })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, input.classId),
        eq(classMembers.roleInClass, "MENTEE")
      )
    );
  if (mentees.length > 0) {
    await db.insert(notifications).values(
      mentees.map((m) => ({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: m.userId,
        title: input.type === "VIDEO" ? "Video Baru" : "Materi Baru",
        message: `${user.name} membagikan "${title}".`,
        targetUrl: `/classes/${input.classId}/materials/${materialId}`,
      }))
    );
  }

  revalidatePath(`/classes/${input.classId}`);
  revalidatePath("/library");
  return { ok: true as const, materialId };
}

export async function linkSharedMaterialAction(input: {
  classId: string;
  materialId: string;
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const db = await getDb();

  await db
    .insert(classMaterials)
    .values({
      classId: input.classId,
      materialId: input.materialId,
      orderIndex: 99,
    })
    .onConflictDoNothing();

  revalidatePath(`/classes/${input.classId}`);
  return { ok: true as const };
}

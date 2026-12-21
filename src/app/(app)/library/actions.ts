"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import type { JSONContent } from "@tiptap/react";
import { getDb, materials } from "@/db";
import { requireUser } from "@/lib/auth";
import { extractYouTubeVideoId } from "@/lib/youtube";

export async function createPublicResourceAction(input: {
  type: "MATERI" | "VIDEO";
  title: string;
  contentDoc: JSONContent;
  youtubeUrl?: string;
  tags: string[];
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
    isShared: true,
  });

  revalidatePath("/library");
  return { ok: true as const, materialId };
}

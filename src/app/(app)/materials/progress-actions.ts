"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, materialProgress } from "@/db";
import { requireUser } from "@/lib/auth";

export async function toggleMaterialProgressAction(input: {
  materialId: string;
  completed: boolean;
  revalidateTargets?: string[];
}) {
  const user = await requireUser();
  const db = await getDb();

  if (input.completed) {
    await db
      .insert(materialProgress)
      .values({
        userId: user.id,
        materialId: input.materialId,
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(materialProgress)
      .where(
        and(
          eq(materialProgress.userId, user.id),
          eq(materialProgress.materialId, input.materialId)
        )
      );
  }

  for (const p of input.revalidateTargets ?? []) {
    revalidatePath(p);
  }
  revalidatePath("/library");
  return { ok: true as const };
}

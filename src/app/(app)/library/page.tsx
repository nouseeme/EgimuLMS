import { desc, eq } from "drizzle-orm";
import { getDb, materialProgress, materials, users } from "@/db";
import { requireUser } from "@/lib/auth";
import {
  ResourceLibraryClient,
  type LibraryMaterialDTO,
} from "./library-client";

export const metadata = {
  title: "Resource Library",
};

export default async function LibraryPage() {
  const user = await requireUser();
  const db = await getDb();

  const [sharedMaterials, allUsers, myProgress] = await Promise.all([
    db
      .select({
        id: materials.id,
        type: materials.type,
        title: materials.title,
        authorId: materials.authorId,
        tags: materials.tags,
        youtubeVideoId: materials.youtubeVideoId,
        createdAt: materials.createdAt,
      })
      .from(materials)
      .where(eq(materials.isShared, true))
      .orderBy(desc(materials.createdAt)),
    db.select({ id: users.id, name: users.name }).from(users),
    db
      .select({ materialId: materialProgress.materialId })
      .from(materialProgress)
      .where(eq(materialProgress.userId, user.id)),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const completedSet = new Set(myProgress.map((p) => p.materialId));

  const items: LibraryMaterialDTO[] = sharedMaterials.map((m) => ({
    id: m.id,
    type: m.type,
    title: m.title,
    authorName: userMap.get(m.authorId)?.name ?? "Mentor",
    tags: m.tags,
    youtubeVideoId: m.youtubeVideoId,
    createdAtIso: m.createdAt.toISOString(),
    href: `/library/${m.id}`,
    isCompleted: completedSet.has(m.id),
  }));

  return (
    <div className="max-w-[960px] mx-auto px-6 py-8">
      <ResourceLibraryClient
        items={items}
        canCreate={user.role === "MENTOR" || user.role === "ADMIN"}
      />
    </div>
  );
}

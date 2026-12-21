import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { classes, getDb, materials } from "@/db";
import { requireUser } from "@/lib/auth";
import { NewMaterialClient } from "./new-material-client";

export const metadata = {
  title: "Tambah Materi / Video",
};

export default async function NewMaterialPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const { classId } = await params;
  const db = await getDb();

  const [cls] = await db
    .select()
    .from(classes)
    .where(eq(classes.id, classId))
    .limit(1);

  if (!cls) notFound();

  const shared = await db
    .select()
    .from(materials)
    .where(eq(materials.isShared, true));

  return (
    <NewMaterialClient
      classId={cls.id}
      className={cls.name}
      sharedMaterials={shared.map((m) => ({
        id: m.id,
        title: m.title,
        type: m.type,
        tags: m.tags,
      }))}
    />
  );
}

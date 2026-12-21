import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { classes, getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { NewSessionClient } from "./new-session-client";

export const metadata = {
  title: "Buat Sesi Baru",
};

export default async function NewSessionPage({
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

  return <NewSessionClient classId={cls.id} className={cls.name} />;
}

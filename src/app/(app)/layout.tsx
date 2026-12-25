import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { classes, classMembers, getDb, notifications } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { isLocalDevAuthBypass, isPreviewMode } from "@/lib/env";
import { AppShell } from "@/components/layout/app-shell";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const db = await getDb();
  const [userNotifs, allClasses, myMemberships] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(12),
    db
      .select({
        id: classes.id,
        name: classes.name,
        program: classes.program,
      })
      .from(classes)
      .orderBy(desc(classes.createdAt)),
    user.role === "ADMIN"
      ? Promise.resolve([])
      : db
          .select({ classId: classMembers.classId })
          .from(classMembers)
          .where(eq(classMembers.userId, user.id)),
  ]);

  const myClassIds = new Set(myMemberships.map((m) => m.classId));
  const sidebarClasses =
    user.role === "ADMIN"
      ? allClasses
      : allClasses.filter((c) => myClassIds.has(c.id));

  return (
    <AppShell
      user={user}
      previewMode={isPreviewMode()}
      localDevBypass={isLocalDevAuthBypass()}
      sidebarClasses={sidebarClasses}
      notifications={userNotifs.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        targetUrl: n.targetUrl,
        isRead: n.isRead,
        createdAtIso: n.createdAt.toISOString(),
      }))}
    >
      {children}
    </AppShell>
  );
}

import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, notifications } from "@/db";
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
  const userNotifs = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(12);

  return (
    <AppShell
      user={user}
      previewMode={isPreviewMode()}
      localDevBypass={isLocalDevAuthBypass()}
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

import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { getDb, users } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { isLocalDevAuthBypass, isPreviewMode } from "@/lib/env";
import { DEMO_USERS } from "@/db/seed";
import { LoginClient } from "./login-client";

export const metadata = {
  title: "Masuk",
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role !== "ADMIN" && !user.hasCompletedOnboarding) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }

  const preview = isPreviewMode();
  const localDevBypass = isLocalDevAuthBypass();

  let needsFirstAdminSetup = false;
  let localDevUsers: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "MENTOR" | "MENTEE";
    hasCompletedOnboarding: boolean;
  }[] = [];

  if (!preview) {
    try {
      const db = await getDb();
      const existingAdmins = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "ADMIN"))
        .limit(1);
      needsFirstAdminSetup = existingAdmins.length === 0;

      if (localDevBypass) {
        const dbUsers = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            role: users.role,
            hasCompletedOnboarding: users.hasCompletedOnboarding,
          })
          .from(users)
          .orderBy(desc(users.createdAt))
          .limit(20);
        localDevUsers = dbUsers;
      }
    } catch {
      needsFirstAdminSetup = false;
    }
  }

  const previewAccounts = preview
    ? [
        {
          id: DEMO_USERS.MENTEE,
          name: "Aulia Rahma",
          email: "aulia.mentee@egimu.com",
          role: "MENTEE" as const,
          subtitle: "YTB S2 · ITB Teknik Informatika",
          onboardingDone: true,
        },
        {
          id: DEMO_USERS.MENTOR,
          name: "Kak Farhan Pratama",
          email: "farhan.mentor@egimu.com",
          role: "MENTOR" as const,
          subtitle: "METU Ankara · Awardee YTB",
          onboardingDone: true,
        },
        {
          id: DEMO_USERS.ADMIN,
          name: "Noufal Rizka",
          email: "admin@egimu.com",
          role: "ADMIN" as const,
          subtitle: "Admin Utama · Kelola Kelas & Daftar Akses",
          onboardingDone: true,
        },
        {
          id: DEMO_USERS.MENTEE_NEW,
          name: "Rafi Ramadhan",
          email: "rafi.mentee@egimu.com",
          role: "MENTEE" as const,
          subtitle: "Coba formulir profil awal Mentee baru",
          onboardingDone: false,
        },
        {
          id: DEMO_USERS.MENTOR_NEW,
          name: "Kak Reza Mahendra",
          email: "reza.mentor@egimu.com",
          role: "MENTOR" as const,
          subtitle: "Coba formulir profil awal Mentor baru",
          onboardingDone: false,
        },
      ]
    : [];

  return (
    <LoginClient
      previewMode={preview}
      localDevBypass={localDevBypass}
      localDevUsers={localDevUsers}
      needsFirstAdminSetup={needsFirstAdminSetup}
      previewAccounts={previewAccounts}
    />
  );
}

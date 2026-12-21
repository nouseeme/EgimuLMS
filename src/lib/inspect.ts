import { eq } from "drizzle-orm";
import { getDb, users } from "@/db";
import type { AppSessionUser } from "@/lib/auth";

/**
 * Server-side verified Admin Inspect Mode:
 * Hanya caller ber-role ADMIN yang bisa mengaktifkan ?inspectUserId=...
 * Mengembalikan effectiveUser untuk data fetching tanpa mengubah sesi login Admin.
 */
export async function resolveEffectiveUser(
  currentUser: AppSessionUser,
  inspectUserId?: string
): Promise<{
  effectiveUser: AppSessionUser;
  isInspecting: boolean;
}> {
  if (
    currentUser.role !== "ADMIN" ||
    !inspectUserId ||
    inspectUserId === currentUser.id
  ) {
    return { effectiveUser: currentUser, isInspecting: false };
  }

  const db = await getDb();
  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, inspectUserId))
    .limit(1);

  if (!target) {
    return { effectiveUser: currentUser, isInspecting: false };
  }

  return {
    isInspecting: true,
    effectiveUser: {
      id: target.id,
      name: target.name,
      email: target.email,
      image: target.image,
      role: target.role,
      calendarToken: target.calendarToken,
      hasCompletedTour: target.hasCompletedTour,
      hasCompletedOnboarding: target.hasCompletedOnboarding,
    },
  };
}

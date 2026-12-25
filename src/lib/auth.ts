import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { getDb, schema } from "@/db/accessor";
import { getAdminEmails, getAppUrl, isLocalDevAuthBypass, isPreviewMode } from "@/lib/env";
import type { UserRole } from "@/db/schema";

export const PREVIEW_COOKIE_NAME = "egimu_preview_user_id";
export const LOCAL_DEV_COOKIE_NAME = "egimu_local_dev_user_id";

export interface AppSessionUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  calendarToken: string;
  hasCompletedTour: boolean;
  hasCompletedOnboarding: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedAuth: ReturnType<typeof createBetterAuth> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function createBetterAuth(db: any) {
  const preview = isPreviewMode();
  const devBypass = isLocalDevAuthBypass();
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!preview && !devBypass) {
    if (!secret) {
      throw new Error(
        "BETTER_AUTH_SECRET is required when PREVIEW_MODE is disabled."
      );
    }
    if (!googleClientId || !googleClientSecret) {
      throw new Error(
        "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required when PREVIEW_MODE is disabled."
      );
    }
  }

  const baseURL = process.env.BETTER_AUTH_URL || getAppUrl();
  const trustedOrigins = Array.from(
    new Set([
      baseURL,
      getAppUrl(),
      "https://lms.egimu.com",
      "http://localhost:3000",
    ])
  );

  return betterAuth({
    baseURL,
    trustedOrigins,
    secret: secret || crypto.randomBytes(32).toString("base64"),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    socialProviders: {
      google: {
        clientId: googleClientId || "",
        clientSecret: googleClientSecret || "",
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "MENTEE",
        },
        calendarToken: {
          type: "string",
          required: false,
        },
        hasCompletedTour: {
          type: "boolean",
          required: false,
          defaultValue: false,
        },
        hasCompletedOnboarding: {
          type: "boolean",
          required: false,
          defaultValue: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const email = user.email.trim().toLowerCase();
            const adminEmails = getAdminEmails();
            const isBootstrapAdmin = adminEmails.includes(email);

            // First-Admin Bootstrap: if no ADMIN exists yet in the database,
            // allow the very first person who signs in to become the first ADMIN,
            // then immediately close open sign-up to whitelist-only.
            const existingAdmins = await db
              .select({ id: schema.users.id })
              .from(schema.users)
              .where(eq(schema.users.role, "ADMIN"))
              .limit(1);
            const isFirstAdmin = existingAdmins.length === 0;

            const [whitelisted] = await db
              .select()
              .from(schema.allowedEmails)
              .where(eq(schema.allowedEmails.email, email))
              .limit(1);

            if (!isFirstAdmin && !isBootstrapAdmin && !whitelisted) {
              throw new APIError("FORBIDDEN", {
                message:
                  "UNAUTHORIZED_WHITELIST: Akun Google kamu belum terdaftar di cohort ini.",
              });
            }

            const assignedRole: UserRole =
              isFirstAdmin || isBootstrapAdmin ? "ADMIN" : whitelisted.role;

            return {
              data: {
                ...user,
                email,
                googleImage: user.image ?? null,
                role: assignedRole,
                calendarToken: crypto.randomUUID(),
                hasCompletedTour: false,
                hasCompletedOnboarding: assignedRole === "ADMIN",
              },
            };
          },
          after: async (user) => {
            const email = user.email.trim().toLowerCase();
            const [whitelisted] = await db
              .select()
              .from(schema.allowedEmails)
              .where(eq(schema.allowedEmails.email, email))
              .limit(1);

            if (!whitelisted && user.role === "ADMIN") {
              await db
                .insert(schema.allowedEmails)
                .values({
                  id: `wl-${crypto.randomUUID().slice(0, 8)}`,
                  email,
                  role: "ADMIN",
                  defaultClassIds: [],
                  invitedBy: user.id,
                })
                .onConflictDoNothing();
            }

            if (whitelisted && whitelisted.defaultClassIds.length > 0) {
              const roleInClass =
                whitelisted.role === "MENTOR" ? "MENTOR" : "MENTEE";
              for (const classId of whitelisted.defaultClassIds) {
                await db
                  .insert(schema.classMembers)
                  .values({
                    classId,
                    userId: user.id,
                    roleInClass,
                  })
                  .onConflictDoNothing();
              }
            }
          },
        },
      },
    },
  });
}

export async function getAuth() {
  if (!cachedAuth) {
    const db = await getDb();
    cachedAuth = createBetterAuth(db);
  }
  return cachedAuth;
}

export async function getCurrentUser(): Promise<AppSessionUser | null> {
  const db = await getDb();

  if (isPreviewMode()) {
    const cookieStore = await cookies();
    const previewUserId = cookieStore.get(PREVIEW_COOKIE_NAME)?.value;
    if (!previewUserId) return null;

    const [found] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, previewUserId))
      .limit(1);

    if (!found) return null;

    return {
      id: found.id,
      name: found.name,
      email: found.email,
      image: found.image,
      role: found.role,
      calendarToken: found.calendarToken,
      hasCompletedTour: found.hasCompletedTour,
      hasCompletedOnboarding: found.hasCompletedOnboarding,
    };
  }

  if (isLocalDevAuthBypass()) {
    const cookieStore = await cookies();
    const localUserId = cookieStore.get(LOCAL_DEV_COOKIE_NAME)?.value;
    if (localUserId) {
      const [found] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, localUserId))
        .limit(1);

      if (found) {
        return {
          id: found.id,
          name: found.name,
          email: found.email,
          image: found.image,
          role: found.role,
          calendarToken: found.calendarToken,
          hasCompletedTour: found.hasCompletedTour,
          hasCompletedOnboarding: found.hasCompletedOnboarding,
        };
      }
    }
  }

  const auth = await getAuth();
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const su = session.user as typeof session.user & {
    role?: UserRole;
    calendarToken?: string;
    hasCompletedTour?: boolean;
    hasCompletedOnboarding?: boolean;
  };

  if (su.role && su.calendarToken) {
    return {
      id: su.id,
      name: su.name,
      email: su.email,
      image: su.image ?? null,
      role: su.role,
      calendarToken: su.calendarToken,
      hasCompletedTour: Boolean(su.hasCompletedTour),
      hasCompletedOnboarding: Boolean(su.hasCompletedOnboarding),
    };
  }

  const [found] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, session.user.id))
    .limit(1);

  if (!found) return null;

  return {
    id: found.id,
    name: found.name,
    email: found.email,
    image: found.image,
    role: found.role,
    calendarToken: found.calendarToken,
    hasCompletedTour: found.hasCompletedTour,
    hasCompletedOnboarding: found.hasCompletedOnboarding,
  };
}

export async function requireUser(options?: {
  allowIncompleteOnboarding?: boolean;
  roles?: UserRole[];
}): Promise<AppSessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (
    !options?.allowIncompleteOnboarding &&
    user.role !== "ADMIN" &&
    !user.hasCompletedOnboarding
  ) {
    redirect("/onboarding");
  }

  if (options?.roles && !options.roles.includes(user.role)) {
    redirect("/dashboard");
  }

  return user;
}

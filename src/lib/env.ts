export function isPreviewMode(): boolean {
  const raw = process.env.PREVIEW_MODE?.trim().toLowerCase();
  return raw === "true" || raw === "1";
}

/**
 * Strictly local-only auth bypass for testing against a real PostgreSQL DB
 * (`PREVIEW_MODE=false` + `DATABASE_URL`) without Google OAuth.
 * Hard-locked to NODE_ENV === "development" and non-Vercel environments.
 */
export function isLocalDevAuthBypass(): boolean {
  if (process.env.NODE_ENV !== "development") return false;
  if (process.env.VERCEL) return false;
  if (isPreviewMode()) return false;
  const raw = process.env.LOCAL_DEV_AUTH_BYPASS?.trim().toLowerCase();
  return raw === "true" || raw === "1";
}

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
}

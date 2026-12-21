export function isPreviewMode(): boolean {
  const raw = process.env.PREVIEW_MODE?.trim().toLowerCase();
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

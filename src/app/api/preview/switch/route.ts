import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, resetPreviewDb, users } from "@/db";
import { isPreviewMode } from "@/lib/env";
import { PREVIEW_COOKIE_NAME } from "@/lib/auth";

export async function POST(request: Request) {
  if (!isPreviewMode()) {
    return NextResponse.json(
      { error: "Preview Mode tidak aktif." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "switch" | "logout" | "reset";
    userId?: string;
  };

  const cookieStore = await cookies();

  if (body.action === "logout") {
    cookieStore.delete(PREVIEW_COOKIE_NAME);
    return NextResponse.json({ ok: true, redirectTo: "/login" });
  }

  if (body.action === "reset") {
    await resetPreviewDb();
    return NextResponse.json({ ok: true });
  }

  if (!body.userId) {
    return NextResponse.json(
      { error: "userId wajib diisi." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [target] = await db
    .select()
    .from(users)
    .where(eq(users.id, body.userId))
    .limit(1);

  if (!target) {
    return NextResponse.json(
      { error: "Akun preview tidak ditemukan." },
      { status: 404 }
    );
  }

  cookieStore.set(PREVIEW_COOKIE_NAME, target.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  const redirectTo =
    target.role !== "ADMIN" && !target.hasCompletedOnboarding
      ? "/onboarding"
      : "/dashboard";

  return NextResponse.json({ ok: true, redirectTo, user: target });
}

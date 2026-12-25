import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq, inArray, like } from "drizzle-orm";
import {
  assignments,
  classSessions,
  getDb,
  materials,
  users,
  type UserRole,
} from "@/db";
import { isLocalDevAuthBypass } from "@/lib/env";
import { LOCAL_DEV_COOKIE_NAME } from "@/lib/auth";

function isLocalhostRequest(request: Request): boolean {
  const host = (request.headers.get("host") || "").toLowerCase();
  return (
    host.startsWith("localhost:") ||
    host === "localhost" ||
    host.startsWith("127.0.0.1:") ||
    host === "127.0.0.1" ||
    host.startsWith("[::1]:")
  );
}

export async function POST(request: Request) {
  if (!isLocalDevAuthBypass()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!isLocalhostRequest(request)) {
    return NextResponse.json(
      { error: "Local Dev Auth Bypass hanya diizinkan dari localhost." },
      { status: 403 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    action?: "switch" | "quick" | "logout" | "cleanup";
    userId?: string;
    email?: string;
    name?: string;
    role?: UserRole;
  };

  const cookieStore = await cookies();

  if (body.action === "logout") {
    cookieStore.delete(LOCAL_DEV_COOKIE_NAME);
    return NextResponse.json({ ok: true, redirectTo: "/login" });
  }

  const db = await getDb();

  if (body.action === "cleanup") {
    const devUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(like(users.id, "dev-%"));

    const devIds = devUsers.map((u) => u.id);
    if (devIds.length === 0) {
      return NextResponse.json({ ok: true, deletedCount: 0 });
    }

    // Delete RESTRICT-referenced content authored by dev-% users first
    await db
      .delete(assignments)
      .where(inArray(assignments.authorId, devIds));
    await db.delete(materials).where(inArray(materials.authorId, devIds));
    await db
      .delete(classSessions)
      .where(inArray(classSessions.mentorId, devIds));

    // Delete dev-% users (cascades profiles, memberships, submissions, comments, notifications, etc.)
    await db.delete(users).where(inArray(users.id, devIds));

    const currentCookie = cookieStore.get(LOCAL_DEV_COOKIE_NAME)?.value;
    if (currentCookie && devIds.includes(currentCookie)) {
      cookieStore.delete(LOCAL_DEV_COOKIE_NAME);
    }

    return NextResponse.json({ ok: true, deletedCount: devIds.length });
  }

  if (body.action === "switch") {
    if (!body.userId) {
      return NextResponse.json(
        { error: "userId wajib diisi." },
        { status: 400 }
      );
    }

    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, body.userId))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "User tidak ditemukan di database." },
        { status: 404 }
      );
    }

    cookieStore.set(LOCAL_DEV_COOKIE_NAME, target.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    const redirectTo =
      target.role !== "ADMIN" && !target.hasCompletedOnboarding
        ? "/onboarding"
        : "/dashboard";

    return NextResponse.json({ ok: true, redirectTo });
  }

  if (body.action === "quick") {
    const email = (body.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Masukkan alamat email yang valid." },
        { status: 400 }
      );
    }

    const role: UserRole =
      body.role === "ADMIN" || body.role === "MENTOR" || body.role === "MENTEE"
        ? body.role
        : "ADMIN";

    let [target] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!target) {
      const id = `dev-${crypto.randomUUID().slice(0, 8)}`;
      const fallbackName =
        (body.name || "").trim() ||
        email
          .split("@")[0]
          .replace(/[._-]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

      await db.insert(users).values({
        id,
        name: fallbackName,
        email,
        emailVerified: true,
        role,
        calendarToken: crypto.randomUUID(),
        hasCompletedTour: false,
        hasCompletedOnboarding: role === "ADMIN",
      });

      const [created] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      target = created;
    }

    if (!target) {
      return NextResponse.json(
        { error: "Gagal membuat user lokal." },
        { status: 500 }
      );
    }

    cookieStore.set(LOCAL_DEV_COOKIE_NAME, target.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    const redirectTo =
      target.role !== "ADMIN" && !target.hasCompletedOnboarding
        ? "/onboarding"
        : "/dashboard";

    return NextResponse.json({ ok: true, redirectTo });
  }

  return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
}

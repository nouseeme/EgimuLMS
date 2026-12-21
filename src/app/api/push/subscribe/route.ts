import crypto from "crypto";
import { NextResponse } from "next/server";
import { getDb, pushSubscriptions } from "@/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  } | null;

  if (!body?.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return NextResponse.json(
      { error: "Subscription tidak valid." },
      { status: 400 }
    );
  }

  const db = await getDb();
  await db
    .insert(pushSubscriptions)
    .values({
      id: `ps-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        userId: user.id,
        p256dh: body.keys.p256dh,
        auth: body.keys.auth,
      },
    });

  return NextResponse.json({ ok: true });
}

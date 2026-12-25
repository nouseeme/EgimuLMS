import * as webpush from "web-push";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, pushSubscriptions } from "@/db";
import { getCurrentUser } from "@/lib/auth";

let vapidConfigured = false;

function ensureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:lms-support@egimu.com";
  if (!pub || !priv) return false;

  if (!vapidConfigured) {
    webpush.setVapidDetails(subject, pub, priv);
    vapidConfigured = true;
  }
  return true;
}

function buildPersonalizedGreeting(name: string, role: string) {
  const parts = name.trim().split(/\s+/);
  const firstName =
    /^(kak|mas|mba|pak|bu)$/i.test(parts[0] ?? "") && parts[1]
      ? `${parts[0]} ${parts[1]}`
      : parts[0] || "Kamu";

  if (role === "MENTOR") {
    return {
      title: `Halo ${firstName}, notifikasi aktif!`,
      body: "Terima kasih sudah mendampingi para mentee. Semangat berbagi ilmu — jadwal sesi dan diskusi terbaru akan hadir tepat waktu.",
      url: "/dashboard",
    };
  }
  if (role === "ADMIN") {
    return {
      title: `Halo ${firstName}, notifikasi aktif!`,
      body: "Semua pembaruan kelas, sesi mentor, dan diskusi cohort siap dipantau langsung dari perangkatmu. Semangat terus!",
      url: "/dashboard",
    };
  }
  return {
    title: `Halo ${firstName}, notifikasi aktif!`,
    body: "Semangat menyiapkan langkah beasiswa Turkimu! Pengingat sesi, review mentor, dan diskusi penting akan masuk langsung ke sini.",
    url: "/dashboard",
  };
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const greeting = buildPersonalizedGreeting(user.name, user.role);

  if (!ensureVapid()) {
    return NextResponse.json({ ok: true, sentViaPush: false, greeting });
  }

  const db = await getDb();
  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.userId, user.id));

  if (subs.length === 0) {
    return NextResponse.json({ ok: true, sentViaPush: false, greeting });
  }

  const payload = JSON.stringify(greeting);
  let delivered = false;

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        delivered = true;
      } catch (err: unknown) {
        const status = (err as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) {
          await db
            .delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, sub.id));
        }
      }
    })
  );

  return NextResponse.json({ ok: true, sentViaPush: delivered, greeting });
}

import * as webpush from "web-push";
import { after } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { getDb, pushSubscriptions } from "@/db";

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

/**
 * Mengirim PWA Web Push secara non-blocking menggunakan Next.js `after()`.
 * Aman dipanggil meski VAPID belum diatur (otomatis no-op).
 */
export function schedulePushNotification(input: {
  userIds: string[];
  title: string;
  body: string;
  url: string;
}) {
  if (input.userIds.length === 0) return;

  after(async () => {
    if (!ensureVapid()) return;

    try {
      const db = await getDb();
      const subs = await db
        .select()
        .from(pushSubscriptions)
        .where(inArray(pushSubscriptions.userId, input.userIds));

      const payload = JSON.stringify({
        title: input.title,
        body: input.body,
        url: input.url,
      });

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
    } catch {
      // Non-blocking push errors never crash the request
    }
  });
}

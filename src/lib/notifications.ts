import { after } from "next/server";
import { lt } from "drizzle-orm";
import { getDb, notifications } from "@/db";

const NOTIFICATION_RETENTION_DAYS = 10;

/**
 * Menghapus notifikasi yang umurnya lebih dari 10 hari secara non-blocking
 * menggunakan Next.js `after()` agar tabel `notifications` tetap ramping.
 */
export function scheduleNotificationPrune() {
  after(async () => {
    try {
      const db = await getDb();
      const cutoff = new Date(
        Date.now() - NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000
      );
      await db
        .delete(notifications)
        .where(lt(notifications.createdAt, cutoff));
    } catch {
      // Non-blocking cleanup never crashes the request
    }
  });
}

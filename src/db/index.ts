import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import * as schema from "./schema";
import {
  PREVIEW_DDL,
  resetPgliteDatabase,
  seedPreviewDatabase,
} from "./seed";
import { isPreviewMode } from "@/lib/env";

type AppDb = ReturnType<typeof drizzleNeon<typeof schema>>;

declare global {
  var __egimuPgliteClient: PGlite | undefined;
  var __egimuPgliteDb: AppDb | undefined;
  var __egimuPgliteReady: Promise<void> | undefined;
  var __egimuNeonDb: AppDb | undefined;
}

function getNeonDb(): AppDb {
  if (!globalThis.__egimuNeonDb) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error(
        "DATABASE_URL belum diatur. Aktifkan PREVIEW_MODE=true untuk demo tanpa DB, atau isi DATABASE_URL Neon di .env.local (lihat docs/SETUP_INFRA.md)."
      );
    }
    const sql = neon(url);
    globalThis.__egimuNeonDb = drizzleNeon(sql, { schema });
  }
  return globalThis.__egimuNeonDb;
}

async function getPgliteDb(): Promise<AppDb> {
  if (!globalThis.__egimuPgliteClient) {
    globalThis.__egimuPgliteClient = new PGlite();
  }
  if (!globalThis.__egimuPgliteDb) {
    globalThis.__egimuPgliteDb = drizzlePglite(
      globalThis.__egimuPgliteClient,
      { schema }
    ) as unknown as AppDb;
  }
  if (!globalThis.__egimuPgliteReady) {
    const client = globalThis.__egimuPgliteClient;
    const db = globalThis.__egimuPgliteDb;
    globalThis.__egimuPgliteReady = (async () => {
      await client.exec(PREVIEW_DDL);
      await seedPreviewDatabase(db);
    })();
  }
  await globalThis.__egimuPgliteReady;
  return globalThis.__egimuPgliteDb;
}

/**
 * Mengembalikan instance Drizzle DB:
 * - Jika PREVIEW_MODE="true" -> PGlite PostgreSQL in-process yang otomatis ter-seed.
 * - Jika PREVIEW_MODE="false" atau kosong -> Neon PostgreSQL asli via DATABASE_URL.
 */
export async function getDb(): Promise<AppDb> {
  if (isPreviewMode()) {
    return getPgliteDb();
  }
  return getNeonDb();
}

export async function resetPreviewDb(): Promise<void> {
  if (!isPreviewMode()) {
    throw new Error("Reset demo data hanya tersedia saat PREVIEW_MODE aktif.");
  }
  const db = await getPgliteDb();
  if (!globalThis.__egimuPgliteClient) return;
  await resetPgliteDatabase(globalThis.__egimuPgliteClient, db);
}

export * from "./schema";

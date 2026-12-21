import { classes, getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { BulkWhitelistClient } from "./whitelist-client";

export const metadata = {
  title: "Bulk Whitelist Email",
};

export default async function AdminWhitelistPage() {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();
  const allClasses = await db.select().from(classes);

  return (
    <BulkWhitelistClient
      classes={allClasses.map((c) => ({
        id: c.id,
        name: c.name,
        program: c.program,
      }))}
    />
  );
}

import { getDb, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { NewClassClient } from "./new-class-client";

export const metadata = {
  title: "Buat Kelas Baru",
};

export default async function AdminNewClassPage() {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();
  const allUsers = await db.select().from(users);

  return (
    <NewClassClient
      mentors={allUsers
        .filter((u) => u.role === "MENTOR")
        .map((u) => ({ id: u.id, name: u.name, email: u.email }))}
      mentees={allUsers
        .filter((u) => u.role === "MENTEE")
        .map((u) => ({ id: u.id, name: u.name, email: u.email }))}
    />
  );
}

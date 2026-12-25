import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus, Users } from "lucide-react";
import { classes, classMembers, classSessions, getDb, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { MasterSessionsClient } from "./master-sessions-client";

export const metadata = {
  title: "Kelola Kelas & Semua Sesi",
};

export default async function AdminClassesPage() {
  await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  const [allClasses, allMembers, allSessions, allUsers] = await Promise.all([
    db.select().from(classes).orderBy(desc(classes.createdAt)),
    db.select().from(classMembers),
    db.select().from(classSessions).orderBy(desc(classSessions.createdAt)),
    db.select().from(users),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const mentors = allUsers
    .filter((u) => u.role === "MENTOR" || u.role === "ADMIN")
    .map((u) => ({ id: u.id, name: u.name }));

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Kelola Kelas & Semua Sesi
        </h1>

        <Link
          href="/admin/classes/new"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
          Buat Kelas Baru
        </Link>
      </div>

      {/* Daftar Kelas */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          Daftar Ruang Kelas ({allClasses.length})
        </h2>

        {/* Mobile stacked cards */}
        <div className="md:hidden space-y-2.5">
          {allClasses.map((cls) => {
            const classMentors = allMembers
              .filter(
                (m) => m.classId === cls.id && m.roleInClass === "MENTOR"
              )
              .map((m) => userMap.get(m.userId)?.name)
              .filter(Boolean);
            const menteeCount = allMembers.filter(
              (m) => m.classId === cls.id && m.roleInClass === "MENTEE"
            ).length;

            return (
              <div
                key={cls.id}
                className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-foreground leading-snug">
                      {cls.name}
                    </p>
                    {cls.description && (
                      <p className="text-[12px] text-muted-foreground line-clamp-2 mt-0.5">
                        {cls.description}
                      </p>
                    )}
                  </div>
                  <Badge
                    tone={
                      cls.program === "YTB"
                        ? "blue"
                        : cls.program === "TDV"
                          ? "green"
                          : "gray"
                    }
                    className="shrink-0"
                  >
                    {cls.program}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-[12px] text-muted-foreground">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="truncate">
                      {classMentors.length > 0 ? classMentors.join(", ") : "—"}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      <Users className="h-3.5 w-3.5" strokeWidth={1.6} />
                      {menteeCount}
                    </span>
                  </div>
                  <Link
                    href={`/classes/${cls.id}`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Buka Kelas
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto border-y border-border">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
                <th className="py-2 pr-4 font-medium">Nama Kelas</th>
                <th className="py-2 px-3 font-medium">Program</th>
                <th className="py-2 px-3 font-medium">Mentor Utama</th>
                <th className="py-2 px-3 font-medium">Mentee</th>
                <th className="py-2 pl-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {allClasses.map((cls) => {
                const classMentors = allMembers
                  .filter(
                    (m) => m.classId === cls.id && m.roleInClass === "MENTOR"
                  )
                  .map((m) => userMap.get(m.userId)?.name)
                  .filter(Boolean);
                const menteeCount = allMembers.filter(
                  (m) => m.classId === cls.id && m.roleInClass === "MENTEE"
                ).length;

                return (
                  <tr
                    key={cls.id}
                    className="hover:bg-secondary/40 transition-colors"
                  >
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground">{cls.name}</p>
                      {cls.description && (
                        <p className="text-[12px] text-muted-foreground line-clamp-1 mt-0.5">
                          {cls.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        tone={
                          cls.program === "YTB"
                            ? "blue"
                            : cls.program === "TDV"
                              ? "green"
                              : "gray"
                        }
                      >
                        {cls.program}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-muted-foreground">
                      {classMentors.length > 0 ? classMentors.join(", ") : "—"}
                    </td>
                    <td className="py-3 px-3 text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" strokeWidth={1.6} />
                        {menteeCount}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <Link
                        href={`/classes/${cls.id}`}
                        className="text-[12.5px] font-medium text-primary hover:underline whitespace-nowrap"
                      >
                        Buka Kelas
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Master Sesi Lintas Kelas */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          Semua Sesi ({allSessions.length})
        </h2>

        <MasterSessionsClient
          mentors={mentors}
          sessions={allSessions.map((ses) => ({
            id: ses.id,
            classId: ses.classId,
            className: classMap.get(ses.classId)?.name ?? "—",
            title: ses.title,
            mentorId: ses.mentorId,
            totalHours: ses.totalHours,
            status: ses.status,
          }))}
        />
      </section>
    </div>
  );
}

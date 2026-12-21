import Link from "next/link";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { ArrowRight, Users } from "lucide-react";
import { classes, classMembers, getDb, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Ruang Kelas",
};

export default async function ClassesHomePage() {
  const user = await requireUser();
  const db = await getDb();

  const [allClasses, allMembers, allUsers] = await Promise.all([
    db.select().from(classes).orderBy(desc(classes.createdAt)),
    db.select().from(classMembers),
    db.select().from(users),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const myClassIds = new Set(
    allMembers.filter((m) => m.userId === user.id).map((m) => m.classId)
  );
  const visibleClasses =
    user.role === "ADMIN"
      ? allClasses
      : allClasses.filter((c) => myClassIds.has(c.id));

  if (visibleClasses.length === 1) {
    redirect(`/classes/${visibleClasses[0].id}`);
  }

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
        Ruang Kelas
      </h1>

      {visibleClasses.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
          Kamu belum tergabung di ruang kelas mana pun.
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {visibleClasses.map((cls) => {
            const mentors = allMembers
              .filter(
                (m) => m.classId === cls.id && m.roleInClass === "MENTOR"
              )
              .map((m) => userMap.get(m.userId)?.name)
              .filter(Boolean);
            const menteeCount = allMembers.filter(
              (m) => m.classId === cls.id && m.roleInClass === "MENTEE"
            ).length;

            return (
              <Link
                key={cls.id}
                href={`/classes/${cls.id}`}
                className="flex items-center justify-between gap-4 py-4 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold text-foreground truncate">
                      {cls.name}
                    </span>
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
                  </div>
                  {cls.description && (
                    <p className="text-[13px] text-muted-foreground line-clamp-1">
                      {cls.description}
                    </p>
                  )}
                  <p className="text-[12px] text-subtle-foreground flex items-center gap-3">
                    <span>Mentor: {mentors.join(", ") || "—"}</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" strokeWidth={1.6} />
                      {menteeCount} mentee
                    </span>
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 text-subtle-foreground shrink-0"
                  strokeWidth={1.6}
                />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ListTodo,
  Megaphone,
  PenLine,
  Plus,
  Users,
} from "lucide-react";
import {
  announcements,
  assignments,
  checklistCompletions,
  checklistItems,
  classes,
  classMembers,
  classSessions,
  getDb,
  sessionSlotAttendance,
  sessionSlots,
  submissions,
  users,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { resolveEffectiveUser } from "@/lib/inspect";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { InspectModeBanner } from "@/components/layout/inspect-banner";
import { OnboardingTour } from "@/components/layout/onboarding-tour";
import {
  SmartLiveBanner,
  type LiveSlotItem,
} from "@/components/layout/smart-live-banner";
import {
  UnifiedCalendar,
  type CalendarEventDTO,
} from "@/components/calendar/unified-calendar";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ inspectUserId?: string; tour?: string }>;
}) {
  const currentUser = await requireUser();
  const { inspectUserId, tour } = await searchParams;
  const { effectiveUser: user, isInspecting } = await resolveEffectiveUser(
    currentUser,
    inspectUserId
  );
  const db = await getDb();

  const [
    latestAnnouncements,
    allClasses,
    allMembers,
    allSessions,
    allAssignments,
    allSubmissions,
    allChecklistItems,
    allChecklistCompletions,
    allUsers,
  ] = await Promise.all([
    db
      .select({
        id: announcements.id,
        title: announcements.title,
        content: announcements.content,
      })
      .from(announcements)
      .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
      .limit(1),
    db
      .select({
        id: classes.id,
        name: classes.name,
        program: classes.program,
        description: classes.description,
      })
      .from(classes)
      .orderBy(desc(classes.createdAt)),
    db
      .select({
        classId: classMembers.classId,
        userId: classMembers.userId,
        roleInClass: classMembers.roleInClass,
      })
      .from(classMembers),
    db
      .select({
        id: classSessions.id,
        classId: classSessions.classId,
        mentorId: classSessions.mentorId,
        title: classSessions.title,
        totalHours: classSessions.totalHours,
        status: classSessions.status,
      })
      .from(classSessions),
    db
      .select({
        id: assignments.id,
        classId: assignments.classId,
        type: assignments.type,
        title: assignments.title,
      })
      .from(assignments),
    db
      .select({
        id: submissions.id,
        assignmentId: submissions.assignmentId,
        menteeId: submissions.menteeId,
        status: submissions.status,
      })
      .from(submissions),
    db
      .select({
        id: checklistItems.id,
        assignmentId: checklistItems.assignmentId,
      })
      .from(checklistItems),
    db
      .select({
        checklistItemId: checklistCompletions.checklistItemId,
        userId: checklistCompletions.userId,
      })
      .from(checklistCompletions),
    db
      .select({
        id: users.id,
        name: users.name,
      })
      .from(users),
  ]);

  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const myClassIds = new Set(
    allMembers.filter((m) => m.userId === user.id).map((m) => m.classId)
  );
  const visibleClasses =
    user.role === "ADMIN"
      ? allClasses
      : allClasses.filter((c) => myClassIds.has(c.id));

  const visibleSessions = allSessions.filter((s) => {
    if (user.role === "ADMIN") return true;
    if (user.role === "MENTOR") {
      return s.mentorId === user.id || myClassIds.has(s.classId);
    }
    return myClassIds.has(s.classId);
  });

  const visibleSessionIds = visibleSessions.map((s) => s.id);
  const visibleSlots =
    visibleSessionIds.length > 0
      ? await db
          .select()
          .from(sessionSlots)
          .where(inArray(sessionSlots.sessionId, visibleSessionIds))
      : [];

  const sessionMap = new Map(visibleSessions.map((s) => [s.id, s]));

  const liveSlots: LiveSlotItem[] = visibleSlots
    .map((sl) => {
      const ses = sessionMap.get(sl.sessionId);
      if (!ses || ses.status === "COMPLETED") return null;
      return {
        slotId: sl.id,
        sessionId: ses.id,
        classId: ses.classId,
        className: classMap.get(ses.classId)?.name ?? "",
        sessionTitle: ses.title,
        hourIndex: sl.hourIndex,
        startTimeUtc: sl.startTimeUtc.toISOString(),
        endTimeUtc: sl.endTimeUtc.toISOString(),
        breakEndUtc: sl.breakEndUtc.toISOString(),
        meetLink: sl.meetLink,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const calendarEvents: CalendarEventDTO[] = visibleSlots
    .map((sl) => {
      const ses = sessionMap.get(sl.sessionId);
      if (!ses || ses.status === "COMPLETED") return null;
      return {
        id: sl.id,
        title: `${ses.title} · Jam ${sl.hourIndex}`,
        subtitle: classMap.get(ses.classId)?.name ?? "",
        startTimeUtc: sl.startTimeUtc.toISOString(),
        endTimeUtc: sl.endTimeUtc.toISOString(),
        meetLink: sl.meetLink || undefined,
        href: `/classes/${ses.classId}`,
        kind: "SESSION" as const,
        status: ses.status,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const mentorCompletedHours = allSessions
    .filter((s) => s.mentorId === user.id && s.status === "COMPLETED")
    .reduce((acc, s) => acc + s.totalHours, 0);

  const upcomingSessions = visibleSessions.filter(
    (s) => s.status === "UPCOMING"
  );

  // Mentee: Daftar Tugas Belum Selesai (WRITING belum APPROVED + CHECKLIST belum dicentang)
  const pendingMenteeTasks: {
    id: string;
    title: string;
    label: string;
    tone: "amber" | "blue" | "gray";
    href: string;
  }[] = [];

  if (user.role === "MENTEE") {
    const myAsgs = allAssignments.filter((a) => myClassIds.has(a.classId));
    for (const asg of myAsgs) {
      if (asg.type === "WRITING") {
        const sub = allSubmissions.find(
          (s) => s.assignmentId === asg.id && s.menteeId === user.id
        );
        if (sub?.status !== "APPROVED") {
          const st = sub?.status ?? "BELUM_MULAI";
          const statusLabelMap: Record<string, string> = {
            BELUM_MULAI: "Belum Mulai",
            DRAFT: "Draft",
            SUBMITTED: "Menunggu Review",
            REVISION: "Perlu Revisi",
          };
          pendingMenteeTasks.push({
            id: asg.id,
            title: asg.title,
            label: statusLabelMap[st] ?? st,
            tone:
              st === "REVISION"
                ? "amber"
                : st === "SUBMITTED"
                  ? "blue"
                  : "gray",
            href: `/classes/${asg.classId}/assignments/${asg.id}`,
          });
        }
      } else {
        const items = allChecklistItems.filter((i) => i.assignmentId === asg.id);
        const unchecked = items.filter(
          (i) =>
            !allChecklistCompletions.some(
              (c) => c.checklistItemId === i.id && c.userId === user.id
            )
        );
        if (unchecked.length > 0) {
          pendingMenteeTasks.push({
            id: asg.id,
            title: asg.title,
            label: `${unchecked.length} item tersisa`,
            tone: "gray",
            href: `/classes/${asg.classId}/assignments/${asg.id}`,
          });
        }
      }
    }
  }

  // Mentor/Admin: Antrean Review (SUBMITTED or REVISION LoI)
  const reviewQueue =
    user.role === "MENTOR" || user.role === "ADMIN"
      ? allSubmissions
          .filter((s) => s.status === "SUBMITTED" || s.status === "REVISION")
          .map((s) => {
            const asg = allAssignments.find((a) => a.id === s.assignmentId);
            if (!asg) return null;
            if (user.role === "MENTOR" && !myClassIds.has(asg.classId)) {
              return null;
            }
            return {
              id: s.id,
              menteeName: userMap.get(s.menteeId)?.name ?? "Mentee",
              assignmentTitle: asg.title,
              status: s.status,
              href: `/classes/${asg.classId}/assignments/${asg.id}?menteeId=${s.menteeId}`,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      : [];

  // Mentee personal attendance rate
  let attendancePct: number | null = null;
  if (user.role === "MENTEE") {
    const myAtt = await db
      .select()
      .from(sessionSlotAttendance)
      .where(eq(sessionSlotAttendance.menteeId, user.id));
    if (myAtt.length > 0) {
      const attended = myAtt.filter(
        (a) => a.status === "PRESENT" || a.status === "LATE"
      ).length;
      attendancePct = Math.round((attended / myAtt.length) * 100);
    }
  }

  const greetingName = (() => {
    const parts = user.name.trim().split(/\s+/);
    return /^(kak|mas|mba|pak|bu)$/i.test(parts[0] ?? "") && parts[1]
      ? `${parts[0]} ${parts[1]}`
      : parts[0];
  })();

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
      <OnboardingTour
        shouldRun={!isInspecting && (!currentUser.hasCompletedTour || tour === "1")}
      />

      {isInspecting && (
        <InspectModeBanner
          targetUser={{ id: user.id, name: user.name, role: user.role }}
          activeView="dashboard"
        />
      )}

      {/* Greeting header */}
      <div
        id="tour-dashboard-heading"
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="text-[12px] font-medium text-subtle-foreground uppercase tracking-[0.04em]">
            {user.role === "ADMIN"
              ? "Admin Workspace"
              : user.role === "MENTOR"
                ? "Mentor Workspace"
                : "Mentee Workspace"}
          </p>
          <h1 className="mt-1 text-[26px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
            Halo, {greetingName}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {user.role === "ADMIN" ? (
            <>
              <Link
                href="/admin/whitelist"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                <Plus className="h-4 w-4" strokeWidth={1.6} />
                Undang Email Massal
              </Link>
              <Link
                href="/admin/classes/new"
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                <Plus className="h-4 w-4" strokeWidth={1.6} />
                Buat Kelas
              </Link>
            </>
          ) : (
            <Link
              href="/classes"
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Buka Ruang Kelas
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Link>
          )}
        </div>
      </div>

      {/* Smart Live Banner */}
      <SmartLiveBanner slots={liveSlots} />

      {/* Pinned Announcement */}
      {latestAnnouncements.length > 0 && (
        <section className="rounded-[var(--radius)] bg-secondary/70 border border-border px-4 py-3.5">
          <div className="flex items-start gap-3">
            <Megaphone
              className="h-4 w-4 text-primary mt-0.5 shrink-0"
              strokeWidth={1.7}
            />
            <div className="min-w-0 space-y-1">
              <p className="text-[13.5px] font-semibold text-foreground">
                {latestAnnouncements[0].title}
              </p>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                {latestAnnouncements[0].content}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Compact inline summary strip */}
      <section className="flex flex-wrap items-center gap-x-8 gap-y-3 py-4 border-y border-border text-[13px]">
        <div className="flex items-center gap-2">
          <BookOpen
            className="h-4 w-4 text-subtle-foreground"
            strokeWidth={1.6}
          />
          <span className="text-muted-foreground">Kelas aktif</span>
          <span className="font-semibold text-foreground">
            {visibleClasses.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-subtle-foreground" strokeWidth={1.6} />
          <span className="text-muted-foreground">Sesi mendatang</span>
          <span className="font-semibold text-foreground">
            {upcomingSessions.length}
          </span>
        </div>

        {user.role === "MENTEE" && (
          <div className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 text-[var(--badge-green-fg)]"
              strokeWidth={1.6}
            />
            <span className="text-muted-foreground">Kehadiran</span>
            <span className="font-semibold text-foreground">
              {attendancePct !== null ? `${attendancePct}%` : "Belum tercatat"}
            </span>
          </div>
        )}

        {user.role === "MENTOR" && (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" strokeWidth={1.6} />
            <span className="text-muted-foreground">Total jam mengajar</span>
            <span className="font-semibold text-foreground">
              {mentorCompletedHours} jam
            </span>
          </div>
        )}

        {user.role === "ADMIN" && (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-subtle-foreground" strokeWidth={1.6} />
            <span className="text-muted-foreground">Total akun aktif</span>
            <span className="font-semibold text-foreground">
              {allUsers.length}
            </span>
          </div>
        )}
      </section>

      {/* Two-column Notion layout (Notifikasi sekarang di icon lonceng top bar) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Mentee: Daftar Tugas Belum Selesai */}
          {user.role === "MENTEE" && (
            <section className="space-y-3">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] flex items-center gap-2">
                <ListTodo
                  className="h-4 w-4 text-subtle-foreground"
                  strokeWidth={1.6}
                />
                Tugas Belum Selesai ({pendingMenteeTasks.length})
              </h2>
              {pendingMenteeTasks.length === 0 ? (
                <p className="text-[13px] text-muted-foreground py-3 border-t border-border">
                  Semua tugas selesai!
                </p>
              ) : (
                <div className="divide-y divide-border border-y border-border">
                  {pendingMenteeTasks.map((t) => (
                    <Link
                      key={t.id}
                      href={t.href}
                      className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
                    >
                      <span className="text-[13.5px] font-medium text-foreground truncate">
                        {t.title}
                      </span>
                      <Badge tone={t.tone}>{t.label}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Mentor/Admin: Antrean Review LoI */}
          {(user.role === "MENTOR" || user.role === "ADMIN") && (
            <section className="space-y-3">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] flex items-center gap-2">
                <PenLine
                  className="h-4 w-4 text-subtle-foreground"
                  strokeWidth={1.6}
                />
                Antrean Review LoI ({reviewQueue.length})
              </h2>
              {reviewQueue.length === 0 ? (
                <p className="text-[13px] text-muted-foreground py-3 border-t border-border">
                  Tidak ada tugas menunggu review saat ini.
                </p>
              ) : (
                <div className="divide-y divide-border border-y border-border">
                  {reviewQueue.map((r) => (
                    <Link
                      key={r.id}
                      href={r.href}
                      className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-foreground truncate">
                          {r.menteeName}
                        </p>
                        <p className="text-[12px] text-muted-foreground truncate">
                          {r.assignmentTitle}
                        </p>
                      </div>
                      <Badge tone={r.status === "SUBMITTED" ? "blue" : "amber"}>
                        {r.status === "SUBMITTED"
                          ? "Menunggu Review"
                          : "Perlu Revisi"}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Ruang Kelas */}
          <section id="tour-classes-section" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                Ruang Kelas
              </h2>
              <Link
                href="/classes"
                className="text-[12.5px] text-primary hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            {visibleClasses.length === 0 ? (
              <div className="rounded-[var(--radius)] border border-border px-4 py-8 text-center text-[13px] text-muted-foreground">
                Belum ada kelas yang terhubung dengan akunmu.
              </div>
            ) : (
              <div className="divide-y divide-border border-y border-border">
                {visibleClasses.map((cls) => {
                  const memberCount = allMembers.filter(
                    (m) => m.classId === cls.id && m.roleInClass === "MENTEE"
                  ).length;
                  return (
                    <Link
                      key={cls.id}
                      href={`/classes/${cls.id}`}
                      className="flex items-center justify-between gap-4 py-3 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-medium text-foreground truncate">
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
                          <p className="text-[12.5px] text-muted-foreground truncate mt-0.5">
                            {cls.description}
                          </p>
                        )}
                      </div>
                      <span className="text-[12px] text-subtle-foreground shrink-0">
                        {memberCount} mentee
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <UnifiedCalendar events={calendarEvents} variant="compact" />
        </aside>
      </div>
    </div>
  );
}

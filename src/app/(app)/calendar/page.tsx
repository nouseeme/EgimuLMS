import { eq, inArray } from "drizzle-orm";
import {
  classes,
  classMembers,
  classSessions,
  getDb,
  personalTasks,
  sessionSlots,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { resolveEffectiveUser } from "@/lib/inspect";
import { getAppUrl } from "@/lib/env";
import { InspectModeBanner } from "@/components/layout/inspect-banner";
import {
  UnifiedCalendar,
  type CalendarEventDTO,
} from "@/components/calendar/unified-calendar";

export const metadata = {
  title: "Kalender",
};

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ inspectUserId?: string }>;
}) {
  const currentUser = await requireUser();
  const { inspectUserId } = await searchParams;
  const { effectiveUser: user, isInspecting } = await resolveEffectiveUser(
    currentUser,
    inspectUserId
  );
  const db = await getDb();

  const [allClasses, memberships, allSessions, myTasks] = await Promise.all([
    db.select().from(classes),
    db
      .select()
      .from(classMembers)
      .where(eq(classMembers.userId, user.id)),
    db.select().from(classSessions),
    db
      .select()
      .from(personalTasks)
      .where(eq(personalTasks.userId, user.id)),
  ]);

  const classMap = new Map(allClasses.map((c) => [c.id, c]));
  const myClassIds = new Set(memberships.map((m) => m.classId));

  const visibleSessions = allSessions.filter((s) => {
    if (user.role === "ADMIN") return true;
    if (user.role === "MENTOR") {
      return s.mentorId === user.id || myClassIds.has(s.classId);
    }
    return myClassIds.has(s.classId);
  });

  const sessionIds = visibleSessions.map((s) => s.id);
  const slots =
    sessionIds.length > 0
      ? await db
          .select()
          .from(sessionSlots)
          .where(inArray(sessionSlots.sessionId, sessionIds))
      : [];

  const sessionMap = new Map(visibleSessions.map((s) => [s.id, s]));

  const events: CalendarEventDTO[] = slots
    .map((sl) => {
      const ses = sessionMap.get(sl.sessionId);
      if (!ses) return null;
      const cls = classMap.get(ses.classId);
      return {
        id: sl.id,
        title: `${ses.title} · Jam ${sl.hourIndex}`,
        subtitle: cls?.name ?? "",
        startTimeUtc: sl.startTimeUtc.toISOString(),
        endTimeUtc: sl.endTimeUtc.toISOString(),
        meetLink: sl.meetLink || undefined,
        href: `/classes/${ses.classId}`,
        kind: "SESSION" as const,
        status: ses.status,
      };
    })
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  const icsUrl = `${getAppUrl()}/api/calendar/${user.calendarToken}.ics`;

  return (
    <div className="max-w-[1080px] mx-auto px-6 py-8 space-y-5">
      {isInspecting && (
        <InspectModeBanner
          targetUser={{ id: user.id, name: user.name, role: user.role }}
          activeView="calendar"
        />
      )}
      <UnifiedCalendar
        events={events}
        variant="full"
        icsUrl={icsUrl}
        showPersonalTasks={
          !isInspecting && (user.role === "MENTOR" || user.role === "ADMIN")
        }
        personalTasks={myTasks.map((t) => ({
          id: t.id,
          title: t.title,
          dueDateUtc: t.dueDateUtc ? t.dueDateUtc.toISOString() : null,
          isCompleted: t.isCompleted,
        }))}
      />
    </div>
  );
}

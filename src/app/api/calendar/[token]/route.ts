import ical from "ical-generator";
import { eq, inArray } from "drizzle-orm";
import {
  classes,
  classMembers,
  classSessions,
  getDb,
  sessionSlots,
  users,
} from "@/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token: rawToken } = await context.params;
  const token = rawToken.replace(/\.ics$/i, "");

  const db = await getDb();
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.calendarToken, token))
    .limit(1);

  if (!user) {
    return new Response("Invalid calendar token", { status: 404 });
  }

  const [allClasses, memberships, allSessions] = await Promise.all([
    db.select().from(classes),
    db
      .select()
      .from(classMembers)
      .where(eq(classMembers.userId, user.id)),
    db.select().from(classSessions),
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

  const calendar = ical({
    name: `EgimuLMS — ${user.name}`,
    prodId: { company: "EgimuLMS", product: "Mentoring Portal" },
    timezone: "UTC",
  });

  for (const slot of slots) {
    const ses = sessionMap.get(slot.sessionId);
    if (!ses) continue;
    const cls = classMap.get(ses.classId);

    calendar.createEvent({
      id: `${slot.id}@lms.egimu.com`,
      start: slot.startTimeUtc,
      end: slot.endTimeUtc,
      summary: `${ses.title} — Jam ${slot.hourIndex}`,
      description: [
        cls ? `Kelas: ${cls.name}` : "",
        `Durasi: 45 menit aktif + 15 menit istirahat`,
        slot.meetLink ? `Google Meet: ${slot.meetLink}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
      location: slot.meetLink || undefined,
      url: slot.meetLink || undefined,
    });
  }

  return new Response(calendar.toString(), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="egimu-lms.ics"',
      "Cache-Control": "public, s-maxage=7200, stale-while-revalidate=600",
    },
  });
}

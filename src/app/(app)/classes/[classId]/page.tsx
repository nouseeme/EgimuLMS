import { notFound } from "next/navigation";
import { asc, desc, eq, inArray } from "drizzle-orm";
import {
  assignments,
  checklistCompletions,
  checklistItems,
  classes,
  classMaterials,
  classMembers,
  classSessions,
  getDb,
  materialProgress,
  materials,
  menteeProfiles,
  sessionSlotAttendance,
  sessionSlots,
  submissions,
  users,
  type AttendanceStatus,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import {
  ClassTabsClient,
  type ClassAssignmentDTO,
  type ClassMaterialDTO,
  type ClassSessionDTO,
} from "./class-tabs-client";

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ classId: string }>;
}) {
  const user = await requireUser();
  const { classId } = await params;
  const db = await getDb();

  const [cls] = await db
    .select()
    .from(classes)
    .where(eq(classes.id, classId))
    .limit(1);

  if (!cls) notFound();

  const [members, sessions, allUsers, allMenteeProfiles, matLinks, classAsgs] =
    await Promise.all([
      db
        .select({
          userId: classMembers.userId,
          roleInClass: classMembers.roleInClass,
        })
        .from(classMembers)
        .where(eq(classMembers.classId, classId)),
      db
        .select({
          id: classSessions.id,
          title: classSessions.title,
          mentorId: classSessions.mentorId,
          totalHours: classSessions.totalHours,
          status: classSessions.status,
        })
        .from(classSessions)
        .where(eq(classSessions.classId, classId))
        .orderBy(desc(classSessions.createdAt)),
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        })
        .from(users),
      db.select().from(menteeProfiles),
      db
        .select({
          materialId: classMaterials.materialId,
        })
        .from(classMaterials)
        .where(eq(classMaterials.classId, classId))
        .orderBy(asc(classMaterials.orderIndex)),
      db
        .select({
          id: assignments.id,
          type: assignments.type,
          title: assignments.title,
          description: assignments.description,
          dueDateUtc: assignments.dueDateUtc,
        })
        .from(assignments)
        .where(eq(assignments.classId, classId))
        .orderBy(desc(assignments.createdAt)),
    ]);

  const sessionIds = sessions.map((s) => s.id);
  const matIds = matLinks.map((l) => l.materialId);
  const asgIds = classAsgs.map((a) => a.id);

  const [slots, matRows, subRows, chkItemRows] = await Promise.all([
    sessionIds.length > 0
      ? db
          .select()
          .from(sessionSlots)
          .where(inArray(sessionSlots.sessionId, sessionIds))
          .orderBy(asc(sessionSlots.hourIndex))
      : [],
    matIds.length > 0
      ? db
          .select({
            id: materials.id,
            type: materials.type,
            title: materials.title,
            authorId: materials.authorId,
            tags: materials.tags,
            youtubeVideoId: materials.youtubeVideoId,
            isShared: materials.isShared,
          })
          .from(materials)
          .where(inArray(materials.id, matIds))
      : [],
    asgIds.length > 0
      ? db
          .select({
            assignmentId: submissions.assignmentId,
            menteeId: submissions.menteeId,
            status: submissions.status,
          })
          .from(submissions)
          .where(inArray(submissions.assignmentId, asgIds))
      : [],
    asgIds.length > 0
      ? db
          .select({
            id: checklistItems.id,
            assignmentId: checklistItems.assignmentId,
          })
          .from(checklistItems)
          .where(inArray(checklistItems.assignmentId, asgIds))
      : [],
  ]);

  const slotIds = slots.map((s) => s.id);
  const chkItemIds = chkItemRows.map((c) => c.id);

  const [attendanceRows, chkCompRows, matProgRows] = await Promise.all([
    slotIds.length > 0
      ? db
          .select()
          .from(sessionSlotAttendance)
          .where(inArray(sessionSlotAttendance.slotId, slotIds))
      : [],
    chkItemIds.length > 0
      ? db
          .select()
          .from(checklistCompletions)
          .where(inArray(checklistCompletions.checklistItemId, chkItemIds))
      : [],
    matIds.length > 0
      ? db
          .select({
            userId: materialProgress.userId,
            materialId: materialProgress.materialId,
          })
          .from(materialProgress)
          .where(inArray(materialProgress.materialId, matIds))
      : [],
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const matMap = new Map(matRows.map((m) => [m.id, m]));

  const attendanceBySlot = new Map<string, Record<string, AttendanceStatus>>();
  for (const row of attendanceRows) {
    const existing = attendanceBySlot.get(row.slotId) ?? {};
    existing[row.menteeId] = row.status;
    attendanceBySlot.set(row.slotId, existing);
  }

  const nowMs = Date.now();
  const sessionDTOs: ClassSessionDTO[] = sessions
    .map((s) => ({
      id: s.id,
      title: s.title,
      mentorName: userMap.get(s.mentorId)?.name ?? "—",
      totalHours: s.totalHours,
      status: s.status,
      slots: slots
        .filter((sl) => sl.sessionId === s.id)
        .map((sl) => ({
          id: sl.id,
          hourIndex: sl.hourIndex,
          startTimeUtc: sl.startTimeUtc.toISOString(),
          endTimeUtc: sl.endTimeUtc.toISOString(),
          breakEndUtc: sl.breakEndUtc.toISOString(),
          meetLink: sl.meetLink,
          attendance: attendanceBySlot.get(sl.id) ?? {},
        })),
    }))
    .sort((a, b) => {
      const aDone = a.status === "COMPLETED";
      const bDone = b.status === "COMPLETED";
      if (aDone !== bDone) return aDone ? 1 : -1;

      const aTime = a.slots[0]
        ? new Date(a.slots[0].startTimeUtc).getTime()
        : 0;
      const bTime = b.slots[0]
        ? new Date(b.slots[0].startTimeUtc).getTime()
        : 0;

      if (aDone && bDone) {
        return bTime - aTime; // Completed: newest first
      }
      // Active: nearest to now (maju-mundur)
      const aDiff = Math.abs(aTime - nowMs);
      const bDiff = Math.abs(bTime - nowMs);
      if (aDiff !== bDiff) return aDiff - bDiff;
      return aTime - bTime;
    });

  const classMenteeIdSet = new Set(
    members.filter((m) => m.roleInClass === "MENTEE").map((m) => m.userId)
  );
  const completedByMaterial = new Map<string, string[]>();
  for (const row of matProgRows) {
    const list = completedByMaterial.get(row.materialId) ?? [];
    list.push(row.userId);
    completedByMaterial.set(row.materialId, list);
  }

  const materialDTOs: ClassMaterialDTO[] = matLinks
    .map((l) => matMap.get(l.materialId))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => {
      const userIds = completedByMaterial.get(m.id) ?? [];
      const completedMenteeIds = userIds.filter((uid) =>
        classMenteeIdSet.has(uid)
      );
      return {
        id: m.id,
        type: m.type,
        title: m.title,
        authorName: userMap.get(m.authorId)?.name ?? "Mentor",
        tags: m.tags,
        youtubeVideoId: m.youtubeVideoId,
        isShared: m.isShared,
        isCompletedByMe: userIds.includes(user.id),
        completedMenteeIds,
      };
    });

  const isStaff = user.role === "MENTOR" || user.role === "ADMIN";
  const assignmentDTOs: ClassAssignmentDTO[] = classAsgs.map((a) => {
    const dueDateIso = a.dueDateUtc ? a.dueDateUtc.toISOString() : null;
    if (a.type === "WRITING") {
      if (isStaff) {
        const subs = subRows.filter((s) => s.assignmentId === a.id);
        const submittedCount = subs.filter(
          (s) => s.status === "SUBMITTED"
        ).length;
        return {
          id: a.id,
          type: a.type,
          title: a.title,
          description: a.description,
          dueDateIso,
          isCompletedByMe: false,
          statusLabel:
            submittedCount > 0
              ? `${submittedCount} Perlu Review`
              : `${subs.length} Draft`,
          statusTone: submittedCount > 0 ? "blue" : "gray",
        };
      }
      const mySub = subRows.find(
        (s) => s.assignmentId === a.id && s.menteeId === user.id
      );
      const st = mySub?.status ?? "BELUM_DIMULAI";
      const statusLabelMap: Record<string, string> = {
        BELUM_DIMULAI: "Belum Dimulai",
        DRAFT: "Draft",
        SUBMITTED: "Dikumpulkan",
        REVISION: "Perlu Revisi",
        APPROVED: "Disetujui",
      };
      const tone =
        st === "APPROVED"
          ? "green"
          : st === "REVISION"
            ? "amber"
            : st === "SUBMITTED"
              ? "blue"
              : "gray";
      return {
        id: a.id,
        type: a.type,
        title: a.title,
        description: a.description,
        dueDateIso,
        isCompletedByMe: st === "APPROVED",
        statusLabel: statusLabelMap[st] ?? st,
        statusTone: tone,
      };
    }

    const items = chkItemRows.filter((i) => i.assignmentId === a.id);
    const doneByMe = items.filter((i) =>
      chkCompRows.some(
        (c) => c.checklistItemId === i.id && c.userId === user.id
      )
    ).length;
    const allDone = doneByMe === items.length && items.length > 0;
    return {
      id: a.id,
      type: a.type,
      title: a.title,
      description: a.description,
      dueDateIso,
      isCompletedByMe: allDone,
      statusLabel: `Checklist ${doneByMe}/${items.length}`,
      statusTone: allDone ? "green" : "gray",
    };
  });

  const menteeProfMap = new Map(allMenteeProfiles.map((p) => [p.userId, p]));

  const mentees = members
    .filter((m) => m.roleInClass === "MENTEE")
    .map((m) => userMap.get(m.userId))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map((u) => {
      const prof = menteeProfMap.get(u.id);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        profile: prof
          ? {
              phone: prof.phone,
              educationLevel: prof.educationLevel,
              schoolOrUniversity: prof.schoolOrUniversity,
              major: prof.major,
              graduationYear: prof.graduationYear,
              gradeSource: prof.gradeSource,
              lastGrade: prof.lastGrade,
              targetScholarship: prof.targetScholarship,
              targetDegree: prof.targetDegree,
              targetMajor: prof.targetMajor,
              targetUniversity: prof.targetUniversity,
            }
          : null,
      };
    });

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 egimu-panel-enter">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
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
          <span className="text-[12px] text-subtle-foreground">
            {mentees.length} mentee · {sessions.length} sesi
          </span>
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          {cls.name}
        </h1>
        {cls.description && (
          <p className="text-[14px] text-muted-foreground">{cls.description}</p>
        )}
      </div>

      <ClassTabsClient
        classId={cls.id}
        userRole={user.role}
        currentUserId={user.id}
        sessions={sessionDTOs}
        materials={materialDTOs}
        assignments={assignmentDTOs}
        mentees={mentees}
      />
    </div>
  );
}

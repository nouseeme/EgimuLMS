import { notFound } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { JSONContent } from "@tiptap/react";
import {
  assignments,
  checklistCompletions,
  checklistItems,
  classes,
  classMembers,
  comments,
  getDb,
  menteeProfiles,
  submissions,
  users,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { DeadlineBadge } from "@/components/ui/deadline-badge";
import {
  normalizeInlineComments,
  toTiptapContent,
} from "@/components/document-engine/types";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import {
  CommentThread,
  type CommentItemDTO,
} from "@/components/comments/comment-thread";
import { WritingWorkspaceClient } from "./writing-workspace-client";
import { ChecklistWorkspaceClient } from "./checklist-workspace-client";

function parseInstructionContent(raw: string): JSONContent | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as JSONContent;
      if (parsed.type === "doc") return parsed;
    } catch {
      // fall through to plain text
    }
  }
  return toTiptapContent(trimmed);
}

export default async function AssignmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ classId: string; assignmentId: string }>;
  searchParams: Promise<{ menteeId?: string }>;
}) {
  const user = await requireUser();
  const { classId, assignmentId } = await params;
  const { menteeId: requestedMenteeId } = await searchParams;
  const db = await getDb();

  const [[cls], [asg], allUsers] = await Promise.all([
    db
      .select({ id: classes.id })
      .from(classes)
      .where(eq(classes.id, classId))
      .limit(1),
    db
      .select()
      .from(assignments)
      .where(eq(assignments.id, assignmentId))
      .limit(1),
    db
      .select({
        id: users.id,
        name: users.name,
        image: users.image,
        role: users.role,
      })
      .from(users),
  ]);

  if (!cls || !asg) notFound();

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const isStaff = user.role === "MENTOR" || user.role === "ADMIN";
  const instructionContent = parseInstructionContent(asg.description);

  if (asg.type === "WRITING") {
    let classMentees: { id: string; name: string }[] = [];
    const subStatusByMentee = new Map<string, (typeof submissions.$inferSelect)["status"]>();
    let targetMenteeId = user.id;

    if (isStaff) {
      const [members, asgSubMeta] = await Promise.all([
        db
          .select({
            userId: classMembers.userId,
            roleInClass: classMembers.roleInClass,
          })
          .from(classMembers)
          .where(eq(classMembers.classId, classId)),
        db
          .select({
            menteeId: submissions.menteeId,
            status: submissions.status,
          })
          .from(submissions)
          .where(eq(submissions.assignmentId, assignmentId)),
      ]);

      classMentees = members
        .filter((m) => m.roleInClass === "MENTEE")
        .map((m) => userMap.get(m.userId))
        .filter((u): u is NonNullable<typeof u> => Boolean(u))
        .map((u) => ({ id: u.id, name: u.name }));

      for (const s of asgSubMeta) {
        subStatusByMentee.set(s.menteeId, s.status);
      }

      targetMenteeId =
        requestedMenteeId ||
        asgSubMeta[0]?.menteeId ||
        classMentees[0]?.id ||
        user.id;
    }

    const [[targetSub], menteeProfRow] = await Promise.all([
      db
        .select({
          status: submissions.status,
          content: submissions.content,
          inlineComments: submissions.inlineComments,
        })
        .from(submissions)
        .where(
          and(
            eq(submissions.assignmentId, assignmentId),
            eq(submissions.menteeId, targetMenteeId)
          )
        )
        .limit(1),
      isStaff
        ? db
            .select()
            .from(menteeProfiles)
            .where(eq(menteeProfiles.userId, targetMenteeId))
            .limit(1)
        : Promise.resolve([]),
    ]);

    const initialContent = targetSub
      ? toTiptapContent(targetSub.content)
      : toTiptapContent(asg.templateContent);
    const initialComments = targetSub
      ? normalizeInlineComments(targetSub.inlineComments)
      : [];

    let menteeSnapshot = null;
    if (isStaff) {
      const [prof] = menteeProfRow;
      const targetUser = userMap.get(targetMenteeId);
      if (prof && targetUser) {
        menteeSnapshot = {
          name: targetUser.name,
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
        };
      }
    }

    return (
      <div className="max-w-[1120px] mx-auto px-6 py-7 space-y-5 egimu-panel-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BackIconButton href={`/classes/${cls.id}`} />
            <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
              {asg.title}
            </h1>
          </div>
          <DeadlineBadge
            dueDateIso={asg.dueDateUtc ? asg.dueDateUtc.toISOString() : null}
            isCompleted={!isStaff && targetSub?.status === "APPROVED"}
          />
        </div>

        <WritingWorkspaceClient
          classId={cls.id}
          assignmentId={asg.id}
          user={{ id: user.id, name: user.name, role: user.role }}
          targetMenteeId={targetMenteeId}
          menteeOptions={classMentees.map((m) => ({
            id: m.id,
            name: m.name,
            status: subStatusByMentee.get(m.id) ?? null,
          }))}
          menteeSnapshot={menteeSnapshot}
          instructionContent={instructionContent}
          initialStatus={targetSub?.status ?? "DRAFT"}
          initialContent={initialContent}
          initialComments={initialComments}
        />
      </div>
    );
  }

  // CHECKLIST Assignment
  const [items, asgComments, checklistMembers] = await Promise.all([
    db
      .select()
      .from(checklistItems)
      .where(eq(checklistItems.assignmentId, assignmentId))
      .orderBy(asc(checklistItems.orderIndex)),
    db
      .select()
      .from(comments)
      .where(eq(comments.assignmentId, assignmentId))
      .orderBy(asc(comments.createdAt)),
    db.select().from(classMembers).where(eq(classMembers.classId, classId)),
  ]);

  const mentionUserIds = Array.from(
    new Set([...checklistMembers.map((m) => m.userId), asg.authorId])
  );
  const mentionableUsers = mentionUserIds
    .map((id) => userMap.get(id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map((u) => ({
      id: u.id,
      name: u.name,
      image: u.image,
      role: u.role,
    }));

  const itemIds = items.map((i) => i.id);
  const completions =
    itemIds.length > 0
      ? await db
          .select()
          .from(checklistCompletions)
          .where(inArray(checklistCompletions.checklistItemId, itemIds))
      : [];

  const checklistDTOs = items.map((item) => {
    const itemComps = completions.filter((c) => c.checklistItemId === item.id);
    return {
      id: item.id,
      title: item.title,
      isCompletedByMe: itemComps.some((c) => c.userId === user.id),
      completedBy: itemComps
        .map((c) => userMap.get(c.userId))
        .filter((u): u is NonNullable<typeof u> => Boolean(u))
        .map((u) => ({ id: u.id, name: u.name, image: u.image })),
    };
  });

  const commentDTOs: CommentItemDTO[] = asgComments.map((c) => {
    const u = userMap.get(c.userId);
    return {
      id: c.id,
      userId: c.userId,
      userName: u?.name ?? "Pengguna",
      userImage: u?.image ?? null,
      userRole: u?.role ?? "MENTEE",
      parentId: c.parentId,
      content: c.content,
      createdAtIso: c.createdAt.toISOString(),
    };
  });

  return (
    <div className="max-w-[760px] mx-auto px-6 py-7 space-y-5 egimu-panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BackIconButton href={`/classes/${cls.id}`} />
          <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
            {asg.title}
          </h1>
        </div>
        <DeadlineBadge
          dueDateIso={asg.dueDateUtc ? asg.dueDateUtc.toISOString() : null}
          isCompleted={
            checklistDTOs.length > 0 &&
            checklistDTOs.every((i) => i.isCompletedByMe)
          }
        />
      </div>

      {instructionContent && (
        <div className="text-[13.5px] text-muted-foreground">
          <DocumentEngine
            mode="material-view"
            initialContent={instructionContent}
          />
        </div>
      )}

      <ChecklistWorkspaceClient
        classId={cls.id}
        assignmentId={asg.id}
        items={checklistDTOs}
      />

      <CommentThread
        comments={commentDTOs}
        mentionableUsers={mentionableUsers}
        currentUserId={user.id}
        currentUserRole={user.role}
        assignmentId={asg.id}
        revalidateTarget={`/classes/${cls.id}/assignments/${asg.id}`}
        title="Diskusi"
      />
    </div>
  );
}

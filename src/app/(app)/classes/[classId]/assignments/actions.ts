"use server";

import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { JSONContent } from "@tiptap/react";
import {
  assignments,
  checklistCompletions,
  checklistItems,
  classMembers,
  getDb,
  notifications,
  submissions,
  type SubmissionStatus,
} from "@/db";
import { requireUser } from "@/lib/auth";
import { scheduleNotificationPrune } from "@/lib/notifications";
import {
  extractPlainTextFromTiptap,
  type InlineCommentThread,
} from "@/components/document-engine/types";

export async function createAssignmentAction(input: {
  classId: string;
  type: "WRITING" | "CHECKLIST";
  title: string;
  instructionDoc: JSONContent;
  templateDoc?: JSONContent | null;
  checklistItems?: string[];
  dueDateIso?: string | null;
}) {
  const user = await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const title = input.title.trim();
  if (title.length < 3) {
    return { ok: false as const, error: "Judul tugas minimal 3 karakter." };
  }

  if (
    input.type === "CHECKLIST" &&
    (!input.checklistItems || input.checklistItems.length === 0)
  ) {
    return { ok: false as const, error: "Tambahkan minimal 1 item checklist." };
  }

  const db = await getDb();
  const assignmentId = `asg-${crypto.randomUUID().slice(0, 8)}`;

  // Store rich-text instructions as JSON string so it supports tables/lists/quotes flexibly
  const instructionPlain = extractPlainTextFromTiptap(input.instructionDoc).trim();
  const serializedInstructions = instructionPlain
    ? JSON.stringify(input.instructionDoc)
    : "";

  await db.insert(assignments).values({
    id: assignmentId,
    classId: input.classId,
    authorId: user.id,
    type: input.type,
    title,
    description: serializedInstructions,
    templateContent: input.templateDoc ? [input.templateDoc] : null,
    dueDateUtc: input.dueDateIso ? new Date(input.dueDateIso) : null,
  });

  if (input.type === "CHECKLIST" && input.checklistItems && input.checklistItems.length > 0) {
    await db.insert(checklistItems).values(
      input.checklistItems.map((itemTitle, i) => ({
        id: `ci-${crypto.randomUUID().slice(0, 8)}`,
        assignmentId,
        title: itemTitle,
        orderIndex: i + 1,
      }))
    );
  }

  const mentees = await db
    .select({ userId: classMembers.userId })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, input.classId),
        eq(classMembers.roleInClass, "MENTEE")
      )
    );
  if (mentees.length > 0) {
    await db.insert(notifications).values(
      mentees.map((m) => ({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: m.userId,
        title: "Tugas Baru",
        message: `${user.name} menambahkan "${title}".`,
        targetUrl: `/classes/${input.classId}/assignments/${assignmentId}`,
      }))
    );
  }

  scheduleNotificationPrune();
  revalidatePath(`/classes/${input.classId}`);
  revalidatePath("/dashboard");
  return { ok: true as const, assignmentId };
}

export async function saveMenteeSubmissionAction(input: {
  classId: string;
  assignmentId: string;
  contentDoc: JSONContent;
  clientComments: InlineCommentThread[];
}) {
  const user = await requireUser();
  const db = await getDb();

  const [existing] = await db
    .select({
      id: submissions.id,
      inlineComments: submissions.inlineComments,
    })
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, input.assignmentId),
        eq(submissions.menteeId, user.id)
      )
    )
    .limit(1);

  const existingThreads = (existing?.inlineComments ??
    []) as InlineCommentThread[];
  const clientMap = new Map(input.clientComments.map((c) => [c.id, c]));
  const plainText = extractPlainTextFromTiptap(input.contentDoc);

  const normPlain = plainText.replace(/\s+/g, " ").trim();

  // Server-side guard: Mentee cannot delete or change isDone on MENTOR/ADMIN comments
  const sanitizedThreads: InlineCommentThread[] = existingThreads.map((old) => {
    const incoming = clientMap.get(old.id);
    const normQuote = old.originalQuote.replace(/\s+/g, " ").trim();
    const isOrphaned = normQuote.length > 0 && !normPlain.includes(normQuote);

    const mergedReplies =
      incoming && incoming.replies.length >= old.replies.length
        ? incoming.replies
        : old.replies;

    return {
      ...old,
      anchorFrom: incoming?.anchorFrom ?? old.anchorFrom,
      anchorTo: incoming?.anchorTo ?? old.anchorTo,
      isOrphaned,
      replies: mergedReplies,
    };
  });

  if (existing) {
    await db
      .update(submissions)
      .set({
        content: [input.contentDoc],
        inlineComments: sanitizedThreads,
        updatedAt: new Date(),
      })
      .where(eq(submissions.id, existing.id));
  } else {
    await db.insert(submissions).values({
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      assignmentId: input.assignmentId,
      menteeId: user.id,
      content: [input.contentDoc],
      inlineComments: sanitizedThreads,
      status: "DRAFT",
    });
  }

  // Intentionally omit revalidatePath here: the client Tiptap editor already
  // holds the latest state, and revalidating on every autosave would trigger
  // a full SSR re-render & re-fetch on Neon.
  return { ok: true as const };
}

export async function submitWritingAssignmentAction(input: {
  classId: string;
  assignmentId: string;
}) {
  const user = await requireUser();
  const db = await getDb();

  const [existing] = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, input.assignmentId),
        eq(submissions.menteeId, user.id)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(submissions)
      .set({ status: "SUBMITTED", updatedAt: new Date() })
      .where(eq(submissions.id, existing.id));
  } else {
    await db.insert(submissions).values({
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      assignmentId: input.assignmentId,
      menteeId: user.id,
      content: [{ type: "doc", content: [{ type: "paragraph" }] }],
      inlineComments: [],
      status: "SUBMITTED",
    });
  }

  const mentors = await db
    .select({ userId: classMembers.userId })
    .from(classMembers)
    .where(
      and(
        eq(classMembers.classId, input.classId),
        eq(classMembers.roleInClass, "MENTOR")
      )
    );
  const [asg] = await db
    .select({ title: assignments.title })
    .from(assignments)
    .where(eq(assignments.id, input.assignmentId))
    .limit(1);

  if (mentors.length > 0) {
    await db.insert(notifications).values(
      mentors.map((m) => ({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: m.userId,
        title: "Tugas Siap Direview",
        message: `${user.name} mengumpulkan "${asg?.title ?? "Tugas"}".`,
        targetUrl: `/classes/${input.classId}/assignments/${input.assignmentId}?menteeId=${user.id}`,
      }))
    );
  }

  scheduleNotificationPrune();
  revalidatePath(`/classes/${input.classId}`);
  revalidatePath(`/classes/${input.classId}/assignments/${input.assignmentId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function mentorReviewUpdateAction(input: {
  classId: string;
  assignmentId: string;
  menteeId: string;
  inlineComments?: InlineCommentThread[];
  status?: SubmissionStatus;
}) {
  const mentor = await requireUser({ roles: ["MENTOR", "ADMIN"] });
  const db = await getDb();

  const [existing] = await db
    .select()
    .from(submissions)
    .where(
      and(
        eq(submissions.assignmentId, input.assignmentId),
        eq(submissions.menteeId, input.menteeId)
      )
    )
    .limit(1);

  if (!existing) {
    return { ok: false as const, error: "Submission mentee belum dibuat." };
  }

  await db
    .update(submissions)
    .set({
      ...(input.inlineComments ? { inlineComments: input.inlineComments } : {}),
      ...(input.status ? { status: input.status } : {}),
      lastReviewedBy: mentor.id,
      updatedAt: new Date(),
    })
    .where(eq(submissions.id, existing.id));

  if (input.status === "REVISION" || input.status === "APPROVED") {
    const [asg] = await db
      .select()
      .from(assignments)
      .where(eq(assignments.id, input.assignmentId))
      .limit(1);

    await db.insert(notifications).values({
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId: input.menteeId,
      title:
        input.status === "APPROVED"
          ? "Tugas Disetujui"
          : "Revisi Tugas dari Mentor",
      message: `${mentor.name} mengubah status "${asg?.title ?? "Tugas"}" menjadi ${input.status}.`,
      targetUrl: `/classes/${input.classId}/assignments/${input.assignmentId}`,
    });
  }

  scheduleNotificationPrune();
  revalidatePath(`/classes/${input.classId}`);
  revalidatePath(`/classes/${input.classId}/assignments/${input.assignmentId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function toggleChecklistItemAction(input: {
  classId: string;
  assignmentId: string;
  checklistItemId: string;
  completed: boolean;
}) {
  const user = await requireUser();
  const db = await getDb();

  if (input.completed) {
    await db
      .insert(checklistCompletions)
      .values({
        checklistItemId: input.checklistItemId,
        userId: user.id,
      })
      .onConflictDoNothing();
  } else {
    await db
      .delete(checklistCompletions)
      .where(
        and(
          eq(checklistCompletions.checklistItemId, input.checklistItemId),
          eq(checklistCompletions.userId, user.id)
        )
      );
  }

  scheduleNotificationPrune();
  revalidatePath(`/classes/${input.classId}`);
  revalidatePath(`/classes/${input.classId}/assignments/${input.assignmentId}`);
  revalidatePath("/dashboard");
  return { ok: true as const };
}

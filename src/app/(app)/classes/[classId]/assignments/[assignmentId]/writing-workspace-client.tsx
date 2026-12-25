"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { JSONContent } from "@tiptap/react";
import { ChevronRight, Send } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import {
  MenteeSnapshotCard,
  type MenteeSnapshotData,
} from "@/components/layout/mentee-snapshot-card";
import {
  mentorReviewUpdateAction,
  saveMenteeSubmissionAction,
  submitWritingAssignmentAction,
} from "../actions";
import type { InlineCommentThread } from "@/components/document-engine/types";
import type { SubmissionStatus, UserRole } from "@/db/schema";

const STATUS_TONE: Record<
  SubmissionStatus,
  "gray" | "blue" | "amber" | "green"
> = {
  DRAFT: "gray",
  SUBMITTED: "blue",
  REVISION: "amber",
  APPROVED: "green",
};

export function WritingWorkspaceClient({
  classId,
  assignmentId,
  user,
  targetMenteeId,
  menteeOptions,
  menteeSnapshot,
  instructionContent,
  initialStatus,
  initialContent,
  initialComments,
}: {
  classId: string;
  assignmentId: string;
  user: { id: string; name: string; role: UserRole };
  targetMenteeId: string;
  menteeOptions: { id: string; name: string; status: SubmissionStatus | null }[];
  menteeSnapshot: MenteeSnapshotData | null;
  instructionContent: JSONContent | null;
  initialStatus: SubmissionStatus;
  initialContent: JSONContent;
  initialComments: InlineCommentThread[];
}) {
  const router = useRouter();
  const isStaff = user.role === "MENTOR" || user.role === "ADMIN";
  const [instructionsOpen, setInstructionsOpen] = useState(
    initialStatus === "DRAFT"
  );
  const [isPending, startTransition] = useTransition();
  const flushSaveRef = useRef<(() => Promise<void>) | null>(null);

  async function handleMenteeSave(
    contentDoc: JSONContent,
    comments: InlineCommentThread[]
  ) {
    await saveMenteeSubmissionAction({
      classId,
      assignmentId,
      contentDoc,
      clientComments: comments,
    });
  }

  function handleMenteeSubmit() {
    startTransition(async () => {
      await flushSaveRef.current?.();
      await submitWritingAssignmentAction({ classId, assignmentId });
      toast.success("Dikumpulkan untuk direview.");
      router.refresh();
    });
  }

  async function handleMentorSaveComments(comments: InlineCommentThread[]) {
    await mentorReviewUpdateAction({
      classId,
      assignmentId,
      menteeId: targetMenteeId,
      inlineComments: comments,
    });
  }

  function handleMentorStatusChange(status: SubmissionStatus) {
    const labelMap: Record<SubmissionStatus, string> = {
      DRAFT: "Draft",
      SUBMITTED: "Dikumpulkan",
      REVISION: "Perlu Revisi",
      APPROVED: "Disetujui",
    };
    startTransition(async () => {
      await mentorReviewUpdateAction({
        classId,
        assignmentId,
        menteeId: targetMenteeId,
        status,
      });
      toast.success(`Status diubah ke ${labelMap[status]}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {/* Compact Status & Action Bar (Single status indicator, no duplication) */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-border">
        <div className="flex items-center gap-2.5 flex-wrap min-w-0">
          {!isStaff ? (
            <Badge tone={STATUS_TONE[initialStatus]}>
              {initialStatus === "DRAFT"
                ? "Draft"
                : initialStatus === "SUBMITTED"
                  ? "Dikumpulkan"
                  : initialStatus === "REVISION"
                    ? "Perlu Revisi"
                    : "Disetujui"}
            </Badge>
          ) : (
            menteeOptions.length > 0 && (
              <div className="w-full sm:w-[220px]">
                <Select
                  value={targetMenteeId}
                  onChange={(e) =>
                    router.push(
                      `/classes/${classId}/assignments/${assignmentId}?menteeId=${e.target.value}`
                    )
                  }
                  className="h-8 text-[12.5px] py-0"
                  aria-label="Pilih mentee"
                >
                  {menteeOptions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.status === null ? " · Belum mulai" : ""}
                    </option>
                  ))}
                </Select>
              </div>
            )
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {!isStaff ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isPending}
              onClick={handleMenteeSubmit}
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
              {initialStatus === "SUBMITTED"
                ? "Kirim Pembaruan"
                : "Kumpulkan untuk Review"}
            </Button>
          ) : (
            <div className="flex items-center gap-2 w-full sm:w-[155px]">
              <Select
                value={initialStatus}
                disabled={isPending}
                onChange={(e) =>
                  handleMentorStatusChange(e.target.value as SubmissionStatus)
                }
                className="h-8 text-[12px] font-medium py-0"
                aria-label="Status tugas"
              >
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Dikumpulkan</option>
                <option value="REVISION">Perlu Revisi</option>
                <option value="APPROVED">Disetujui</option>
              </Select>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Instructions Toggle (Flexible Rich-Text Prompt) */}
      {instructionContent && (
        <div className="rounded-[var(--radius)] border border-border bg-secondary/35 overflow-hidden">
          <button
            type="button"
            aria-expanded={instructionsOpen}
            onClick={() => setInstructionsOpen((o) => !o)}
            className="egimu-press w-full flex items-center justify-between px-3.5 py-2 text-[12.5px] font-medium text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <ChevronRight
                className={cn(
                  "h-3.5 w-3.5 text-subtle-foreground transition-transform duration-150 ease-[var(--ease-out)]",
                  instructionsOpen && "rotate-90"
                )}
              />
              Instruksi Tugas
            </span>
          </button>
          {instructionsOpen && (
            <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] text-[13.5px]">
              <DocumentEngine
                mode="material-view"
                compact
                initialContent={instructionContent}
              />
            </div>
          )}
        </div>
      )}

      {/* Mentee Snapshot Card (Mentor Review Mode) */}
      {isStaff && <MenteeSnapshotCard profile={menteeSnapshot} />}

      {/* Minimalist Tiptap DocumentEngine */}
      <DocumentEngine
        key={`${assignmentId}-${targetMenteeId}`}
        mode={isStaff ? "assignment-review" : "assignment-work"}
        initialContent={initialContent}
        initialComments={initialComments}
        currentUser={user}
        onSaveDocument={!isStaff ? handleMenteeSave : undefined}
        onSaveComments={isStaff ? handleMentorSaveComments : undefined}
        flushSaveRef={!isStaff ? flushSaveRef : undefined}
      />
    </div>
  );
}

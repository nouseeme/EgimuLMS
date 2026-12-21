"use client";

import { useState, useTransition } from "react";
import { CornerDownRight, MessageSquare, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteCommentAction,
  postCommentAction,
} from "@/app/(app)/comments/actions";
import type { UserRole } from "@/db/schema";

const DELETED_SENTINEL = "__EGIMU_DELETED_COMMENT__";

export interface CommentItemDTO {
  id: string;
  userId: string;
  userName: string;
  userImage: string | null;
  userRole: UserRole;
  parentId: string | null;
  content: string;
  createdAtIso: string;
}

function renderWithMentions(content: string) {
  const parts = content.split(/(@[A-Za-zÀ-ÿ0-9_]+(?:\s[A-Za-zÀ-ÿ0-9_]+)?)/g);
  return parts.map((part, idx) =>
    part.startsWith("@") ? (
      <span
        key={idx}
        className="rounded-[3px] bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] px-1 py-0.5 font-medium"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

/**
 * Thread Komentar Q&A — Maksimal 2 level + @mention + soft-delete (deleted comment)
 * agar balasan lain di thread tetap terjaga.
 */
export function CommentThread({
  comments,
  currentUserId,
  currentUserRole,
  materialId,
  assignmentId,
  revalidateTarget,
  title = "Diskusi Q&A",
}: {
  comments: CommentItemDTO[];
  currentUserId?: string;
  currentUserRole?: UserRole;
  materialId?: string;
  assignmentId?: string;
  revalidateTarget: string;
  title?: string;
}) {
  const [rootDraft, setRootDraft] = useState("");
  const [replyingRootId, setReplyingRootId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [mentionTargetId, setMentionTargetId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const roots = comments.filter((c) => !c.parentId);
  const repliesByRoot = new Map<string, CommentItemDTO[]>();
  for (const c of comments) {
    if (c.parentId) {
      const list = repliesByRoot.get(c.parentId) ?? [];
      list.push(c);
      repliesByRoot.set(c.parentId, list);
    }
  }

  function canDelete(comment: CommentItemDTO) {
    if (comment.content === DELETED_SENTINEL) return false;
    return (
      currentUserRole === "ADMIN" ||
      (currentUserId !== undefined && comment.userId === currentUserId)
    );
  }

  function handleDelete(commentId: string) {
    startTransition(async () => {
      const res = await deleteCommentAction({ commentId, revalidateTarget });
      if (!res.ok) toast.error(res.error);
    });
  }

  function handlePostRoot(e: React.FormEvent) {
    e.preventDefault();
    if (!rootDraft.trim()) return;
    const text = rootDraft.trim();
    setRootDraft("");
    startTransition(async () => {
      const res = await postCommentAction({
        materialId,
        assignmentId,
        content: text,
        revalidateTarget,
      });
      if (!res.ok) toast.error(res.error);
    });
  }

  function startReply(
    rootId: string,
    targetUser?: { id: string; name: string }
  ) {
    setReplyingRootId(rootId);
    if (targetUser) {
      setReplyDraft(`@${targetUser.name} `);
      setMentionTargetId(targetUser.id);
    } else {
      setReplyDraft("");
      setMentionTargetId(null);
    }
  }

  function handlePostReply(e: React.FormEvent, rootId: string) {
    e.preventDefault();
    if (!replyDraft.trim()) return;
    const text = replyDraft.trim();
    const mentioned = mentionTargetId ? [mentionTargetId] : [];
    setReplyDraft("");
    setReplyingRootId(null);
    setMentionTargetId(null);

    startTransition(async () => {
      const res = await postCommentAction({
        materialId,
        assignmentId,
        parentId: rootId,
        mentionedUserIds: mentioned,
        content: text,
        revalidateTarget,
      });
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <section className="space-y-5 pt-6 border-t border-border">
      <div className="flex items-center gap-2">
        <MessageSquare
          className="h-4 w-4 text-subtle-foreground"
          strokeWidth={1.6}
        />
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          {title} ({comments.length})
        </h2>
      </div>

      <form onSubmit={handlePostRoot} className="space-y-2">
        <Textarea
          value={rootDraft}
          onChange={(e) => setRootDraft(e.target.value)}
          rows={2}
          placeholder="Tulis pertanyaan atau tanggapan..."
          className="min-h-[72px]"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={isPending || !rootDraft.trim()}
          >
            <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
            Kirim
          </Button>
        </div>
      </form>

      <div className="space-y-5">
        {roots.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">
            Belum ada komentar.
          </p>
        ) : (
          roots.map((root) => {
            const replies = repliesByRoot.get(root.id) ?? [];
            const isDeletedRoot = root.content === DELETED_SENTINEL;

            return (
              <div key={root.id} className="space-y-3">
                {/* Level 1 */}
                <div className="flex items-start gap-2.5 group">
                  <Avatar
                    name={isDeletedRoot ? "?" : root.userName}
                    image={isDeletedRoot ? null : root.userImage}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    {isDeletedRoot ? (
                      <p className="text-[13px] italic text-subtle-foreground py-0.5">
                        (deleted comment)
                      </p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13.5px] font-semibold text-foreground">
                              {root.userName}
                            </span>
                            {(root.userRole === "MENTOR" ||
                              root.userRole === "ADMIN") && (
                              <Badge tone="blue">Mentor</Badge>
                            )}
                          </div>
                          {canDelete(root) && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDelete(root.id)}
                              title="Hapus komentar"
                              aria-label="Hapus komentar"
                              className="egimu-press h-7 w-7 -mr-1 rounded-[var(--radius-sm)] inline-flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-subtle-foreground hover:text-destructive hover:bg-secondary/70 transition-opacity cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                            </button>
                          )}
                        </div>
                        <p className="text-[13.5px] text-foreground/90 leading-relaxed">
                          {renderWithMentions(root.content)}
                        </p>
                        <button
                          type="button"
                          onClick={() => startReply(root.id)}
                          className="text-[12px] text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Balas
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Level 2 Replies */}
                {replies.length > 0 && (
                  <div className="pl-8 space-y-2.5 border-l border-border ml-3">
                    {replies.map((reply) => {
                      const isDeletedReply = reply.content === DELETED_SENTINEL;
                      return (
                        <div
                          key={reply.id}
                          className="flex items-start gap-2 group"
                        >
                          <Avatar
                            name={isDeletedReply ? "?" : reply.userName}
                            image={isDeletedReply ? null : reply.userImage}
                            size="xs"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {isDeletedReply ? (
                              <p className="text-[12.5px] italic text-subtle-foreground">
                                (deleted comment)
                              </p>
                            ) : (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[13px] font-medium text-foreground">
                                      {reply.userName}
                                    </span>
                                    {(reply.userRole === "MENTOR" ||
                                      reply.userRole === "ADMIN") && (
                                      <Badge tone="blue">Mentor</Badge>
                                    )}
                                  </div>
                                  {canDelete(reply) && (
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() => handleDelete(reply.id)}
                                      title="Hapus komentar"
                                      aria-label="Hapus komentar"
                                      className="egimu-press h-7 w-7 -mr-1 rounded-[var(--radius-sm)] inline-flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-subtle-foreground hover:text-destructive hover:bg-secondary/70 transition-opacity cursor-pointer"
                                    >
                                      <Trash2
                                        className="h-3.5 w-3.5"
                                        strokeWidth={1.6}
                                      />
                                    </button>
                                  )}
                                </div>
                                <p className="text-[13px] text-foreground/90 leading-relaxed">
                                  {renderWithMentions(reply.content)}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    startReply(root.id, {
                                      id: reply.userId,
                                      name: reply.userName,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground cursor-pointer"
                                >
                                  <CornerDownRight className="h-3 w-3" />
                                  Balas @{(() => {
                                    const parts = reply.userName.trim().split(/\s+/);
                                    return /^(kak|mas|mba|pak|bu)$/i.test(parts[0] ?? "") && parts[1]
                                      ? `${parts[0]} ${parts[1]}`
                                      : parts[0];
                                  })()}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {replyingRootId === root.id && (
                  <form
                    onSubmit={(e) => handlePostReply(e, root.id)}
                    className="egimu-panel-enter pl-8 ml-3 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Tulis balasan..."
                      aria-label="Tulis balasan komentar"
                      className="flex-1 h-8 rounded-[var(--radius-sm)] border border-input bg-background px-2.5 text-[13px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                      autoFocus
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setReplyingRootId(null)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" size="sm" disabled={isPending}>
                      Kirim
                    </Button>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

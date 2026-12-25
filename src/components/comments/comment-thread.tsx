"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AtSign,
  CornerDownRight,
  MessageSquare,
  Send,
  Trash2,
  X,
} from "lucide-react";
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

export interface MentionableUserDTO {
  id: string;
  name: string;
  image: string | null;
  role: UserRole;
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
 * Thread Komentar Q&A — Maksimal 2 level + @mention picker + soft-delete (deleted comment)
 * agar balasan lain di thread tetap terjaga.
 */
export function CommentThread({
  comments,
  mentionableUsers = [],
  currentUserId,
  currentUserRole,
  materialId,
  assignmentId,
  revalidateTarget,
  title = "Diskusi Q&A",
}: {
  comments: CommentItemDTO[];
  mentionableUsers?: MentionableUserDTO[];
  currentUserId?: string;
  currentUserRole?: UserRole;
  materialId?: string;
  assignmentId?: string;
  revalidateTarget: string;
  title?: string;
}) {
  const [rootDraft, setRootDraft] = useState("");
  const [rootMentioned, setRootMentioned] = useState<
    { id: string; name: string }[]
  >([]);
  const [replyingRootId, setReplyingRootId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [replyMentioned, setReplyMentioned] = useState<
    { id: string; name: string }[]
  >([]);
  const [mentionPickerTarget, setMentionPickerTarget] = useState<
    "root" | "reply" | null
  >(null);
  const [mentionQuery, setMentionQuery] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectablePeople = useMemo(
    () =>
      mentionableUsers.filter(
        (u) =>
          u.id !== currentUserId &&
          (mentionQuery.trim() === "" ||
            u.name.toLowerCase().includes(mentionQuery.trim().toLowerCase()))
      ),
    [mentionableUsers, currentUserId, mentionQuery]
  );

  const hasMentionablePeople = useMemo(
    () => mentionableUsers.some((u) => u.id !== currentUserId),
    [mentionableUsers, currentUserId]
  );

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

  function insertMention(person: MentionableUserDTO, target: "root" | "reply") {
    const tag = `@${person.name} `;
    if (target === "root") {
      setRootDraft((prev) => {
        const replaced = prev.replace(/@[^\s@]*$/, "");
        return `${replaced}${replaced && !replaced.endsWith(" ") ? " " : ""}${tag}`;
      });
      setRootMentioned((prev) =>
        prev.some((m) => m.id === person.id)
          ? prev
          : [...prev, { id: person.id, name: person.name }]
      );
    } else {
      setReplyDraft((prev) => {
        const replaced = prev.replace(/@[^\s@]*$/, "");
        return `${replaced}${replaced && !replaced.endsWith(" ") ? " " : ""}${tag}`;
      });
      setReplyMentioned((prev) =>
        prev.some((m) => m.id === person.id)
          ? prev
          : [...prev, { id: person.id, name: person.name }]
      );
    }
    setMentionPickerTarget(null);
    setMentionQuery("");
  }

  function handleTextChange(value: string, target: "root" | "reply") {
    if (target === "root") setRootDraft(value);
    else setReplyDraft(value);

    // Auto-open mention picker when typing "@..."
    if (hasMentionablePeople) {
      const match = value.match(/(?:^|\s)@([^\s@]{0,24})$/);
      if (match) {
        setMentionPickerTarget(target);
        setMentionQuery(match[1] ?? "");
      } else if (mentionPickerTarget === target) {
        setMentionPickerTarget(null);
        setMentionQuery("");
      }
    }
  }

  function handlePostRoot(e: React.FormEvent) {
    e.preventDefault();
    const text = rootDraft.trim();
    if (!text) return;

    const activeMentionIds = rootMentioned
      .filter((m) => text.includes(`@${m.name}`))
      .map((m) => m.id);

    startTransition(async () => {
      const res = await postCommentAction({
        materialId,
        assignmentId,
        mentionedUserIds: activeMentionIds,
        content: text,
        revalidateTarget,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setRootDraft("");
      setRootMentioned([]);
      setMentionPickerTarget(null);
    });
  }

  function startReply(
    rootId: string,
    targetUser?: { id: string; name: string }
  ) {
    setReplyingRootId(rootId);
    if (targetUser) {
      setReplyDraft(`@${targetUser.name} `);
      setReplyMentioned([{ id: targetUser.id, name: targetUser.name }]);
    } else {
      setReplyDraft("");
      setReplyMentioned([]);
    }
  }

  function handlePostReply(e: React.FormEvent, rootId: string) {
    e.preventDefault();
    const text = replyDraft.trim();
    if (!text) return;

    const activeMentionIds = replyMentioned
      .filter((m) => text.includes(`@${m.name}`))
      .map((m) => m.id);

    startTransition(async () => {
      const res = await postCommentAction({
        materialId,
        assignmentId,
        parentId: rootId,
        mentionedUserIds: activeMentionIds,
        content: text,
        revalidateTarget,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setReplyDraft("");
      setReplyMentioned([]);
      setReplyingRootId(null);
      setMentionPickerTarget(null);
    });
  }

  function renderMentionPicker(target: "root" | "reply") {
    if (mentionPickerTarget !== target) return null;
    return (
      <div
        role="listbox"
        aria-label="Pilih orang untuk disebut"
        className="egimu-popover-enter rounded-[var(--radius)] bg-popover shadow-[var(--shadow-popover)] ring-1 ring-border/60 p-2 space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2 px-1">
          <input
            type="text"
            value={mentionQuery}
            onChange={(e) => setMentionQuery(e.target.value)}
            placeholder="Cari nama untuk di-tag..."
            className="flex-1 bg-transparent text-[12px] text-foreground placeholder:text-subtle-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setMentionPickerTarget(null);
              setMentionQuery("");
            }}
            aria-label="Tutup daftar mention"
            className="h-5 w-5 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            <X className="h-3 w-3" strokeWidth={1.7} />
          </button>
        </div>
        <div className="max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {selectablePeople.length === 0 ? (
            <p className="px-2 py-2 text-[12px] text-subtle-foreground">
              Tidak ada anggota yang cocok.
            </p>
          ) : (
            selectablePeople.map((person) => (
              <button
                key={person.id}
                type="button"
                role="option"
                onClick={() => insertMention(person, target)}
                className="w-full text-left flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 hover:bg-secondary/70 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar name={person.name} image={person.image} size="xs" />
                  <span className="text-[12.5px] font-medium text-foreground truncate">
                    {person.name}
                  </span>
                </div>
                {(person.role === "MENTOR" || person.role === "ADMIN") && (
                  <span className="text-[10.5px] font-medium text-primary shrink-0">
                    Mentor
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    );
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
          onChange={(e) => handleTextChange(e.target.value, "root")}
          rows={2}
          placeholder={
            hasMentionablePeople
              ? "Tulis pertanyaan atau tanggapan... (ketik @ untuk mention)"
              : "Tulis pertanyaan atau tanggapan..."
          }
          className="min-h-[72px]"
        />
        {renderMentionPicker("root")}
        <div className="flex items-center justify-between gap-2">
          <div>
            {hasMentionablePeople && (
              <button
                type="button"
                onClick={() => {
                  setMentionQuery("");
                  setMentionPickerTarget((prev) =>
                    prev === "root" ? null : "root"
                  );
                }}
                className="egimu-press inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-[12px] text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer transition-colors"
              >
                <AtSign className="h-3.5 w-3.5" strokeWidth={1.7} />
                Tag orang
              </button>
            )}
          </div>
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
                  <div className="egimu-panel-enter pl-8 ml-3 space-y-2">
                    <form
                      onSubmit={(e) => handlePostReply(e, root.id)}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) =>
                          handleTextChange(e.target.value, "reply")
                        }
                        placeholder="Tulis balasan..."
                        aria-label="Tulis balasan komentar"
                        className="flex-1 h-8 rounded-[var(--radius-sm)] border border-input bg-background px-2.5 text-[13px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 min-w-0"
                        autoFocus
                      />
                      {hasMentionablePeople && (
                        <button
                          type="button"
                          onClick={() => {
                            setMentionQuery("");
                            setMentionPickerTarget((prev) =>
                              prev === "reply" ? null : "reply"
                            );
                          }}
                          title="Tag orang"
                          aria-label="Tag orang"
                          className="egimu-press h-8 w-8 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer shrink-0"
                        >
                          <AtSign className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setReplyingRootId(null);
                          setMentionPickerTarget(null);
                        }}
                      >
                        Batal
                      </Button>
                      <Button type="submit" size="sm" disabled={isPending}>
                        Kirim
                      </Button>
                    </form>
                    {renderMentionPicker("reply")}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

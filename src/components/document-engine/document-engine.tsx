"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  EditorContent,
  Extension,
  useEditor,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import {
  AlertCircle,
  Bold,
  Check,
  CheckCircle2,
  CornerDownRight,
  Heading2,
  Italic,
  List,
  ListOrdered,
  MessageSquare,
  MessageSquarePlus,
  Quote,
  Table as TableIcon,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { InlineCommentThread } from "./types";

export type DocumentEngineMode =
  | "material-view"
  | "material-edit"
  | "assignment-work"
  | "assignment-review";

const quoteHighlightKey = new PluginKey("egimuQuoteHighlight");

interface CommentAnchorMeta {
  id: string;
  quote: string;
  anchorFrom?: number;
  anchorTo?: number;
  isDone: boolean;
}

interface AnchorRange {
  from: number;
  to: number;
}

function normalizeWs(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/**
 * Finds a quote across single OR multiple paragraphs/headings by building
 * a normalized-text -> ProseMirror position map.
 */
function findQuoteRangeInDoc(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  doc: any,
  quote: string
): AnchorRange | null {
  const needle = normalizeWs(quote);
  if (!needle) return null;

  let flat = "";
  const posMap: number[] = [];
  let prevWasSpace = true;

  doc.descendants(
    (node: { isText?: boolean; isBlock?: boolean; text?: string }, pos: number) => {
      if (node.isBlock && flat.length > 0 && !prevWasSpace) {
        flat += " ";
        posMap.push(pos);
        prevWasSpace = true;
      }
      if (node.isText && node.text) {
        for (let i = 0; i < node.text.length; i++) {
          const ch = node.text[i];
          if (/\s/.test(ch)) {
            if (!prevWasSpace) {
              flat += " ";
              posMap.push(pos + i);
              prevWasSpace = true;
            }
          } else {
            flat += ch;
            posMap.push(pos + i);
            prevWasSpace = false;
          }
        }
      }
    }
  );

  const idx = flat.indexOf(needle);
  if (idx === -1) return null;

  const from = posMap[idx];
  const lastCharPos = posMap[idx + needle.length - 1];
  if (from == null || lastCharPos == null) return null;
  return { from, to: lastCharPos + 1 };
}

function resolveInitialAnchor(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  doc: any,
  item: CommentAnchorMeta
): AnchorRange | null {
  const maxPos = doc.content.size;
  if (
    typeof item.anchorFrom === "number" &&
    typeof item.anchorTo === "number" &&
    item.anchorFrom >= 1 &&
    item.anchorTo <= maxPos &&
    item.anchorFrom <= item.anchorTo
  ) {
    return { from: item.anchorFrom, to: item.anchorTo };
  }
  return findQuoteRangeInDoc(doc, item.quote);
}

function createQuoteHighlightExtension(
  quotesRef: React.MutableRefObject<CommentAnchorMeta[]>
) {
  return Extension.create({
    name: "egimuQuoteHighlight",
    addProseMirrorPlugins() {
      return [
        new Plugin<Map<string, AnchorRange>>({
          key: quoteHighlightKey,
          state: {
            init(_config, editorState) {
              const map = new Map<string, AnchorRange>();
              for (const item of quotesRef.current) {
                const range = resolveInitialAnchor(editorState.doc, item);
                if (range) {
                  map.set(item.id, range);
                }
              }
              return map;
            },
            apply(tr, prevMap, _oldState, newState) {
              const nextMap = new Map<string, AnchorRange>();

              // 1. Map existing anchors smoothly through document edits (Google Docs style)
              for (const [id, range] of prevMap.entries()) {
                if (tr.docChanged) {
                  const mappedFrom = tr.mapping.map(range.from, 1);
                  const mappedTo = tr.mapping.map(range.to, -1);
                  if (mappedTo <= mappedFrom) {
                    const clamped = Math.max(
                      1,
                      Math.min(mappedFrom, newState.doc.content.size)
                    );
                    nextMap.set(id, { from: clamped, to: clamped });
                  } else {
                    nextMap.set(id, { from: mappedFrom, to: mappedTo });
                  }
                } else {
                  nextMap.set(id, range);
                }
              }

              // 2. Sync newly added or removed comments
              const activeIds = new Set<string>();
              for (const item of quotesRef.current) {
                activeIds.add(item.id);
                if (!nextMap.has(item.id)) {
                  const range = resolveInitialAnchor(newState.doc, item);
                  if (range) {
                    nextMap.set(item.id, range);
                  }
                }
              }

              for (const id of Array.from(nextMap.keys())) {
                if (!activeIds.has(id)) nextMap.delete(id);
              }

              return nextMap;
            },
          },
          props: {
            decorations(state) {
              const anchorMap = quoteHighlightKey.getState(state) as
                | Map<string, AnchorRange>
                | undefined;
              if (!anchorMap || anchorMap.size === 0) {
                return DecorationSet.empty;
              }

              const metaById = new Map(
                quotesRef.current.map((q) => [q.id, q])
              );
              const decorations: Decoration[] = [];

              for (const [id, range] of anchorMap.entries()) {
                const meta = metaById.get(id);
                if (!meta) continue;

                if (range.from < range.to) {
                  decorations.push(
                    Decoration.inline(range.from, range.to, {
                      nodeName: "mark",
                      class: meta.isDone
                        ? "egimu-inline-hl-done"
                        : "egimu-inline-hl",
                      "data-comment-id": id,
                    })
                  );
                } else if (!meta.isDone) {
                  decorations.push(
                    Decoration.widget(
                      range.from,
                      () => {
                        const strip = document.createElement("span");
                        strip.className = "egimu-inline-hl-empty";
                        strip.setAttribute("data-comment-id", id);
                        strip.title =
                          "Teks asli dihapus — klik untuk lihat komentar";
                        return strip;
                      },
                      { side: 1 }
                    )
                  );
                }
              }

              return DecorationSet.create(state.doc, decorations);
            },
          },
        }),
      ];
    },
  });
}

export function DocumentEngine({
  mode,
  initialContent,
  initialComments = [],
  placeholder = "Mulai menulis di sini...",
  currentUser,
  onChangeContent,
  onSaveDocument,
  onSaveComments,
  compact = false,
}: {
  mode: DocumentEngineMode;
  initialContent: JSONContent;
  initialComments?: InlineCommentThread[];
  placeholder?: string;
  currentUser?: {
    id: string;
    name: string;
    role: "ADMIN" | "MENTOR" | "MENTEE";
  };
  onChangeContent?: (doc: JSONContent) => void;
  onSaveDocument?: (
    doc: JSONContent,
    comments: InlineCommentThread[]
  ) => Promise<void>;
  onSaveComments?: (comments: InlineCommentThread[]) => Promise<void>;
  compact?: boolean;
}) {
  const isEditable = mode === "material-edit" || mode === "assignment-work";
  const showCommentRail =
    mode === "assignment-work" || mode === "assignment-review";
  const isMentorReview = mode === "assignment-review";

  const [docText, setDocText] = useState("");
  const [comments, setComments] =
    useState<InlineCommentThread[]>(initialComments);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(
    null
  );
  const [activePopover, setActivePopover] = useState<{
    threadIds: string[];
    top: number;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [marginAnchors, setMarginAnchors] = useState<
    { top: number; threadIds: string[]; hasOrphaned: boolean }[]
  >([]);

  // Floating minimal icon button on text selection (Mentor Review)
  const [floatingSelection, setFloatingSelection] = useState<{
    quote: string;
    from: number;
    to: number;
    top: number;
    left: number;
  } | null>(null);
  const [draftQuote, setDraftQuote] = useState<{
    quote: string;
    from: number;
    to: number;
    top: number;
  } | null>(null);
  const [draftText, setDraftText] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const draftFormRef = useRef<HTMLFormElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const quotesRef = useRef<CommentAnchorMeta[]>([]);

  // Recompute orphaned state automatically against normalized document text
  const syncedComments = useMemo(() => {
    const normDoc = normalizeWs(docText);
    return comments.map((c) => {
      if (!normDoc) return c;
      const normQuote = normalizeWs(c.originalQuote);
      const stillMatches = normQuote.length > 0 && normDoc.includes(normQuote);
      return {
        ...c,
        isOrphaned: !stillMatches,
      };
    });
  }, [comments, docText]);

  quotesRef.current = syncedComments.map((c) => ({
    id: c.id,
    quote: c.originalQuote,
    anchorFrom: c.anchorFrom,
    anchorTo: c.anchorTo,
    isDone: c.isDone,
  }));

  const highlightExt = useMemo(
    () => createQuoteHighlightExtension(quotesRef),
    []
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable: isEditable,
    content: initialContent,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({ placeholder }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      highlightExt,
    ],
    onCreate({ editor: ed }) {
      setDocText(ed.getText());
    },
    onUpdate({ editor: ed }) {
      const json = ed.getJSON();
      const plain = ed.getText();
      setDocText(plain);
      onChangeContent?.(json);

      if (isEditable && onSaveDocument) {
        setSaveState("saving");
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(async () => {
          const anchorMap = quoteHighlightKey.getState(ed.state) as
            | Map<string, AnchorRange>
            | undefined;
          const normPlain = normalizeWs(plain);
          const nextSynced = comments.map((c) => {
            const liveRange = anchorMap?.get(c.id);
            const normQ = normalizeWs(c.originalQuote);
            return {
              ...c,
              anchorFrom: liveRange?.from ?? c.anchorFrom,
              anchorTo: liveRange?.to ?? c.anchorTo,
              isOrphaned: normQ.length > 0 && !normPlain.includes(normQ),
            };
          });
          await onSaveDocument(json, nextSynced);
          setSaveState("saved");
        }, 1000);
      }
    },
  });

  // Measure active (not-done) highlight/anchor Y positions for floating right-margin icons
  const recomputeMarginAnchors = useCallback(() => {
    if (!showCommentRail || !canvasRef.current) return;
    const containerRect = canvasRef.current.getBoundingClientRect();
    const activeById = new Map(
      syncedComments.filter((c) => !c.isDone).map((c) => [c.id, c])
    );
    if (activeById.size === 0) {
      setMarginAnchors([]);
      return;
    }

    const rawPoints: { top: number; id: string; isOrphaned: boolean }[] = [];
    const seen = new Set<string>();
    const nodes = canvasRef.current.querySelectorAll<HTMLElement>(
      "[data-comment-id]"
    );
    nodes.forEach((el) => {
      const id = el.getAttribute("data-comment-id");
      if (!id || seen.has(id)) return;
      const meta = activeById.get(id);
      if (!meta) return;
      seen.add(id);
      const r = el.getBoundingClientRect();
      const top = Math.max(0, r.top - containerRect.top);
      rawPoints.push({ top, id, isOrphaned: Boolean(meta.isOrphaned) });
    });

    rawPoints.sort((a, b) => a.top - b.top);

    // Cluster icons within 28px vertically so margin indicators never overlap
    const clusters: { top: number; threadIds: string[]; hasOrphaned: boolean }[] =
      [];
    for (const pt of rawPoints) {
      const last = clusters[clusters.length - 1];
      if (last && pt.top - last.top < 28) {
        last.threadIds.push(pt.id);
        if (pt.isOrphaned) last.hasOrphaned = true;
      } else {
        clusters.push({
          top: pt.top,
          threadIds: [pt.id],
          hasOrphaned: pt.isOrphaned,
        });
      }
    }
    setMarginAnchors(clusters);
  }, [showCommentRail, syncedComments]);

  // Refresh highlight decorations whenever comments change, then re-measure margin anchors
  useEffect(() => {
    if (!editor) return;
    editor.view.dispatch(editor.state.tr.setMeta(quoteHighlightKey, true));
    const raf = window.requestAnimationFrame(() => recomputeMarginAnchors());
    return () => window.cancelAnimationFrame(raf);
  }, [editor, syncedComments, docText, recomputeMarginAnchors]);

  // Keep margin icons aligned on resize
  useEffect(() => {
    if (!showCommentRail || !canvasRef.current) return;
    const ro = new ResizeObserver(() => recomputeMarginAnchors());
    ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [showCommentRail, recomputeMarginAnchors]);

  // Close floating popover / draft form / drawer on Escape or outside click
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActivePopover(null);
        setDraftQuote(null);
        setDrawerOpen(false);
      }
    }
    function onPointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        activePopover &&
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        !target.closest("[data-comment-id]") &&
        !target.closest("[data-margin-anchor]")
      ) {
        setActivePopover(null);
      }
      if (
        draftQuote &&
        draftFormRef.current &&
        !draftFormRef.current.contains(target)
      ) {
        setDraftQuote(null);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [activePopover, draftQuote]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  function handleCanvasMouseUp() {
    if (!isMentorReview || !canvasRef.current || !editor) return;
    const sel = window.getSelection();
    const text = sel?.toString().trim() ?? "";
    if (text.length < 3 || !sel || sel.rangeCount === 0) {
      setFloatingSelection(null);
      return;
    }

    const { from, to } = editor.state.selection;
    const range = sel.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const containerRect = canvasRef.current.getBoundingClientRect();

    setFloatingSelection({
      quote: text,
      from,
      to,
      top: Math.max(4, rect.top - containerRect.top - 40),
      left: Math.min(
        Math.max(8, rect.left - containerRect.left + rect.width / 2 - 18),
        containerRect.width - 44
      ),
    });
  }

  function handleCanvasClick(e: React.MouseEvent) {
    if (!showCommentRail) return;
    const target = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-comment-id]"
    );
    const commentId = target?.getAttribute("data-comment-id");
    if (commentId && canvasRef.current) {
      const containerRect = canvasRef.current.getBoundingClientRect();
      const targetRect = target!.getBoundingClientRect();
      const top = Math.max(0, targetRect.top - containerRect.top);
      setSelectedCommentId(commentId);
      setDraftQuote(null);
      setActivePopover({ threadIds: [commentId], top });
    }
  }

  async function persistComments(next: InlineCommentThread[]) {
    setComments(next);
    if (onSaveComments) {
      setSaveState("saving");
      await onSaveComments(next);
      setSaveState("saved");
    } else if (onSaveDocument && editor) {
      setSaveState("saving");
      await onSaveDocument(editor.getJSON(), next);
      setSaveState("saved");
    }
  }

  async function handleAddInlineComment(e: React.FormEvent) {
    e.preventDefault();
    if (!draftQuote || !draftText.trim() || !currentUser) return;

    const newThread: InlineCommentThread = {
      id: `ic-${Date.now()}`,
      anchorFrom: draftQuote.from < draftQuote.to ? draftQuote.from : undefined,
      anchorTo: draftQuote.from < draftQuote.to ? draftQuote.to : undefined,
      originalQuote: draftQuote.quote,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      content: draftText.trim(),
      isDone: false,
      isOrphaned: false,
      createdAt: new Date().toISOString(),
      replies: [],
    };

    const savedTop = draftQuote.top;
    const next = [newThread, ...syncedComments];
    setDraftQuote(null);
    setDraftText("");
    setSelectedCommentId(newThread.id);
    setActivePopover({ threadIds: [newThread.id], top: savedTop });
    await persistComments(next);
  }

  async function handleToggleDone(threadId: string) {
    if (!isMentorReview || !currentUser) return;
    const next = syncedComments.map((c) =>
      c.id === threadId
        ? {
            ...c,
            isDone: !c.isDone,
            doneBy: !c.isDone ? currentUser.id : undefined,
          }
        : c
    );
    await persistComments(next);
  }

  async function handleDeleteInlineThread(threadId: string) {
    if (!isMentorReview || !currentUser) return;
    const next = syncedComments.filter((c) => c.id !== threadId);
    if (selectedCommentId === threadId) {
      setSelectedCommentId(next[0]?.id ?? null);
    }
    setActivePopover((prev) => {
      if (!prev) return null;
      const remaining = prev.threadIds.filter((id) => id !== threadId);
      return remaining.length > 0 ? { ...prev, threadIds: remaining } : null;
    });
    await persistComments(next);
  }

  async function handleAddReply(threadId: string) {
    const text = (replyDrafts[threadId] ?? "").trim();
    if (!text || !currentUser) return;

    const next = syncedComments.map((c) =>
      c.id === threadId
        ? {
            ...c,
            replies: [
              ...c.replies,
              {
                id: `icr-${Date.now()}`,
                authorId: currentUser.id,
                authorName: currentUser.name,
                authorRole: currentUser.role,
                content: text,
                createdAt: new Date().toISOString(),
              },
            ],
          }
        : c
    );

    setReplyDrafts((prev) => ({ ...prev, [threadId]: "" }));
    await persistComments(next);
  }

  const inTable = editor?.isActive("table") ?? false;
  const openCommentCount = syncedComments.filter((c) => !c.isDone).length;
  const popoverThreads = activePopover
    ? syncedComments.filter((c) => activePopover.threadIds.includes(c.id))
    : [];

  function scrollToCommentAnchor(commentId: string) {
    setSelectedCommentId(commentId);
    const el = canvasRef.current?.querySelector<HTMLElement>(
      `[data-comment-id="${commentId}"]`
    );
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function renderThreadCard(
    thread: InlineCommentThread,
    opts?: { inDrawer?: boolean }
  ) {
    const isSelected = selectedCommentId === thread.id;
    return (
      <div
        key={thread.id}
        onClick={() => {
          setSelectedCommentId(thread.id);
          if (opts?.inDrawer) {
            scrollToCommentAnchor(thread.id);
          }
        }}
        className={cn(
          "rounded-[var(--radius)] border p-3 space-y-2 transition-colors",
          thread.isDone
            ? "border-border bg-secondary/35 opacity-85"
            : isSelected
              ? "border-foreground/25 bg-background shadow-[var(--shadow-card)]"
              : "border-border bg-background hover:border-foreground/15"
        )}
      >
        {/* Orphaned Comment */}
        {thread.isOrphaned && (
          <div className="rounded-[var(--radius-sm)] bg-[var(--badge-amber-bg)]/80 border border-[var(--badge-amber-border)] px-2.5 py-1.5 space-y-1">
            <p className="text-[11px] font-medium text-[var(--badge-amber-fg)] flex items-center gap-1">
              <AlertCircle className="h-3 w-3 shrink-0" />
              Teks asli diubah
            </p>
            <p className="text-[11.5px] italic text-muted-foreground">
              &ldquo;{thread.originalQuote}&rdquo;
            </p>
          </div>
        )}

        {!thread.isOrphaned && thread.originalQuote && (
          <p className="text-[11.5px] italic text-muted-foreground border-l-2 border-border pl-2 line-clamp-2">
            &ldquo;{thread.originalQuote}&rdquo;
          </p>
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[12.5px] font-semibold text-foreground leading-snug">
                {thread.authorName}
              </span>
              {(thread.authorRole === "MENTOR" ||
                thread.authorRole === "ADMIN") && (
                <Badge tone="blue" className="py-0 text-[10.5px]">
                  Mentor
                </Badge>
              )}
            </div>
          </div>

          {isMentorReview ? (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleDone(thread.id);
                }}
                title={thread.isDone ? "Batal selesai" : "Tandai selesai"}
                className={cn(
                  "egimu-press inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors",
                  thread.isDone
                    ? "bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border-[var(--badge-green-border)]"
                    : "bg-background text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
                )}
              >
                <Check className="h-3 w-3" strokeWidth={2} />
                Done
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteInlineThread(thread.id);
                }}
                title="Hapus komentar"
                aria-label="Hapus komentar"
                className="egimu-press h-6 w-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-destructive cursor-pointer transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          ) : (
            thread.isDone && (
              <Badge tone="green">
                <CheckCircle2 className="h-3 w-3" />
                Done
              </Badge>
            )
          )}
        </div>

        <p className="text-[13px] text-foreground/90 leading-relaxed">
          {thread.content}
        </p>

        {thread.replies.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 pl-2">
            {thread.replies.map((r) => (
              <div key={r.id} className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <CornerDownRight className="h-3 w-3 text-subtle-foreground" />
                  <span className="text-[12px] font-medium text-foreground">
                    {r.authorName}
                  </span>
                  {(r.authorRole === "MENTOR" || r.authorRole === "ADMIN") && (
                    <Badge tone="blue">Mentor</Badge>
                  )}
                </div>
                <p className="text-[12.5px] text-muted-foreground pl-4">
                  {r.content}
                </p>
              </div>
            ))}
          </div>
        )}

        {currentUser && !thread.isDone && (
          <div className="pt-1.5 flex items-center gap-1.5">
            <input
              type="text"
              value={replyDrafts[thread.id] ?? ""}
              onChange={(e) =>
                setReplyDrafts((prev) => ({
                  ...prev,
                  [thread.id]: e.target.value,
                }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleAddReply(thread.id);
                }
              }}
              placeholder="Balas..."
              aria-label="Balas komentar"
              className="flex-1 h-7 rounded-[var(--radius-sm)] border border-input bg-background px-2 text-[12px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddReply(thread.id)}
            >
              Balas
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full">
      {/* Minimalist Single-Canvas Editor */}
      <div className="space-y-3 w-full">
        {/* Mobile Top Comment Trigger (only on assignment modes, mobile viewports) */}
        {showCommentRail && (
          <div className="flex md:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="egimu-press inline-flex items-center gap-2 rounded-[var(--radius)] border border-border bg-background px-3 py-1.5 text-[12.5px] font-medium text-foreground hover:bg-secondary cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
              <span>Komentar</span>
              <Badge tone={openCommentCount > 0 ? "amber" : "gray"}>
                {openCommentCount > 0
                  ? `${openCommentCount} aktif`
                  : syncedComments.length}
              </Badge>
            </button>
          </div>
        )}

        {/* Single Minimal Formatting Bar (Editable only) */}
        {isEditable && editor && (
          <div className="sticky top-12 z-10 flex flex-wrap items-center justify-between gap-2 py-2 -mx-1 px-1 bg-background/95 backdrop-blur-xs border-b border-border">
            <div className="flex flex-wrap items-center gap-0.5">
              <ToolbarBtn
                active={editor.isActive("heading", { level: 2 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run()
                }
                title="Heading"
              >
                <Heading2 className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive("bold")}
                onClick={() => editor.chain().focus().toggleBold().run()}
                title="Bold"
              >
                <Bold className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive("italic")}
                onClick={() => editor.chain().focus().toggleItalic().run()}
                title="Italic"
              >
                <Italic className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive("bulletList")}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                title="Bullet list"
              >
                <List className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive("orderedList")}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                title="Numbered list"
              >
                <ListOrdered className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>
              <ToolbarBtn
                active={editor.isActive("blockquote")}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                title="Quote"
              >
                <Quote className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>

              <span className="mx-1 h-4 w-px bg-border" />

              <ToolbarBtn
                active={inTable}
                onClick={() =>
                  editor
                    .chain()
                    .focus()
                    .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                    .run()
                }
                title="Sisipkan Tabel"
              >
                <TableIcon className="h-3.5 w-3.5" strokeWidth={1.7} />
              </ToolbarBtn>

              {inTable && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      editor.chain().focus().addRowAfter().run()
                    }
                    className="rounded-[var(--radius-sm)] px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                  >
                    +Baris
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      editor.chain().focus().addColumnAfter().run()
                    }
                    className="rounded-[var(--radius-sm)] px-1.5 py-1 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                  >
                    +Kolom
                  </button>
                  <button
                    type="button"
                    onClick={() => editor.chain().focus().deleteTable().run()}
                    title="Hapus Tabel"
                    aria-label="Hapus Tabel"
                    className="egimu-press h-7 w-7 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-destructive cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                </>
              )}
            </div>

            {saveState !== "idle" && (
              <span className="text-[11.5px] text-subtle-foreground">
                {saveState === "saving" ? "Menyimpan..." : "✓ Tersimpan"}
              </span>
            )}
          </div>
        )}

        {/* Document surface */}
        <div
          ref={canvasRef}
          onMouseUp={handleCanvasMouseUp}
          onClick={handleCanvasClick}
          className={cn(
            "relative egimu-editor",
            compact && "egimu-editor-compact",
            showCommentRail && "md:pr-12"
          )}
        >
          {/* Floating Minimal Comment Icon Button on Selection (Mentor Review) */}
          {isMentorReview && floatingSelection && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setDraftQuote({
                  quote: floatingSelection.quote,
                  from: floatingSelection.from,
                  to: floatingSelection.to,
                  top: Math.max(0, floatingSelection.top + 36),
                });
                setActivePopover(null);
                setFloatingSelection(null);
                window.getSelection()?.removeAllRanges();
              }}
              style={{
                top: floatingSelection.top,
                left: floatingSelection.left,
              }}
              title="Tambah komentar"
              aria-label="Tambah komentar"
              className="egimu-popover-enter origin-top egimu-press absolute z-30 h-8 w-8 rounded-full bg-background border border-border shadow-[var(--shadow-popover)] inline-flex items-center justify-center text-foreground hover:text-primary hover:border-primary/40 cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4" strokeWidth={1.7} />
            </button>
          )}

          {/* Floating Right-Margin Comment Indicators (Desktop, aligned to active highlights & orphaned 3-cursor anchors) */}
          {showCommentRail &&
            marginAnchors.map((anchor) => {
              const isOpen =
                activePopover?.threadIds.some((id) =>
                  anchor.threadIds.includes(id)
                ) ?? false;
              const count = anchor.threadIds.length;
              return (
                <button
                  key={anchor.threadIds.join("-")}
                  type="button"
                  data-margin-anchor="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraftQuote(null);
                    setSelectedCommentId(anchor.threadIds[0] ?? null);
                    setActivePopover((prev) =>
                      prev &&
                      prev.threadIds.join("-") === anchor.threadIds.join("-")
                        ? null
                        : { threadIds: anchor.threadIds, top: anchor.top }
                    );
                  }}
                  style={{ top: anchor.top }}
                  title={
                    count > 1
                      ? `Lihat ${count} komentar di baris ini`
                      : "Lihat komentar"
                  }
                  aria-label={
                    count > 1
                      ? `Lihat ${count} komentar di baris ini`
                      : "Lihat komentar"
                  }
                  className={cn(
                    "hidden md:inline-flex egimu-press absolute right-0 z-20 h-7 min-w-7 px-1.5 rounded-full border items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors",
                    isOpen
                      ? "bg-primary text-primary-foreground border-primary shadow-[var(--shadow-xs)]"
                      : anchor.hasOrphaned
                        ? "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)] border-[var(--badge-amber-border)] hover:border-[var(--badge-amber-fg)]"
                        : "bg-background text-muted-foreground border-border shadow-[var(--shadow-xs)] hover:text-foreground hover:border-foreground/25"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {count > 1 && <span className="tabular-nums">{count}</span>}
                </button>
              );
            })}

          {/* Floating New Comment Popover (Mentor Review) */}
          {isMentorReview && draftQuote && (
            <form
              ref={draftFormRef}
              onSubmit={handleAddInlineComment}
              style={
                {
                  "--popover-top": `${draftQuote.top}px`,
                } as React.CSSProperties
              }
              className="fixed inset-x-3 bottom-3 z-40 md:absolute md:inset-x-auto md:bottom-auto md:top-[var(--popover-top)] md:right-10 md:w-[320px] rounded-[var(--radius)] border border-primary/40 bg-background p-3.5 space-y-2.5 shadow-[var(--shadow-popover)] egimu-popover-enter origin-bottom md:origin-top-right"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-foreground">
                  Komentar Baru
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraftQuote(null);
                    setDraftText("");
                  }}
                  aria-label="Tutup form komentar"
                  className="h-6 w-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </div>
              <p className="text-[12px] italic text-muted-foreground border-l-2 border-primary/40 pl-2 line-clamp-2">
                &ldquo;{draftQuote.quote}&rdquo;
              </p>
              <Textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={2}
                placeholder="Tulis komentar..."
                className="bg-background text-[12.5px] min-h-[68px]"
                autoFocus
              />
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraftQuote(null);
                    setDraftText("");
                  }}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm">
                  Kirim
                </Button>
              </div>
            </form>
          )}

          {/* Floating Comment Popover (appears on highlight or margin icon click) */}
          {showCommentRail && activePopover && popoverThreads.length > 0 && (
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Komentar highlight"
              style={
                {
                  "--popover-top": `${activePopover.top}px`,
                } as React.CSSProperties
              }
              className="fixed inset-x-3 bottom-3 z-40 max-h-[65vh] overflow-y-auto md:absolute md:inset-x-auto md:bottom-auto md:top-[var(--popover-top)] md:right-10 md:w-[330px] md:max-h-[420px] rounded-[var(--radius)] border border-border bg-popover p-3 space-y-2.5 shadow-[var(--shadow-popover)] egimu-popover-enter origin-bottom md:origin-top-right"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-foreground">
                  {popoverThreads.length > 1
                    ? `${popoverThreads.length} Komentar di baris ini`
                    : "Komentar"}
                </span>
                <button
                  type="button"
                  onClick={() => setActivePopover(null)}
                  aria-label="Tutup komentar"
                  className="h-6 w-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </div>
              <div className="space-y-2.5">
                {popoverThreads.map((thread) => renderThreadCard(thread))}
              </div>
            </div>
          )}

          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Desktop Mid-Right Edge FOB (opens slide-in comments drawer) */}
      {showCommentRail && !drawerOpen && (
        <button
          type="button"
          onClick={() => {
            setActivePopover(null);
            setDrawerOpen(true);
          }}
          title="Buka semua komentar"
          aria-label="Buka semua komentar"
          className="hidden md:flex egimu-press fixed right-0 top-1/2 -translate-y-1/2 z-30 items-center gap-1.5 rounded-l-[var(--radius)] border border-r-0 border-border bg-background/95 backdrop-blur-xs pl-2.5 pr-3 py-2.5 shadow-[var(--shadow-popover)] text-foreground hover:bg-secondary cursor-pointer"
        >
          <MessageSquare className="h-4 w-4 text-primary" strokeWidth={1.75} />
          <span className="text-[12px] font-semibold tabular-nums">
            {openCommentCount > 0 ? openCommentCount : syncedComments.length}
          </span>
        </button>
      )}

      {/* Right Slide-In Comments Drawer (Desktop FOB + Mobile Top Button) */}
      {showCommentRail && drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Daftar komentar dokumen"
        >
          <div
            className="egimu-backdrop-enter fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="egimu-drawer-right-enter relative z-10 flex h-full w-[360px] max-w-[92vw] flex-col bg-background border-l border-border shadow-[var(--shadow-popover)]">
            <div className="flex h-12 shrink-0 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <MessageSquare
                  className="h-4 w-4 text-primary"
                  strokeWidth={1.75}
                />
                <h2 className="text-[13.5px] font-semibold text-foreground">
                  Semua Komentar ({syncedComments.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup panel komentar"
                className="egimu-press h-7 w-7 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {syncedComments.length === 0 ? (
                <p className="text-[13px] text-subtle-foreground py-4">
                  Belum ada komentar.
                </p>
              ) : (
                syncedComments.map((thread) =>
                  renderThreadCard(thread, { inDrawer: true })
                )
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={cn(
        "egimu-press h-7 w-7 rounded-[var(--radius-sm)] inline-flex items-center justify-center transition-colors cursor-pointer",
        active
          ? "bg-secondary text-foreground"
          : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

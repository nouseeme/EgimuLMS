"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  ArrowUp,
  Bold,
  Check,
  ChevronsRight,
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
import { Button } from "@/components/ui/button";
import type { InlineCommentThread } from "./types";

export type DocumentEngineMode =
  | "material-view"
  | "material-edit"
  | "assignment-work"
  | "assignment-review";

const AUTOSAVE_BASE_MS = 5000;
const AUTOSAVE_BUSY_MS = 8000;
const AUTOSAVE_HEAVY_MS = 10000;

function getFixedAutosaveOverrideMs(): number | null {
  const raw = process.env.NEXT_PUBLIC_AUTOSAVE_DEBOUNCE_MS;
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1000) return null;
  return Math.min(parsed, 30000);
}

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
  flushSaveRef,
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
  flushSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>;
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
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
  const interactingActionBarRef = useRef<boolean>(false);
  const selectionDebounceRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const fixedAutosaveMs = useMemo(() => getFixedAutosaveOverrideMs(), []);
  const autosaveDelayMsRef = useRef<number>(
    fixedAutosaveMs ?? AUTOSAVE_BASE_MS
  );
  const lastSavedSnapshotRef = useRef<string>(JSON.stringify(initialContent));
  const pendingSaveFnRef = useRef<(() => Promise<void>) | null>(null);
  const commentsRef = useRef<InlineCommentThread[]>(initialComments);
  const quotesRef = useRef<CommentAnchorMeta[]>([]);

  commentsRef.current = comments;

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
        const snapshot = JSON.stringify(json);
        if (snapshot === lastSavedSnapshotRef.current) {
          return;
        }
        setSaveState("saving");
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

        const performSave = async () => {
          pendingSaveFnRef.current = null;
          const anchorMap = quoteHighlightKey.getState(ed.state) as
            | Map<string, AnchorRange>
            | undefined;
          const normPlain = normalizeWs(plain);
          const nextSynced = commentsRef.current.map((c) => {
            const liveRange = anchorMap?.get(c.id);
            const normQ = normalizeWs(c.originalQuote);
            return {
              ...c,
              anchorFrom: liveRange?.from ?? c.anchorFrom,
              anchorTo: liveRange?.to ?? c.anchorTo,
              isOrphaned: normQ.length > 0 && !normPlain.includes(normQ),
            };
          });
          const startedAt = performance.now();
          try {
            await onSaveDocument(json, nextSynced);
            const elapsed = performance.now() - startedAt;
            if (fixedAutosaveMs === null) {
              if (elapsed > 1800) {
                autosaveDelayMsRef.current = AUTOSAVE_HEAVY_MS;
              } else if (elapsed >= 800) {
                autosaveDelayMsRef.current = AUTOSAVE_BUSY_MS;
              } else if (elapsed < 600) {
                autosaveDelayMsRef.current =
                  autosaveDelayMsRef.current === AUTOSAVE_HEAVY_MS
                    ? AUTOSAVE_BUSY_MS
                    : AUTOSAVE_BASE_MS;
              }
            }
            lastSavedSnapshotRef.current = snapshot;
            setSaveState("saved");
          } catch {
            if (fixedAutosaveMs === null) {
              autosaveDelayMsRef.current = AUTOSAVE_HEAVY_MS;
            }
            pendingSaveFnRef.current = performSave;
            setSaveState("idle");
          }
        };

        pendingSaveFnRef.current = performSave;
        saveTimerRef.current = window.setTimeout(() => {
          void performSave();
        }, autosaveDelayMsRef.current);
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
    if (!flushSaveRef) return;
    flushSaveRef.current = async () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (pendingSaveFnRef.current) {
        await pendingSaveFnRef.current();
      }
    };
    return () => {
      flushSaveRef.current = null;
    };
  }, [flushSaveRef]);

  useEffect(() => {
    if (!isEditable || !onSaveDocument) return;
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (pendingSaveFnRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isEditable, onSaveDocument]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, []);

  const syncSelectionFromDom = useCallback(() => {
    if (!isMentorReview || !canvasRef.current || !editor) return;
    if (interactingActionBarRef.current) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setFloatingSelection(null);
      return;
    }

    const range = sel.getRangeAt(0);
    if (!canvasRef.current.contains(range.commonAncestorContainer)) {
      setFloatingSelection(null);
      return;
    }

    const text = sel.toString().trim();
    if (text.length < 3) {
      setFloatingSelection(null);
      return;
    }

    let { from, to } = editor.state.selection;
    if (from >= to) {
      const resolved = findQuoteRangeInDoc(editor.state.doc, text);
      if (resolved) {
        from = resolved.from;
        to = resolved.to;
      }
    }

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
  }, [isMentorReview, editor]);

  // Listen to native selectionchange (essential for iOS/Android touch handles)
  useEffect(() => {
    if (!isMentorReview) return;
    function onSelectionChange() {
      if (selectionDebounceRef.current) {
        window.clearTimeout(selectionDebounceRef.current);
      }
      selectionDebounceRef.current = window.setTimeout(() => {
        syncSelectionFromDom();
      }, 100);
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", onSelectionChange);
      if (selectionDebounceRef.current) {
        window.clearTimeout(selectionDebounceRef.current);
        selectionDebounceRef.current = null;
      }
    };
  }, [isMentorReview, syncSelectionFromDom]);

  function openDraftFromFloatingSelection() {
    if (!floatingSelection) return;
    setDraftQuote({
      quote: floatingSelection.quote,
      from: floatingSelection.from,
      to: floatingSelection.to,
      top: Math.max(0, floatingSelection.top + 36),
    });
    setActivePopover(null);
    setFloatingSelection(null);
    window.getSelection()?.removeAllRanges();
  }

  function handleCanvasMouseUp() {
    syncSelectionFromDom();
  }

  function handleCanvasTouchEnd() {
    if (!isMentorReview) return;
    window.setTimeout(() => syncSelectionFromDom(), 120);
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

  function getInitials(name: string) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("");
  }

  function renderThreadItem(
    thread: InlineCommentThread,
    opts?: { inDrawer?: boolean }
  ) {
    const replyVal = replyDrafts[thread.id] ?? "";
    const hasReplyText = replyVal.trim().length > 0;
    const isMentorAuthor =
      thread.authorRole === "MENTOR" || thread.authorRole === "ADMIN";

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
          "space-y-2.5 transition-colors",
          opts?.inDrawer
            ? "px-5 py-4 hover:bg-secondary/35 cursor-pointer"
            : "p-4",
          thread.isDone && "opacity-65"
        )}
      >
        {/* Subtle quote context: only in drawer or when orphaned */}
        {thread.isOrphaned ? (
          <p className="text-[11.5px] text-[var(--badge-amber-fg)] leading-snug line-clamp-2">
            Teks asli diubah · &ldquo;{thread.originalQuote}&rdquo;
          </p>
        ) : (
          opts?.inDrawer &&
          thread.originalQuote && (
            <p className="text-[11.5px] text-subtle-foreground truncate">
              &ldquo;{thread.originalQuote}&rdquo;
            </p>
          )
        )}

        {/* Author + Minimal Icon Actions (Google Docs style) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-6 w-6 rounded-full bg-secondary text-foreground text-[10.5px] font-semibold inline-flex items-center justify-center shrink-0">
              {getInitials(thread.authorName)}
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[13px] font-semibold text-foreground truncate">
                {thread.authorName}
              </span>
              {isMentorAuthor && (
                <span className="text-[11px] font-medium text-primary shrink-0">
                  Mentor
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {isMentorReview ? (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleDone(thread.id);
                  }}
                  title={thread.isDone ? "Buka kembali" : "Tandai selesai"}
                  aria-label={thread.isDone ? "Buka kembali" : "Tandai selesai"}
                  className={cn(
                    "egimu-press h-7 w-7 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors",
                    thread.isDone
                      ? "text-[var(--badge-green-fg)] bg-[var(--badge-green-bg)]"
                      : "text-subtle-foreground hover:text-primary hover:bg-secondary"
                  )}
                >
                  <Check className="h-4 w-4" strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteInlineThread(thread.id);
                  }}
                  title="Hapus komentar"
                  aria-label="Hapus komentar"
                  className="egimu-press h-7 w-7 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:text-destructive hover:bg-secondary cursor-pointer transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                </button>
              </>
            ) : (
              thread.isDone && (
                <span className="text-[11px] font-medium text-[var(--badge-green-fg)]">
                  Selesai
                </span>
              )
            )}
          </div>
        </div>

        {/* Comment Body */}
        <p className="text-[13.5px] text-foreground/90 leading-[1.55]">
          {thread.content}
        </p>

        {/* Replies (flat hairline separation, no nested box) */}
        {thread.replies.length > 0 && (
          <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2.5">
            {thread.replies.map((r) => {
              const rMentor =
                r.authorRole === "MENTOR" || r.authorRole === "ADMIN";
              return (
                <div key={r.id} className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold text-foreground">
                      {r.authorName}
                    </span>
                    {rMentor && (
                      <span className="text-[10.5px] font-medium text-primary">
                        Mentor
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">
                    {r.content}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Minimal Pill Reply Input (no separate boxed button) */}
        {currentUser && !thread.isDone && (
          <div
            className="pt-1 relative flex items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              value={replyVal}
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
              className="w-full h-8 rounded-full bg-secondary/75 pl-3.5 pr-9 text-[12.5px] text-foreground placeholder:text-subtle-foreground border border-transparent focus:border-border focus:bg-background focus:outline-none transition-colors"
            />
            {hasReplyText && (
              <button
                type="button"
                onClick={() => handleAddReply(thread.id)}
                aria-label="Kirim balasan"
                className="egimu-press absolute right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground inline-flex items-center justify-center hover:bg-primary-hover cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full">
      {/* Minimalist Single-Canvas Editor */}
      <div className="space-y-3 w-full">
        {/* Mobile Top Comment Trigger (understated, no box-in-box) */}
        {showCommentRail && (
          <div className="flex md:hidden items-center justify-end">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="egimu-press inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/70 cursor-pointer transition-colors"
            >
              <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.7} />
              <span>
                Komentar
                {syncedComments.length > 0 ? ` (${syncedComments.length})` : ""}
              </span>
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
          onTouchEnd={handleCanvasTouchEnd}
          onClick={handleCanvasClick}
          className={cn(
            "relative egimu-editor",
            compact && "egimu-editor-compact",
            showCommentRail && "md:pr-12"
          )}
        >
          {/* Floating Minimal Comment Icon Button on Selection (Desktop Mentor Review) */}
          {isMentorReview && floatingSelection && !draftQuote && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={openDraftFromFloatingSelection}
              style={{
                top: floatingSelection.top,
                left: floatingSelection.left,
              }}
              title="Tambah komentar"
              aria-label="Tambah komentar"
              className="hidden md:inline-flex egimu-popover-enter origin-top egimu-press absolute z-30 h-8 w-8 rounded-full bg-background border border-border shadow-[var(--shadow-popover)] items-center justify-center text-foreground hover:text-primary hover:border-primary/40 cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4" strokeWidth={1.7} />
            </button>
          )}

          {/* Floating Right-Margin Comment Indicators (whisper-quiet, no heavy borders) */}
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
                    "hidden md:inline-flex egimu-press absolute right-0 z-20 h-7 min-w-7 px-1.5 rounded-full items-center justify-center gap-1 text-[11px] font-medium cursor-pointer transition-colors",
                    isOpen
                      ? "bg-secondary text-foreground"
                      : anchor.hasOrphaned
                        ? "text-[var(--badge-amber-fg)] hover:bg-[var(--badge-amber-bg)]"
                        : "text-subtle-foreground hover:text-foreground hover:bg-secondary/80"
                  )}
                >
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.65} />
                  {count > 1 && <span className="tabular-nums">{count}</span>}
                </button>
              );
            })}

          {/* Floating New Comment Popover (Mentor Review — single clean surface) */}
          {isMentorReview && draftQuote && (
            <form
              ref={draftFormRef}
              onSubmit={handleAddInlineComment}
              style={
                {
                  "--popover-top": `${draftQuote.top}px`,
                } as React.CSSProperties
              }
              className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 md:absolute md:inset-x-auto md:bottom-auto md:top-[var(--popover-top)] md:right-9 md:w-[300px] rounded-[var(--radius-lg)] bg-popover p-3.5 space-y-2.5 shadow-[var(--shadow-popover)] ring-1 ring-border/50 egimu-popover-enter origin-bottom md:origin-top-right"
            >
              <p className="text-[11.5px] text-subtle-foreground truncate border-l-2 border-primary/40 pl-2">
                &ldquo;{draftQuote.quote}&rdquo;
              </p>
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={2}
                placeholder="Tulis komentar..."
                aria-label="Tulis komentar"
                autoFocus
                className="w-full resize-none bg-transparent text-[16px] md:text-[13.5px] text-foreground placeholder:text-subtle-foreground focus:outline-none leading-relaxed"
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
                <Button
                  type="submit"
                  size="sm"
                  disabled={!draftText.trim()}
                  className="rounded-full px-3.5"
                >
                  Kirim
                </Button>
              </div>
            </form>
          )}

          {/* Floating Comment Popover (single clean surface, zero nested boxes) */}
          {showCommentRail && activePopover && popoverThreads.length > 0 && (
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Komentar"
              style={
                {
                  "--popover-top": `${activePopover.top}px`,
                } as React.CSSProperties
              }
              className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 max-h-[65dvh] overflow-y-auto overscroll-contain md:absolute md:inset-x-auto md:bottom-auto md:top-[var(--popover-top)] md:right-9 md:w-[310px] md:max-h-[420px] rounded-[var(--radius-lg)] bg-popover shadow-[var(--shadow-popover)] ring-1 ring-border/50 divide-y divide-[var(--border-subtle)] egimu-popover-enter origin-bottom md:origin-top-right"
            >
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                aria-label="Tutup komentar"
                className="md:hidden egimu-press absolute right-2.5 top-2.5 z-10 h-6 w-6 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.7} />
              </button>
              {popoverThreads.map((thread) => renderThreadItem(thread))}
            </div>
          )}

          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Mobile Bottom Selection Action Bar (iOS/Android — avoids native Copy/Look Up callout bar) */}
      {mounted &&
        isMentorReview &&
        floatingSelection &&
        !draftQuote &&
        createPortal(
          <div
            role="region"
            aria-label="Aksi teks terpilih"
            className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 md:hidden flex items-center justify-between gap-2.5 rounded-[var(--radius-lg)] bg-popover border border-border pl-3.5 pr-2 py-2 shadow-[var(--shadow-popover)] egimu-popover-enter origin-bottom"
          >
            <p className="text-[12.5px] text-muted-foreground truncate min-w-0 flex-1">
              &ldquo;{floatingSelection.quote}&rdquo;
            </p>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onPointerDown={(e) => {
                  e.preventDefault();
                  interactingActionBarRef.current = true;
                }}
                onClick={() => {
                  interactingActionBarRef.current = false;
                  openDraftFromFloatingSelection();
                }}
                className="h-9 rounded-full px-3.5"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" strokeWidth={1.8} />
                Komentar
              </Button>
              <button
                type="button"
                aria-label="Batal pilih teks"
                onPointerDown={(e) => {
                  e.preventDefault();
                  interactingActionBarRef.current = true;
                }}
                onClick={() => {
                  interactingActionBarRef.current = false;
                  setFloatingSelection(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="egimu-press h-9 w-9 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Desktop Mid-Right Viewport Edge FOB (portaled to body so it always pins to webpage right edge) */}
      {mounted &&
        showCommentRail &&
        !drawerOpen &&
        createPortal(
          <button
            type="button"
            onClick={() => {
              setActivePopover(null);
              setDrawerOpen(true);
            }}
            title="Buka panel komentar"
            aria-label="Buka panel komentar"
            className="hidden md:flex egimu-press fixed right-0 top-1/2 -translate-y-1/2 z-30 items-center gap-1.5 rounded-l-full border-y border-l border-border/80 bg-background/95 backdrop-blur-xs pl-2.5 pr-3 py-2 text-muted-foreground hover:text-foreground hover:bg-secondary/60 shadow-[var(--shadow-xs)] cursor-pointer transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.7} />
            <span className="text-[12px] font-medium tabular-nums">
              {openCommentCount > 0 ? openCommentCount : syncedComments.length}
            </span>
          </button>,
          document.body
        )}

      {/* Desktop Option B: Full-Height Docked Right Sidebar (portaled into AppShell #egimu-right-dock) */}
      {mounted &&
        showCommentRail &&
        drawerOpen &&
        (() => {
          const rightDockEl = document.getElementById("egimu-right-dock");
          const desktopPanel = (
            <aside
              aria-label="Daftar komentar dokumen"
              className="hidden md:flex sticky top-0 h-screen w-[340px] shrink-0 flex-col border-l border-border bg-sidebar egimu-drawer-right-enter"
            >
              <div className="flex h-12 shrink-0 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
                <h2 className="text-[13px] font-semibold text-foreground tracking-[-0.01em]">
                  Komentar ({syncedComments.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  title="Tutup panel komentar"
                  aria-label="Tutup panel komentar"
                  className="egimu-press h-6 w-6 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground cursor-pointer transition-colors"
                >
                  <ChevronsRight className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {syncedComments.length === 0 ? (
                  <p className="text-[13px] text-subtle-foreground px-4 py-6">
                    Belum ada komentar.
                  </p>
                ) : (
                  syncedComments.map((thread) =>
                    renderThreadItem(thread, { inDrawer: true })
                  )
                )}
              </div>
            </aside>
          );
          return rightDockEl ? createPortal(desktopPanel, rightDockEl) : null;
        })()}

      {/* Mobile Full-Height Right Slide-In Comments Drawer */}
      {mounted &&
        showCommentRail &&
        drawerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 md:hidden flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Daftar komentar dokumen"
          >
            <div
              className="egimu-backdrop-enter fixed inset-0 bg-foreground/15 backdrop-blur-[1px]"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="egimu-drawer-right-enter relative z-10 flex h-full w-[330px] max-w-[90vw] flex-col bg-background border-l border-border shadow-[var(--shadow-popover)]">
              <div className="flex min-h-12 shrink-0 items-center justify-between px-4 pt-[env(safe-area-inset-top,0px)] border-b border-[var(--border-subtle)]">
                <h2 className="text-[13.5px] font-semibold text-foreground">
                  Komentar ({syncedComments.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup panel komentar"
                  className="egimu-press h-9 w-9 -mr-1.5 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" strokeWidth={1.7} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-[var(--border-subtle)] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
                {syncedComments.length === 0 ? (
                  <p className="text-[13px] text-subtle-foreground px-4 py-6">
                    Belum ada komentar.
                  </p>
                ) : (
                  syncedComments.map((thread) =>
                    renderThreadItem(thread, { inDrawer: true })
                  )
                )}
              </div>
            </aside>
          </div>,
          document.body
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

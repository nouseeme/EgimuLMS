import type { JSONContent } from "@tiptap/react";

export type DocBlockType = "h2" | "p" | "bullet" | "callout";

export interface DocBlock {
  id: string;
  type: DocBlockType;
  text: string;
}

export interface InlineCommentReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: "ADMIN" | "MENTOR" | "MENTEE";
  content: string;
  createdAt: string;
}

export interface InlineCommentThread {
  id: string;
  blockId?: string;
  anchorFrom?: number;
  anchorTo?: number;
  originalQuote: string;
  authorId: string;
  authorName: string;
  authorRole: "ADMIN" | "MENTOR" | "MENTEE";
  content: string;
  isDone: boolean;
  doneBy?: string;
  isOrphaned: boolean;
  createdAt: string;
  replies: InlineCommentReply[];
}

/**
 * Converts either native Tiptap JSONContent OR legacy DocBlock[] OR plain text
 * into a clean Tiptap JSONContent document.
 */
export function toTiptapContent(raw: unknown): JSONContent {
  if (
    raw &&
    typeof raw === "object" &&
    !Array.isArray(raw) &&
    (raw as JSONContent).type === "doc"
  ) {
    return raw as JSONContent;
  }

  // Handle wrapped array `[tiptapDoc]` (stored in jsonb unknown[] column)
  if (
    Array.isArray(raw) &&
    raw.length === 1 &&
    raw[0] &&
    typeof raw[0] === "object" &&
    (raw[0] as JSONContent).type === "doc"
  ) {
    return raw[0] as JSONContent;
  }

  if (Array.isArray(raw) && raw.length > 0) {
    const content: JSONContent[] = [];
    let bulletBuffer: JSONContent[] = [];

    const flushBullets = () => {
      if (bulletBuffer.length > 0) {
        content.push({ type: "bulletList", content: bulletBuffer });
        bulletBuffer = [];
      }
    };

    for (const item of raw) {
      const obj = (item ?? {}) as Record<string, unknown>;
      const text = typeof obj.text === "string" ? obj.text : "";
      const type = obj.type;

      if (type === "bullet") {
        bulletBuffer.push({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: text ? [{ type: "text", text }] : [],
            },
          ],
        });
        continue;
      }

      flushBullets();

      if (type === "h2") {
        content.push({
          type: "heading",
          attrs: { level: 2 },
          content: text ? [{ type: "text", text }] : [],
        });
      } else if (type === "callout") {
        content.push({
          type: "blockquote",
          content: [
            {
              type: "paragraph",
              content: text ? [{ type: "text", text }] : [],
            },
          ],
        });
      } else {
        content.push({
          type: "paragraph",
          content: text ? [{ type: "text", text }] : [],
        });
      }
    }

    flushBullets();
    return { type: "doc", content };
  }

  if (typeof raw === "string" && raw.trim()) {
    return {
      type: "doc",
      content: raw.split(/\n{2,}/).map((p) => ({
        type: "paragraph",
        content: [{ type: "text", text: p.trim() }],
      })),
    };
  }

  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function extractPlainTextFromTiptap(doc: JSONContent): string {
  const parts: string[] = [];
  function walk(node: JSONContent) {
    if (node.text) parts.push(node.text);
    if (Array.isArray(node.content)) {
      for (const child of node.content) walk(child);
    }
  }
  walk(doc);
  return parts.join(" ");
}

export function normalizeInlineComments(raw: unknown): InlineCommentThread[] {
  if (!Array.isArray(raw)) return [];
  return raw as InlineCommentThread[];
}

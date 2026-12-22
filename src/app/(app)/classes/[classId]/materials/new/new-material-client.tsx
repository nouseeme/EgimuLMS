"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { JSONContent } from "@tiptap/react";
import { FileText, Link2, Video } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { TagInput } from "@/components/ui/tag-input";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import {
  createMaterialAction,
  linkSharedMaterialAction,
} from "../actions";

const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function NewMaterialClient({
  classId,
  sharedMaterials,
}: {
  classId: string;
  className: string;
  sharedMaterials: {
    id: string;
    title: string;
    type: "MATERI" | "VIDEO";
    tags: string[];
  }[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "link">("create");
  const [type, setType] = useState<"MATERI" | "VIDEO">("MATERI");
  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [contentDoc, setContentDoc] = useState<JSONContent>(EMPTY_DOC);
  const [tags, setTags] = useState<string[]>(["YTB"]);
  const [isShared, setIsShared] = useState(true);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createMaterialAction({
        classId,
        type,
        title,
        contentDoc,
        youtubeUrl,
        tags,
        isShared,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Materi berhasil dipublikasikan.");
      router.push(`/classes/${classId}/materials/${res.materialId}`);
      router.refresh();
    });
  }

  function handleLink(materialId: string) {
    startTransition(async () => {
      await linkSharedMaterialAction({ classId, materialId });
      toast.success("Ditautkan ke kelas.");
      router.push(`/classes/${classId}`);
      router.refresh();
    });
  }

  return (
    <div className="max-w-[740px] mx-auto px-6 py-8 space-y-6 egimu-panel-enter">
      <div className="flex items-center gap-2">
        <BackIconButton href={`/classes/${classId}`} />
        <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
          Tambah Materi / Video
        </h1>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-1 rounded-[var(--radius)] bg-secondary p-1">
        <button
          type="button"
          onClick={() => setMode("create")}
          className={cn(
            "egimu-press rounded-[var(--radius-sm)] py-1.5 text-[13px] font-medium cursor-pointer transition-colors",
            mode === "create"
              ? "bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Buat Baru
        </button>
        <button
          type="button"
          onClick={() => setMode("link")}
          className={cn(
            "egimu-press rounded-[var(--radius-sm)] py-1.5 text-[13px] font-medium cursor-pointer transition-colors",
            mode === "link"
              ? "bg-background text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Dari Resource Library ({sharedMaterials.length})
        </button>
      </div>

      {mode === "create" ? (
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: "MATERI", label: "Materi Bacaan", icon: FileText },
              { id: "VIDEO", label: "Video YouTube", icon: Video },
            ].map((item) => {
              const Icon = item.icon;
              const active = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id as "MATERI" | "VIDEO")}
                  className={cn(
                    "egimu-press flex items-center gap-2 rounded-[var(--radius)] border px-3 py-2.5 text-[13.5px] font-medium cursor-pointer transition-colors",
                    active
                      ? "border-primary bg-[var(--badge-blue-bg)]/60 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary/50"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <label className="block space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Judul
            </span>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul materi atau video..."
              required
            />
          </label>

          {type === "VIDEO" && (
            <label className="block space-y-1.5">
              <span className="block text-[12.5px] font-medium text-foreground">
                URL YouTube
              </span>
              <Input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                required
              />
            </label>
          )}

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Tag
            </span>
            <TagInput value={tags} onChange={setTags} />
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              {type === "VIDEO" ? "Catatan Video" : "Isi Materi"}
            </span>
            <div className="rounded-[var(--radius)] border border-border p-4 bg-background">
              <DocumentEngine
                mode="material-edit"
                initialContent={EMPTY_DOC}
                onChangeContent={setContentDoc}
                placeholder="Tulis isi materi, daftar poin, atau sisipkan tabel..."
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isShared}
              onChange={(e) => setIsShared(e.target.checked)}
              className="h-4 w-4 rounded-[3px] border-input accent-primary"
            />
            <span className="text-[13px] text-foreground">
              Tampilkan juga di Resource Library
            </span>
          </label>

          <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
            <Link href={`/classes/${classId}`}>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </Link>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Publikasikan"}
            </Button>
          </div>
        </form>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {sharedMaterials.map((m) => (
            <div
              key={m.id}
              className="py-3 flex items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone={m.type === "VIDEO" ? "purple" : "blue"}>
                    {m.type === "VIDEO" ? "Video" : "Materi"}
                  </Badge>
                  <span className="text-[13.5px] font-medium text-foreground truncate">
                    {m.title}
                  </span>
                </div>
                {m.tags.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {m.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[11px] text-subtle-foreground"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleLink(m.id)}
              >
                <Link2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                Tautkan
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

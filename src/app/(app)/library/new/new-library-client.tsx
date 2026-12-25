"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { JSONContent } from "@tiptap/react";
import { FileText, Video } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TagInput } from "@/components/ui/tag-input";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import { createPublicResourceAction } from "../actions";

const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function NewLibraryResourceClient() {
  const router = useRouter();
  const [type, setType] = useState<"MATERI" | "VIDEO">("MATERI");
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [urlTouched, setUrlTouched] = useState(false);
  const [contentDoc, setContentDoc] = useState<JSONContent>(EMPTY_DOC);
  const [tags, setTags] = useState<string[]>(["YTB"]);
  const [isPending, startTransition] = useTransition();

  const titleError =
    titleTouched && title.trim().length < 3
      ? "Judul minimal 3 karakter."
      : undefined;
  const urlError =
    type === "VIDEO" &&
    urlTouched &&
    !/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(
      youtubeUrl.trim()
    )
      ? "Masukkan URL YouTube yang valid (youtube.com atau youtu.be)."
      : undefined;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTitleTouched(true);
    if (type === "VIDEO") setUrlTouched(true);
    if (title.trim().length < 3) {
      toast.error("Judul minimal 3 karakter.");
      return;
    }
    if (
      type === "VIDEO" &&
      !/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\//i.test(
        youtubeUrl.trim()
      )
    ) {
      toast.error("Masukkan URL YouTube yang valid.");
      return;
    }
    startTransition(async () => {
      const res = await createPublicResourceAction({
        type,
        title,
        contentDoc,
        youtubeUrl,
        tags,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Resource ditambahkan ke Resource Library.");
      router.push(`/library/${res.materialId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[740px] mx-auto px-6 py-8 space-y-6 egimu-panel-enter"
    >
      <div className="flex items-center gap-2">
        <BackIconButton href="/library" label="Kembali ke Resource Library" />
        <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
          Tambah Resource Publik
        </h1>
      </div>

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
          onChange={(e) => {
            setTitle(e.target.value);
            setTitleTouched(true);
          }}
          placeholder="Judul materi atau video..."
          aria-invalid={Boolean(titleError)}
          className={titleError ? "border-destructive" : undefined}
          required
        />
        {titleError && (
          <span className="block text-[11.5px] text-destructive">
            {titleError}
          </span>
        )}
      </label>

      {type === "VIDEO" && (
        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            URL YouTube
          </span>
          <Input
            type="url"
            value={youtubeUrl}
            onChange={(e) => {
              setYoutubeUrl(e.target.value);
              setUrlTouched(true);
            }}
            placeholder="https://www.youtube.com/watch?v=..."
            aria-invalid={Boolean(urlError)}
            className={urlError ? "border-destructive" : undefined}
            required
          />
          {urlError && (
            <span className="block text-[11.5px] text-destructive">
              {urlError}
            </span>
          )}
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

      <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
        <Link
          href="/library"
          className={buttonVariants({ variant: "outline" })}
        >
          Batal
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : "Publikasikan"}
        </Button>
      </div>
    </form>
  );
}

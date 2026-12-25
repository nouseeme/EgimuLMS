"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { JSONContent } from "@tiptap/react";
import { ListChecks, PenLine, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import { createAssignmentAction } from "../actions";

const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

export function NewAssignmentClient({ classId }: { classId: string }) {
  const router = useRouter();
  const [type, setType] = useState<"WRITING" | "CHECKLIST">("WRITING");
  const [title, setTitle] = useState("");
  const [dueDateStr, setDueDateStr] = useState("");
  const [dueTimeStr, setDueTimeStr] = useState("23:59");
  const [instructionDoc, setInstructionDoc] = useState<JSONContent>(EMPTY_DOC);
  const [useTemplate, setUseTemplate] = useState(false);
  const [templateDoc, setTemplateDoc] = useState<JSONContent>(EMPTY_DOC);
  const [checklistTitles, setChecklistTitles] = useState<string[]>(["", ""]);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createAssignmentAction({
        classId,
        type,
        title,
        instructionDoc,
        templateDoc: type === "WRITING" && useTemplate ? templateDoc : null,
        checklistItems:
          type === "CHECKLIST"
            ? checklistTitles.map((t) => t.trim()).filter(Boolean)
            : [],
        dueDateIso: dueDateStr
          ? new Date(`${dueDateStr}T${dueTimeStr || "23:59"}:00`).toISOString()
          : null,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Tugas berhasil dibuat.");
      router.push(`/classes/${classId}/assignments/${res.assignmentId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[740px] mx-auto px-6 py-8 space-y-6 egimu-panel-enter"
    >
      <div className="flex items-center gap-2">
        <BackIconButton href={`/classes/${classId}`} />
        <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
          Buat Tugas Baru
        </h1>
      </div>

      {/* Type selector */}
      <div className="grid grid-cols-2 gap-2.5">
        {[
          { id: "WRITING", label: "Tugas Menulis", icon: PenLine },
          { id: "CHECKLIST", label: "Tugas Checklist", icon: ListChecks },
        ].map((item) => {
          const Icon = item.icon;
          const active = type === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setType(item.id as "WRITING" | "CHECKLIST")}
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

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <label className="sm:col-span-2 block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Judul Tugas
          </span>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Esai Motivasi, CV, atau Proposal Riset"
            required
          />
        </label>
        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Tanggal Deadline
          </span>
          <Input
            type="date"
            value={dueDateStr}
            onChange={(e) => setDueDateStr(e.target.value)}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Jam Deadline
          </span>
          <Input
            type="time"
            value={dueTimeStr}
            disabled={!dueDateStr}
            onChange={(e) => setDueTimeStr(e.target.value)}
          />
        </label>
      </div>

      {/* Flexible Rich-Text Instructions (supports paragraphs, lists, tables, quotes) */}
      <div className="space-y-1.5">
        <span className="block text-[12.5px] font-medium text-foreground">
          Instruksi Tugas
        </span>
        <div className="rounded-[var(--radius)] border border-border p-4 bg-background">
          <DocumentEngine
            mode="material-edit"
            initialContent={EMPTY_DOC}
            onChangeContent={setInstructionDoc}
            placeholder="Tulis panduan, rubrik, atau tabel format tugas..."
          />
        </div>
      </div>

      {type === "WRITING" ? (
        <div className="space-y-3 pt-2 border-t border-border">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={useTemplate}
              onChange={(e) => setUseTemplate(e.target.checked)}
              className="h-4 w-4 rounded-[3px] border-input accent-primary"
            />
            <span className="text-[13px] font-medium text-foreground">
              Sertakan template dokumen awal untuk mentee
            </span>
          </label>

          {useTemplate && (
            <div className="rounded-[var(--radius)] border border-border p-4 bg-secondary/20">
              <DocumentEngine
                mode="material-edit"
                initialContent={EMPTY_DOC}
                onChangeContent={setTemplateDoc}
                placeholder="Isi template yang otomatis disalin ke lembar kerja mentee..."
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-foreground">
              Item Checklist
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setChecklistTitles((prev) => [...prev, ""])}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Tambah Item
            </Button>
          </div>

          <div className="space-y-2">
            {checklistTitles.map((val, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <Input
                  value={val}
                  onChange={(e) =>
                    setChecklistTitles((prev) =>
                      prev.map((v, i) => (i === idx ? e.target.value : v))
                    )
                  }
                  placeholder={`Item ${idx + 1}...`}
                />
                {checklistTitles.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setChecklistTitles((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    aria-label="Hapus item"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
        <Link href={`/classes/${classId}`}>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Membuat..." : "Buat Tugas"}
        </Button>
      </div>
    </form>
  );
}

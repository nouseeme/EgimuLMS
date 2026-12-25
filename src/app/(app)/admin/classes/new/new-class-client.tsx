"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createClassAction } from "../../actions";
import type { ProgramType } from "@/db/schema";

export function NewClassClient({
  mentors,
  mentees,
}: {
  mentors: { id: string; name: string; email: string }[];
  mentees: { id: string; name: string; email: string }[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [program, setProgram] = useState<ProgramType>("YTB");
  const [description, setDescription] = useState("");
  const [mentorIds, setMentorIds] = useState<string[]>([]);
  const [menteeIds, setMenteeIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  const nameError =
    nameTouched && name.trim().length < 3
      ? "Nama kelas minimal 3 karakter."
      : undefined;

  function toggle(list: string[], setList: (v: string[]) => void, id: string) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNameTouched(true);
    if (name.trim().length < 3) {
      toast.error("Nama kelas minimal 3 karakter.");
      return;
    }
    startTransition(async () => {
      const res = await createClassAction({
        name,
        program,
        description,
        mentorIds,
        menteeIds,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Kelas baru berhasil dibuat.");
      router.push("/admin/classes");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[660px] mx-auto px-6 py-10 space-y-7 egimu-panel-enter"
    >
      <div className="flex items-center gap-2">
        <BackIconButton href="/admin/classes" />
        <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
          Buat Kelas Baru
        </h1>
      </div>

      <div className="space-y-4 pt-5 border-t border-border">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="sm:col-span-2 block space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Nama Kelas
            </span>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameTouched(true);
              }}
              placeholder="Contoh: YTB Batch 2026 — Grup C"
              aria-invalid={Boolean(nameError)}
              className={nameError ? "border-destructive" : undefined}
              required
            />
            {nameError && (
              <span className="block text-[11.5px] text-destructive">
                {nameError}
              </span>
            )}
          </label>
          <label className="block space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Program
            </span>
            <Select
              value={program}
              onChange={(e) => setProgram(e.target.value as ProgramType)}
            >
              <option value="YTB">YTB</option>
              <option value="TDV">TDV</option>
              <option value="GENERAL">Umum</option>
            </Select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Deskripsi Singkat
          </span>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Fokus kelas, jenjang target, atau catatan cohort..."
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-border">
        <div className="space-y-2">
          <span className="block text-[12.5px] font-medium text-foreground">
            Assign Mentor ({mentorIds.length})
          </span>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {mentors.map((m) => {
              const checked = mentorIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(mentorIds, setMentorIds, m.id)}
                  className="egimu-press w-full text-left flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-border px-2.5 py-2 hover:bg-secondary/60 cursor-pointer"
                >
                  <span
                    className={`h-4 w-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                      checked
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-input bg-background"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={2.2} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate">{m.name}</p>
                    <p className="text-[11px] text-subtle-foreground truncate">
                      {m.email}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-[12.5px] font-medium text-foreground">
            Assign Mentee ({menteeIds.length})
          </span>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {mentees.map((m) => {
              const checked = menteeIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(menteeIds, setMenteeIds, m.id)}
                  className="egimu-press w-full text-left flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-border px-2.5 py-2 hover:bg-secondary/60 cursor-pointer"
                >
                  <span
                    className={`h-4 w-4 rounded-[3px] border flex items-center justify-center shrink-0 ${
                      checked
                        ? "bg-primary border-primary text-primary-foreground"
                        : "border-input bg-background"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" strokeWidth={2.2} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium truncate">{m.name}</p>
                    <p className="text-[11px] text-subtle-foreground truncate">
                      {m.email}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-border flex items-center justify-end gap-2">
        <Link
          href="/admin/classes"
          className={buttonVariants({ variant: "outline" })}
        >
          Batal
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Membuat..." : "Buat Kelas"}
        </Button>
      </div>
    </form>
  );
}

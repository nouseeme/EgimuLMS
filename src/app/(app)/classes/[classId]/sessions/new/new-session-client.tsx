"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, Globe, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  formatLocalTimeRangeWithTz,
  getBrowserTimeZoneLabel,
  localDateTimeToUtcIso,
} from "@/lib/timezone";
import { createSessionAction } from "../actions";

export function NewSessionClient({
  classId,
  className,
}: {
  classId: string;
  className: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const todayStr = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }, []);

  const [title, setTitle] = useState("");
  const [dateStr, setDateStr] = useState(todayStr);
  const [startTimeStr, setStartTimeStr] = useState("19:00");
  const [meetLinks, setMeetLinks] = useState<string[]>(["", ""]);
  const [tzLabel, setTzLabel] = useState("WIB");

  useEffect(() => {
    setTzLabel(getBrowserTimeZoneLabel());
  }, []);

  const slotPreviews = useMemo(() => {
    if (!dateStr || !startTimeStr) return [];
    const baseUtc = new Date(localDateTimeToUtcIso(dateStr, startTimeStr));
    if (Number.isNaN(baseUtc.getTime())) return [];
    return meetLinks.map((_, idx) => {
      const start = new Date(baseUtc.getTime() + idx * 60 * 60 * 1000);
      const activeEnd = new Date(start.getTime() + 45 * 60 * 1000);
      const breakEnd = new Date(start.getTime() + 60 * 60 * 1000);
      return {
        hourIndex: idx + 1,
        activeRange: formatLocalTimeRangeWithTz(start, activeEnd),
        breakRange: formatLocalTimeRangeWithTz(activeEnd, breakEnd),
      };
    });
  }, [dateStr, startTimeStr, meetLinks]);

  function addHourBlock() {
    if (meetLinks.length >= 6) return;
    setMeetLinks((prev) => [...prev, ""]);
  }

  function removeHourBlock(idx: number) {
    if (meetLinks.length <= 1) return;
    setMeetLinks((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateMeetLink(idx: number, value: string) {
    setMeetLinks((prev) => prev.map((v, i) => (i === idx ? value : v)));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const firstSlotStartUtcIso = localDateTimeToUtcIso(dateStr, startTimeStr);

    startTransition(async () => {
      const res = await createSessionAction({
        classId,
        title,
        firstSlotStartUtcIso,
        meetLinks,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Sesi belajar baru berhasil dijadwalkan.");
      router.push(`/classes/${classId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-[660px] mx-auto px-6 py-10 space-y-7 egimu-panel-enter"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BackIconButton href={`/classes/${classId}`} />
          <h1 className="text-[26px] font-bold tracking-[-0.025em] leading-tight">
            Buat Sesi Belajar
          </h1>
        </div>
        <Badge tone="blue">
          <Globe className="h-3 w-3" strokeWidth={1.6} />
          {tzLabel}
        </Badge>
      </div>

      {/* Info Dasar */}
      <section className="space-y-4 pt-5 border-t border-border">
        <label className="block space-y-1.5">
          <span className="block text-[12.5px] font-medium text-foreground">
            Judul Sesi
          </span>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Sesi 3: Bedah Motivation Letter & Riset Profesor"
            required
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Tanggal Sesi ({tzLabel})
            </span>
            <Input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="block text-[12.5px] font-medium text-foreground">
              Waktu Mulai Sesi ({tzLabel})
            </span>
            <Input
              type="time"
              value={startTimeStr}
              onChange={(e) => setStartTimeStr(e.target.value)}
              required
            />
          </label>
        </div>
      </section>

      {/* Blok Jam & Link GMeet */}
      <section className="space-y-3 pt-5 border-t border-border">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
              Blok Jam & Link Google Meet ({meetLinks.length} Jam)
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addHourBlock}
            disabled={meetLinks.length >= 6}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
            Tambah Jam
          </Button>
        </div>

        <div className="space-y-2.5">
          {meetLinks.map((link, idx) => {
            const preview = slotPreviews[idx];
            return (
              <div
                key={idx}
                className="rounded-[var(--radius)] border border-border bg-secondary/35 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] font-semibold text-foreground">
                      Jam {idx + 1}
                    </span>
                    {preview && (
                      <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
                        <Clock className="h-3 w-3" strokeWidth={1.6} />
                        {preview.activeRange}
                        <span className="text-subtle-foreground">
                          (istirahat 15 menit)
                        </span>
                      </span>
                    )}
                  </div>
                  {meetLinks.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeHourBlock(idx)}
                      aria-label={`Hapus Jam ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Button>
                  )}
                </div>

                <Input
                  type="url"
                  value={link}
                  onChange={(e) => updateMeetLink(idx, e.target.value)}
                  placeholder={`https://meet.google.com/link-jam-${idx + 1}`}
                  className="bg-background"
                />
              </div>
            );
          })}
        </div>
      </section>

      <div className="pt-5 border-t border-border flex items-center justify-end gap-2">
        <Link href={`/classes/${classId}`}>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </Link>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menjadwalkan..." : "Simpan & Jadwalkan Sesi"}
        </Button>
      </div>
    </form>
  );
}

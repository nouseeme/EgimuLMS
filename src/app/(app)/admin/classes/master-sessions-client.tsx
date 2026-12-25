"use client";

import { useTransition } from "react";
import { Lock, LockOpen } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  adminChangeSessionMentorAction,
  adminToggleSessionLockAction,
} from "../actions";

export interface MasterSessionDTO {
  id: string;
  classId: string;
  className: string;
  title: string;
  mentorId: string;
  totalHours: number;
  status: "UPCOMING" | "COMPLETED";
}

export function MasterSessionsClient({
  sessions,
  mentors,
}: {
  sessions: MasterSessionDTO[];
  mentors: { id: string; name: string }[];
}) {
  const [isPending, startTransition] = useTransition();

  function handleChangeMentor(sessionId: string, mentorId: string) {
    startTransition(async () => {
      await adminChangeSessionMentorAction({ sessionId, mentorId });
      toast.success("Mentor pengajar sesi diperbarui.");
    });
  }

  function handleToggleLock(
    sessionId: string,
    currentStatus: "UPCOMING" | "COMPLETED"
  ) {
    const nextStatus = currentStatus === "COMPLETED" ? "UPCOMING" : "COMPLETED";
    startTransition(async () => {
      await adminToggleSessionLockAction({ sessionId, status: nextStatus });
      toast.success(
        nextStatus === "UPCOMING"
          ? "Kunci sesi dibuka (status kembali Mendatang)."
          : "Sesi ditandai Selesai & terkunci."
      );
    });
  }

  return (
    <>
      {/* Mobile stacked cards */}
      <div className="md:hidden space-y-2.5">
        {sessions.map((ses) => (
          <div
            key={ses.id}
            className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-foreground leading-snug">
                  {ses.title}
                </p>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  {ses.className} · {ses.totalHours} jam
                </p>
              </div>
              <Badge
                tone={ses.status === "COMPLETED" ? "green" : "blue"}
                className="shrink-0"
              >
                {ses.status === "COMPLETED" ? "Selesai" : "Mendatang"}
              </Badge>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex-1 min-w-0">
                <Select
                  value={ses.mentorId}
                  disabled={isPending}
                  onChange={(e) => handleChangeMentor(ses.id, e.target.value)}
                  className="h-9 text-[12.5px] py-0"
                  aria-label={`Mentor sesi ${ses.title}`}
                >
                  {mentors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleToggleLock(ses.id, ses.status)}
                className="h-9 shrink-0"
              >
                {ses.status === "COMPLETED" ? (
                  <>
                    <LockOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Buka Kunci
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Selesaikan
                  </>
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto border-y border-border">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
              <th className="py-2 pr-4 font-medium">Sesi</th>
              <th className="py-2 px-3 font-medium">Kelas</th>
              <th className="py-2 px-3 font-medium">Mentor Pengajar</th>
              <th className="py-2 px-3 font-medium">Durasi</th>
              <th className="py-2 px-3 font-medium">Status</th>
              <th className="py-2 pl-3 text-right font-medium">Kontrol Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sessions.map((ses) => (
              <tr
                key={ses.id}
                className="hover:bg-secondary/40 transition-colors"
              >
                <td className="py-2.5 pr-4 font-medium text-foreground">
                  {ses.title}
                </td>
                <td className="py-2.5 px-3 text-muted-foreground">
                  {ses.className}
                </td>
                <td className="py-2.5 px-3">
                  <Select
                    value={ses.mentorId}
                    disabled={isPending}
                    onChange={(e) => handleChangeMentor(ses.id, e.target.value)}
                    className="h-7 text-[12px] w-auto min-w-[165px] py-0"
                    aria-label={`Mentor sesi ${ses.title}`}
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </td>
                <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                  {ses.totalHours} jam
                </td>
                <td className="py-2.5 px-3">
                  <Badge tone={ses.status === "COMPLETED" ? "green" : "blue"}>
                    {ses.status === "COMPLETED" ? "Selesai" : "Mendatang"}
                  </Badge>
                </td>
                <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleToggleLock(ses.id, ses.status)}
                  >
                    {ses.status === "COMPLETED" ? (
                      <>
                        <LockOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Buka Kunci
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Selesaikan
                      </>
                    )}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

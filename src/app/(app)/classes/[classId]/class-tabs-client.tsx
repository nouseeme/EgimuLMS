"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  ListChecks,
  Lock,
  PenLine,
  Play,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { DeadlineBadge } from "@/components/ui/deadline-badge";
import { LocalTime } from "@/components/ui/local-time";
import { Select } from "@/components/ui/select";
import { getYouTubeThumbnail } from "@/lib/youtube";
import {
  completeSessionAction,
  saveBulkSlotAttendanceAction,
} from "./sessions/actions";
import type { AttendanceStatus, UserRole } from "@/db/schema";

export interface ClassSessionSlotDTO {
  id: string;
  hourIndex: number;
  startTimeUtc: string;
  endTimeUtc: string;
  breakEndUtc: string;
  meetLink: string;
  attendance: Record<string, AttendanceStatus>;
}

export interface ClassSessionDTO {
  id: string;
  title: string;
  mentorName: string;
  totalHours: number;
  status: "UPCOMING" | "COMPLETED";
  slots: ClassSessionSlotDTO[];
}

export interface ClassMenteeDTO {
  id: string;
  name: string;
  email: string;
  image: string | null;
  profile: {
    phone: string;
    educationLevel: string;
    schoolOrUniversity: string;
    major: string;
    graduationYear: number;
    gradeSource: string;
    lastGrade: string;
    targetScholarship: string;
    targetDegree: string;
    targetMajor: string;
    targetUniversity: string;
  } | null;
}

export interface ClassMaterialDTO {
  id: string;
  type: "MATERI" | "VIDEO";
  title: string;
  authorName: string;
  tags: string[];
  youtubeVideoId: string | null;
  isShared: boolean;
  isCompletedByMe: boolean;
  completedMenteeIds: string[];
}

export interface ClassAssignmentDTO {
  id: string;
  type: "WRITING" | "CHECKLIST";
  title: string;
  description: string;
  dueDateIso: string | null;
  isCompletedByMe: boolean;
  statusLabel: string;
  statusTone: "gray" | "blue" | "amber" | "green";
}

const ATTENDANCE_OPTIONS: {
  value: AttendanceStatus;
  label: string;
  tone: "green" | "amber" | "blue" | "red";
}[] = [
  { value: "PRESENT", label: "Hadir", tone: "green" },
  { value: "LATE", label: "Telat", tone: "amber" },
  { value: "EXCUSED", label: "Izin", tone: "blue" },
  { value: "ABSENT", label: "Alpha", tone: "red" },
];

export function ClassTabsClient({
  classId,
  userRole,
  currentUserId,
  sessions,
  materials,
  assignments,
  mentees,
}: {
  classId: string;
  userRole: UserRole;
  currentUserId: string;
  sessions: ClassSessionDTO[];
  materials: ClassMaterialDTO[];
  assignments: ClassAssignmentDTO[];
  mentees: ClassMenteeDTO[];
}) {
  const isStaff = userRole === "MENTOR" || userRole === "ADMIN";
  const textMaterials = materials.filter((m) => m.type === "MATERI");
  const videoMaterials = materials.filter((m) => m.type === "VIDEO");

  const [activeTab, setActiveTab] = useState<
    "sessions" | "materials" | "videos" | "assignments" | "mentees"
  >("sessions");

  const activeSessions = sessions.filter((s) => s.status !== "COMPLETED");
  const completedSessions = sessions.filter((s) => s.status === "COMPLETED");

  const defaultExpandedSession = activeSessions[0]?.id ?? "";

  const [showCompleted, setShowCompleted] = useState(false);
  const [openSessions, setOpenSessions] = useState<Record<string, boolean>>({
    ...(defaultExpandedSession ? { [defaultExpandedSession]: true } : {}),
  });
  const [openSlots, setOpenSlots] = useState<Record<string, boolean>>(() => {
    const firstSes = sessions.find((s) => s.id === defaultExpandedSession);
    const firstSlotId = firstSes?.slots[0]?.id;
    return firstSlotId ? { [firstSlotId]: true } : {};
  });
  const [openMentees, setOpenMentees] = useState<Record<string, boolean>>({});
  const [openMatProgressId, setOpenMatProgressId] = useState<string | null>(
    null
  );

  // Optimistic local attendance map for instant zero-lag toggling + 1s debounced bulk save
  const [localAttendance, setLocalAttendance] = useState<
    Record<string, Record<string, AttendanceStatus>>
  >(() => {
    const map: Record<string, Record<string, AttendanceStatus>> = {};
    for (const ses of sessions) {
      for (const slot of ses.slots) {
        map[slot.id] = { ...slot.attendance };
      }
    }
    return map;
  });

  const [slotSaveState, setSlotSaveState] = useState<
    Record<string, "idle" | "saving" | "saved">
  >({});
  const pendingChangesRef = useRef<
    Record<string, Record<string, AttendanceStatus>>
  >({});
  const slotTimersRef = useRef<Record<string, number>>({});

  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timers = slotTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  function scheduleBulkSave(slotId: string) {
    setSlotSaveState((prev) => ({ ...prev, [slotId]: "saving" }));
    if (slotTimersRef.current[slotId]) {
      window.clearTimeout(slotTimersRef.current[slotId]);
    }
    slotTimersRef.current[slotId] = window.setTimeout(async () => {
      const batch = pendingChangesRef.current[slotId];
      if (!batch || Object.keys(batch).length === 0) return;
      const entries = Object.entries(batch).map(([menteeId, status]) => ({
        menteeId,
        status,
      }));
      delete pendingChangesRef.current[slotId];

      try {
        await saveBulkSlotAttendanceAction({ classId, slotId, entries });
        setSlotSaveState((prev) => ({ ...prev, [slotId]: "saved" }));
      } catch {
        toast.error("Gagal menyimpan absensi.");
        setSlotSaveState((prev) => ({ ...prev, [slotId]: "idle" }));
      }
    }, 1000);
  }

  function handleInstantToggleAttendance(
    slotId: string,
    menteeId: string,
    status: AttendanceStatus
  ) {
    setLocalAttendance((prev) => ({
      ...prev,
      [slotId]: { ...(prev[slotId] ?? {}), [menteeId]: status },
    }));
    pendingChangesRef.current[slotId] = {
      ...(pendingChangesRef.current[slotId] ?? {}),
      [menteeId]: status,
    };
    scheduleBulkSave(slotId);
  }

  function handleInstantMarkAllPresent(slotId: string) {
    const nextSlotMap: Record<string, AttendanceStatus> = {
      ...(localAttendance[slotId] ?? {}),
    };
    const nextPending: Record<string, AttendanceStatus> = {
      ...(pendingChangesRef.current[slotId] ?? {}),
    };
    for (const m of mentees) {
      nextSlotMap[m.id] = "PRESENT";
      nextPending[m.id] = "PRESENT";
    }
    setLocalAttendance((prev) => ({ ...prev, [slotId]: nextSlotMap }));
    pendingChangesRef.current[slotId] = nextPending;
    scheduleBulkSave(slotId);
  }

  function handleCompleteSession(sessionId: string) {
    startTransition(async () => {
      await completeSessionAction({ classId, sessionId });
      toast.success("Sesi diselesaikan.");
    });
  }

  function renderSessionCard(ses: ClassSessionDTO) {
    const isOpen = Boolean(openSessions[ses.id]);
    const firstSlot = ses.slots[0];

    return (
      <div
        key={ses.id}
        className="rounded-[var(--radius)] border border-border bg-background overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 bg-secondary/35">
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() =>
              setOpenSessions((p) => ({ ...p, [ses.id]: !p[ses.id] }))
            }
            className="egimu-press flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
          >
            <span className="mt-0.5 text-muted-foreground shrink-0">
              <ChevronRight
                className={cn(
                  "h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)]",
                  isOpen && "rotate-90"
                )}
                strokeWidth={1.6}
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[14.5px] font-semibold text-foreground leading-snug">
                  {ses.title}
                </span>
                <Badge tone={ses.status === "COMPLETED" ? "green" : "blue"}>
                  {ses.status === "COMPLETED" ? (
                    <>
                      <Lock className="h-3 w-3" strokeWidth={1.6} />
                      Selesai
                    </>
                  ) : (
                    "Mendatang"
                  )}
                </Badge>
              </div>
              <div className="text-[12px] text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {firstSlot && (
                  <span className="whitespace-nowrap">
                    <LocalTime utcIso={firstSlot.startTimeUtc} mode="date" />
                  </span>
                )}
                <span aria-hidden="true" className="text-subtle-foreground/60">
                  ·
                </span>
                <span className="whitespace-nowrap">{ses.totalHours} Jam</span>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline text-subtle-foreground/60"
                >
                  ·
                </span>
                <span className="w-full sm:w-auto text-subtle-foreground sm:text-muted-foreground">
                  {ses.mentorName}
                </span>
              </div>
            </div>
          </button>

          {isStaff && ses.status === "UPCOMING" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => handleCompleteSession(ses.id)}
              className="w-full sm:w-auto justify-center h-9 sm:h-7 shrink-0"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={1.7} />
              Selesaikan Sesi
            </Button>
          )}
        </div>

        {isOpen && (
          <div className="divide-y divide-border border-t border-border">
            {ses.slots.map((slot) => {
              const slotOpen = Boolean(openSlots[slot.id]);
              const slotAtt = localAttendance[slot.id] ?? {};
              const presentCount = Object.values(slotAtt).filter(
                (st) => st === "PRESENT"
              ).length;
              const myStatus = slotAtt[currentUserId];
              const saveState = slotSaveState[slot.id] ?? "idle";

              return (
                <div key={slot.id} className="bg-background">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 sm:px-4 py-2.5 sm:pl-9 hover:bg-secondary/25 transition-colors">
                    <button
                      type="button"
                      aria-expanded={slotOpen}
                      onClick={() =>
                        setOpenSlots((p) => ({
                          ...p,
                          [slot.id]: !p[slot.id],
                        }))
                      }
                      className="egimu-press flex flex-wrap items-center gap-x-2 gap-y-1 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span className="text-subtle-foreground shrink-0">
                        <ChevronRight
                          className={cn(
                            "h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)]",
                            slotOpen && "rotate-90"
                          )}
                          strokeWidth={1.6}
                        />
                      </span>
                      <span className="text-[13px] font-medium text-foreground whitespace-nowrap">
                        Jam {slot.hourIndex}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground whitespace-nowrap">
                        <Clock className="h-3 w-3 shrink-0" strokeWidth={1.6} />
                        <LocalTime
                          utcIso={slot.startTimeUtc}
                          endUtcIso={slot.endTimeUtc}
                          mode="range"
                        />
                      </span>
                      {isStaff ? (
                        <span className="text-[11.5px] text-subtle-foreground whitespace-nowrap">
                          · {presentCount}/{mentees.length} hadir
                        </span>
                      ) : (
                        myStatus && (
                          <Badge
                            tone={
                              ATTENDANCE_OPTIONS.find(
                                (o) => o.value === myStatus
                              )?.tone ?? "gray"
                            }
                          >
                            {ATTENDANCE_OPTIONS.find(
                              (o) => o.value === myStatus
                            )?.label ?? myStatus}
                          </Badge>
                        )
                      )}
                    </button>

                    {slot.meetLink && ses.status === "UPCOMING" && (
                      <a
                        href={slot.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(
                          buttonVariants({
                            variant: "outline",
                            size: "sm",
                          }),
                          "w-full sm:w-auto justify-center h-9 sm:h-7 shrink-0"
                        )}
                      >
                        Gabung Google Meet · Jam {slot.hourIndex}
                        <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
                      </a>
                    )}
                  </div>

                  {slotOpen && (
                    <div className="border-t border-[var(--border-subtle)] bg-secondary/20 px-3.5 sm:px-4 py-3 sm:pl-14 space-y-2.5">
                      {isStaff ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <p className="text-[11.5px] font-medium text-subtle-foreground uppercase tracking-[0.04em]">
                                Absensi Jam {slot.hourIndex}
                              </p>
                              {saveState === "saving" && (
                                <span className="text-[11px] text-subtle-foreground">
                                  Menyimpan...
                                </span>
                              )}
                              {saveState === "saved" && (
                                <span className="text-[11px] text-[var(--badge-green-fg)]">
                                  ✓ Tersimpan
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleInstantMarkAllPresent(slot.id)
                              }
                              className="h-8 sm:h-7"
                            >
                              <CheckCheck
                                className="h-3.5 w-3.5"
                                strokeWidth={1.6}
                              />
                              Tandai Semua Hadir
                            </Button>
                          </div>

                          {mentees.length === 0 ? (
                            <p className="text-[12.5px] text-muted-foreground">
                              Belum ada mentee.
                            </p>
                          ) : (
                            <div className="divide-y divide-[var(--border-subtle)]">
                              {mentees.map((mentee) => {
                                const current = slotAtt[mentee.id];
                                const currentTone = ATTENDANCE_OPTIONS.find(
                                  (o) => o.value === current
                                )?.tone;
                                return (
                                  <div
                                    key={mentee.id}
                                    className="py-2 flex items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <Avatar
                                        name={mentee.name}
                                        image={mentee.image}
                                        size="xs"
                                      />
                                      <span className="text-[13.5px] sm:text-[13px] font-medium sm:font-normal text-foreground truncate">
                                        {mentee.name}
                                      </span>
                                    </div>

                                    {/* Mobile: Native radio dropdown (compact single row, zero wrapping) */}
                                    <div className="sm:hidden w-[124px] shrink-0">
                                      <Select
                                        value={current ?? ""}
                                        onChange={(e) => {
                                          const val = e.target
                                            .value as AttendanceStatus;
                                          if (val) {
                                            handleInstantToggleAttendance(
                                              slot.id,
                                              mentee.id,
                                              val
                                            );
                                          }
                                        }}
                                        aria-label={`Status kehadiran ${mentee.name}`}
                                        className={cn(
                                          "h-9 text-[12.5px] font-medium py-0",
                                          currentTone === "green" &&
                                            "bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border-[var(--badge-green-border)]",
                                          currentTone === "amber" &&
                                            "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)] border-[var(--badge-amber-border)]",
                                          currentTone === "blue" &&
                                            "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] border-[var(--badge-blue-border)]",
                                          currentTone === "red" &&
                                            "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)] border-[var(--badge-red-border)]"
                                        )}
                                      >
                                        <option value="" disabled>
                                          Pilih status
                                        </option>
                                        {ATTENDANCE_OPTIONS.map((opt) => (
                                          <option
                                            key={opt.value}
                                            value={opt.value}
                                          >
                                            {opt.label}
                                          </option>
                                        ))}
                                      </Select>
                                    </div>

                                    {/* Desktop: Instant 1-click pills */}
                                    <div className="hidden sm:flex items-center gap-1 shrink-0">
                                      {ATTENDANCE_OPTIONS.map((opt) => {
                                        const selected = current === opt.value;
                                        return (
                                          <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() =>
                                              handleInstantToggleAttendance(
                                                slot.id,
                                                mentee.id,
                                                opt.value
                                              )
                                            }
                                            className={cn(
                                              "egimu-press rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11.5px] font-medium text-center cursor-pointer transition-colors",
                                              selected
                                                ? opt.tone === "green"
                                                  ? "bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border-[var(--badge-green-border)]"
                                                  : opt.tone === "amber"
                                                    ? "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)] border-[var(--badge-amber-border)]"
                                                    : opt.tone === "blue"
                                                      ? "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] border-[var(--badge-blue-border)]"
                                                      : "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)] border-[var(--badge-red-border)]"
                                                : "bg-background text-muted-foreground border-border hover:bg-secondary"
                                            )}
                                          >
                                            {opt.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center justify-between text-[12.5px] text-muted-foreground">
                          <span>Kehadiran Jam {slot.hourIndex}</span>
                          <span className="font-medium text-foreground">
                            {myStatus
                              ? ATTENDANCE_OPTIONS.find(
                                  (o) => o.value === myStatus
                                )?.label
                              : "Belum dicatat"}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 5 Notion-style Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:border-b sm:border-border">
        <div className="relative min-w-0 flex-1 border-b border-border sm:border-b-0">
          <div
            role="tablist"
            aria-label="Navigasi ruang kelas"
            className="flex items-center gap-1 -mb-px overflow-x-auto no-scrollbar max-w-full pr-6 sm:pr-0"
          >
            {[
              { id: "sessions", label: `Sesi & Absensi (${sessions.length})` },
              { id: "materials", label: `Materi (${textMaterials.length})` },
              { id: "videos", label: `Video (${videoMaterials.length})` },
              { id: "assignments", label: `Tugas (${assignments.length})` },
              { id: "mentees", label: `Daftar Mentee (${mentees.length})` },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={cn(
                    "px-3 py-2.5 sm:py-2 text-[13.5px] border-b-2 transition-colors whitespace-nowrap cursor-pointer",
                    active
                      ? "border-foreground font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="sm:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-7 bg-gradient-to-l from-background to-transparent"
          />
        </div>

        {isStaff && activeTab === "sessions" && (
          <div className="sm:pb-2 shrink-0">
            <Link
              href={`/classes/${classId}/sessions/new`}
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "w-full sm:w-auto justify-center h-9 sm:h-7"
              )}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Buat Sesi
            </Link>
          </div>
        )}
        {isStaff && (activeTab === "materials" || activeTab === "videos") && (
          <div className="sm:pb-2 shrink-0">
            <Link
              href={`/classes/${classId}/materials/new`}
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "w-full sm:w-auto justify-center h-9 sm:h-7"
              )}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Tambah Materi / Video
            </Link>
          </div>
        )}
        {isStaff && activeTab === "assignments" && (
          <div className="sm:pb-2 shrink-0">
            <Link
              href={`/classes/${classId}/assignments/new`}
              className={cn(
                buttonVariants({ variant: "primary", size: "sm" }),
                "w-full sm:w-auto justify-center h-9 sm:h-7"
              )}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Buat Tugas
            </Link>
          </div>
        )}
      </div>

      {/* TAB 1: SESI & ABSENSI (Sesi -> Jam -> Absensi, instant debounced 1s save) */}
      {activeTab === "sessions" && (
        <div className="space-y-3">
          {sessions.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada sesi belajar.
            </div>
          ) : (
            <>
              {activeSessions.length === 0 ? (
                <p className="text-[13px] text-muted-foreground py-2">
                  Tidak ada sesi aktif saat ini.
                </p>
              ) : (
                activeSessions.map((ses) => renderSessionCard(ses))
              )}

              {completedSessions.length > 0 && (
                <div className="pt-2">
                  <button
                    type="button"
                    aria-expanded={showCompleted}
                    onClick={() => setShowCompleted((v) => !v)}
                    className="egimu-press inline-flex items-center gap-1.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                  >
                    <ChevronRight
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)]",
                        showCompleted && "rotate-90"
                      )}
                      strokeWidth={1.7}
                    />
                    <span>Sesi selesai ({completedSessions.length})</span>
                  </button>
                  {showCompleted && (
                    <div className="mt-2.5 space-y-3 opacity-85">
                      {completedSessions.map((ses) => renderSessionCard(ses))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: MATERI */}
      {activeTab === "materials" && (
        <div className="space-y-4">
          {textMaterials.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada materi bacaan.
            </div>
          ) : (
            <>
              {/* Progress Summary Bar */}
              {(() => {
                if (!isStaff) {
                  const doneCount = textMaterials.filter(
                    (m) => m.isCompletedByMe
                  ).length;
                  const pct = Math.round(
                    (doneCount / textMaterials.length) * 100
                  );
                  return (
                    <div className="flex items-center gap-3 text-[12px]">
                      <span className="text-subtle-foreground shrink-0">
                        Progres materi
                      </span>
                      <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--badge-green-fg)] transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-medium text-foreground tabular-nums shrink-0">
                        {doneCount}/{textMaterials.length} ({pct}%)
                      </span>
                      {pct >= 90 && (
                        <Badge tone="green">
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                          Selesai
                        </Badge>
                      )}
                    </div>
                  );
                }

                if (mentees.length > 0) {
                  const totalPossible = textMaterials.length * mentees.length;
                  const totalDone = textMaterials.reduce(
                    (acc, m) => acc + m.completedMenteeIds.length,
                    0
                  );
                  const avgPct = Math.round((totalDone / totalPossible) * 100);
                  return (
                    <div className="flex items-center gap-3 text-[12px]">
                      <span className="text-subtle-foreground shrink-0">
                        Rata-rata kelas
                      </span>
                      <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-[width] duration-300"
                          style={{ width: `${avgPct}%` }}
                        />
                      </div>
                      <span className="font-medium text-foreground tabular-nums shrink-0">
                        {avgPct}% · {mentees.length} mentee
                      </span>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="divide-y divide-border border-y border-border">
                {textMaterials.map((m) => {
                  const doneSet = new Set(m.completedMenteeIds);
                  const showBreakdown = isStaff && openMatProgressId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        !isStaff &&
                          m.isCompletedByMe &&
                          "border-l-2 border-l-[var(--badge-green-fg)] pl-2.5 -ml-2.5"
                      )}
                    >
                      <div className="flex items-center justify-between gap-3 py-3.5 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors">
                        <Link
                          href={`/classes/${classId}/materials/${m.id}`}
                          className="flex items-start gap-3 min-w-0 flex-1"
                        >
                          {!isStaff && m.isCompletedByMe ? (
                            <CheckCircle2
                              className="h-4 w-4 text-[var(--badge-green-fg)] mt-0.5 shrink-0"
                              strokeWidth={2}
                            />
                          ) : (
                            <FileText
                              className="h-4 w-4 text-subtle-foreground mt-0.5 shrink-0"
                              strokeWidth={1.6}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium text-foreground truncate">
                              {m.title}
                            </p>
                            <p className="text-[12px] text-subtle-foreground mt-0.5">
                              {m.authorName}
                              {!isStaff && m.isCompletedByMe && (
                                <span className="text-[var(--badge-green-fg)]">
                                  {" "}
                                  · Sudah dibaca
                                </span>
                              )}
                            </p>
                            {isStaff && mentees.length > 0 && (
                              <div className="mt-1.5 flex items-center gap-2 max-w-[200px]">
                                <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                                    style={{
                                      width: `${Math.round((m.completedMenteeIds.length / mentees.length) * 100)}%`,
                                    }}
                                  />
                                </div>
                                <span className="text-[10.5px] text-subtle-foreground tabular-nums">
                                  {Math.round(
                                    (m.completedMenteeIds.length /
                                      mentees.length) *
                                      100
                                  )}
                                  %
                                </span>
                              </div>
                            )}
                          </div>
                        </Link>

                        <div className="flex items-center gap-2 shrink-0">
                          {!isStaff && m.completedMenteeIds.length > 0 && (
                            <div
                              className="flex items-center gap-1.5"
                              title="Teman sekelas yang sudah membaca"
                            >
                              <div className="flex -space-x-1.5">
                                {mentees
                                  .filter((mt) => doneSet.has(mt.id))
                                  .slice(0, 3)
                                  .map((mt) => (
                                    <Avatar
                                      key={mt.id}
                                      name={mt.name}
                                      image={mt.image}
                                      size="xs"
                                      className="ring-2 ring-background"
                                    />
                                  ))}
                              </div>
                              <span className="text-[11.5px] text-subtle-foreground whitespace-nowrap">
                                {m.completedMenteeIds.length} selesai
                              </span>
                            </div>
                          )}
                          {isStaff && mentees.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMatProgressId(
                                  showBreakdown ? null : m.id
                                )
                              }
                              className="egimu-press inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-border bg-background px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                            >
                              <Users className="h-3 w-3" strokeWidth={1.6} />
                              {m.completedMenteeIds.length}/{mentees.length}
                            </button>
                          )}
                          {m.tags.map((t) => (
                            <Badge key={t} tone="gray" className="hidden sm:inline-flex">
                              #{t}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {showBreakdown && (
                        <div className="pb-3 pt-1 pl-7 pr-2">
                          <div className="rounded-[var(--radius)] border border-border bg-secondary/35 p-3 space-y-2 text-[12px]">
                            <p className="font-medium text-foreground">
                              Status baca mentee ({m.completedMenteeIds.length}/
                              {mentees.length})
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {mentees.map((mt) => {
                                const done = doneSet.has(mt.id);
                                return (
                                  <Badge
                                    key={mt.id}
                                    tone={done ? "green" : "gray"}
                                  >
                                    {done && (
                                      <Check
                                        className="h-3 w-3"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                    {mt.name}
                                  </Badge>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: VIDEO */}
      {activeTab === "videos" && (
        <div className="space-y-4">
          {videoMaterials.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada video atau rekaman.
            </div>
          ) : (
            <>
              {/* Video Progress Summary Bar */}
              {(() => {
                if (!isStaff) {
                  const doneCount = videoMaterials.filter(
                    (v) => v.isCompletedByMe
                  ).length;
                  const pct = Math.round(
                    (doneCount / videoMaterials.length) * 100
                  );
                  return (
                    <div className="flex items-center gap-3 text-[12px]">
                      <span className="text-subtle-foreground shrink-0">
                        Progres video
                      </span>
                      <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--badge-green-fg)] transition-[width] duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-medium text-foreground tabular-nums shrink-0">
                        {doneCount}/{videoMaterials.length} ({pct}%)
                      </span>
                      {pct >= 90 && (
                        <Badge tone="green">
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                          Selesai
                        </Badge>
                      )}
                    </div>
                  );
                }

                if (mentees.length > 0) {
                  const totalPossible = videoMaterials.length * mentees.length;
                  const totalDone = videoMaterials.reduce(
                    (acc, v) => acc + v.completedMenteeIds.length,
                    0
                  );
                  const avgPct = Math.round((totalDone / totalPossible) * 100);
                  return (
                    <div className="flex items-center gap-3 text-[12px]">
                      <span className="text-subtle-foreground shrink-0">
                        Rata-rata kelas
                      </span>
                      <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-[width] duration-300"
                          style={{ width: `${avgPct}%` }}
                        />
                      </div>
                      <span className="font-medium text-foreground tabular-nums shrink-0">
                        {avgPct}% · {mentees.length} mentee
                      </span>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {videoMaterials.map((v) => {
                  const doneSet = new Set(v.completedMenteeIds);
                  const showBreakdown = isStaff && openMatProgressId === v.id;
                  return (
                    <div
                      key={v.id}
                      className="rounded-[var(--radius)] border border-border overflow-hidden bg-background hover:border-foreground/20 transition-colors flex flex-col"
                    >
                      <Link
                        href={`/classes/${classId}/materials/${v.id}`}
                        className="group block flex-1"
                      >
                        <div className="relative aspect-video bg-secondary overflow-hidden">
                          {v.youtubeVideoId && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getYouTubeThumbnail(v.youtubeVideoId)}
                              alt={v.title}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <div className="absolute inset-0 bg-foreground/15 flex items-center justify-center group-hover:bg-foreground/25 transition-colors">
                            <span className="h-9 w-9 rounded-full bg-background/95 text-foreground flex items-center justify-center shadow-sm">
                              <Play className="h-4 w-4 fill-current ml-0.5" />
                            </span>
                          </div>
                          {!isStaff && v.isCompletedByMe && (
                            <>
                              <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border border-[var(--badge-green-border)] px-1.5 py-0.5 text-[11px] font-medium">
                                <Check className="h-3 w-3" strokeWidth={2.2} />
                                Ditonton
                              </span>
                              <div className="absolute bottom-0 inset-x-0 h-1 bg-[var(--badge-green-fg)]" />
                            </>
                          )}
                        </div>
                        <div className="p-3 space-y-1.5">
                          <p className="text-[13.5px] font-medium text-foreground line-clamp-2 leading-snug">
                            {v.title}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] text-subtle-foreground truncate">
                              {v.authorName}
                            </p>
                            {!isStaff && v.completedMenteeIds.length > 0 && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <div className="flex -space-x-1.5">
                                  {mentees
                                    .filter((mt) => doneSet.has(mt.id))
                                    .slice(0, 3)
                                    .map((mt) => (
                                      <Avatar
                                        key={mt.id}
                                        name={mt.name}
                                        image={mt.image}
                                        size="xs"
                                        className="ring-2 ring-background"
                                      />
                                    ))}
                                </div>
                                <span className="text-[11px] text-subtle-foreground">
                                  {v.completedMenteeIds.length} selesai
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>

                      {isStaff && mentees.length > 0 && (
                        <div className="px-3 pb-3 pt-1 border-t border-[var(--border-subtle)] space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMatProgressId(showBreakdown ? null : v.id)
                            }
                            className="w-full space-y-1.5 text-left cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-[11.5px] text-muted-foreground hover:text-foreground">
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3 w-3" strokeWidth={1.6} />
                                Ditonton {v.completedMenteeIds.length}/
                                {mentees.length} mentee
                              </span>
                              <ChevronDown
                                className={cn(
                                  "h-3.5 w-3.5 transition-transform",
                                  showBreakdown && "rotate-180"
                                )}
                              />
                            </div>
                            <div className="h-1 w-full rounded-full bg-border/80 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-[width] duration-300"
                                style={{
                                  width: `${Math.round((v.completedMenteeIds.length / mentees.length) * 100)}%`,
                                }}
                              />
                            </div>
                          </button>
                          {showBreakdown && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {mentees.map((mt) => {
                                const done = doneSet.has(mt.id);
                                return (
                                  <Badge
                                    key={mt.id}
                                    tone={done ? "green" : "gray"}
                                  >
                                    {done && (
                                      <Check
                                        className="h-2.5 w-2.5"
                                        strokeWidth={2.2}
                                      />
                                    )}
                                    {mt.name}
                                  </Badge>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: TUGAS — Status + Deadline */}
      {activeTab === "assignments" && (
        <div>
          {assignments.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada tugas.
            </div>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {assignments.map((asg) => {
                const Icon = asg.type === "WRITING" ? PenLine : ListChecks;
                return (
                  <Link
                    key={asg.id}
                    href={`/classes/${classId}/assignments/${asg.id}`}
                    className="flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon
                        className="h-4 w-4 text-subtle-foreground mt-0.5 shrink-0"
                        strokeWidth={1.6}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[14px] font-medium text-foreground truncate">
                          {asg.title}
                        </p>
                        {asg.dueDateIso && (
                          <DeadlineBadge
                            dueDateIso={asg.dueDateIso}
                            isCompleted={asg.isCompletedByMe}
                            compact
                          />
                        )}
                      </div>
                    </div>
                    <Badge tone={asg.statusTone}>{asg.statusLabel}</Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DAFTAR MENTEE — Accordion Profile Overview for Mentor/Admin */}
      {activeTab === "mentees" && (
        <div className="divide-y divide-border border-y border-border">
          {mentees.length === 0 ? (
            <p className="py-6 text-[13px] text-muted-foreground">
              Belum ada mentee.
            </p>
          ) : (
            mentees.map((m) => {
              const expanded = Boolean(openMentees[m.id]);

              if (!isStaff) {
                return (
                  <div key={m.id} className="py-3 flex items-center gap-3">
                    <Avatar name={m.name} image={m.image} size="sm" />
                    <p className="text-[13.5px] font-medium text-foreground">
                      {m.name}
                    </p>
                  </div>
                );
              }

              return (
                <div key={m.id}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() =>
                      setOpenMentees((p) => ({ ...p, [m.id]: !p[m.id] }))
                    }
                    className="egimu-press w-full py-3 px-2 -mx-2 rounded-[var(--radius-sm)] flex items-center justify-between gap-3 hover:bg-secondary/50 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={m.name} image={m.image} size="sm" />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-medium text-foreground truncate">
                          {m.name}
                        </p>
                        <p className="text-[12px] text-subtle-foreground truncate">
                          {m.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(textMaterials.length > 0 ||
                        videoMaterials.length > 0) && (
                        <span className="hidden md:inline-flex items-center gap-1 text-[11.5px] text-subtle-foreground tabular-nums">
                          {textMaterials.length > 0 &&
                            `Materi ${textMaterials.filter((tm) => tm.completedMenteeIds.includes(m.id)).length}/${textMaterials.length}`}
                          {textMaterials.length > 0 &&
                            videoMaterials.length > 0 &&
                            " · "}
                          {videoMaterials.length > 0 &&
                            `Video ${videoMaterials.filter((vm) => vm.completedMenteeIds.includes(m.id)).length}/${videoMaterials.length}`}
                        </span>
                      )}
                      {m.profile && (
                        <Badge
                          tone={
                            m.profile.targetScholarship === "YTB"
                              ? "blue"
                              : "green"
                          }
                        >
                          {m.profile.targetScholarship} ·{" "}
                          {m.profile.targetDegree}
                        </Badge>
                      )}
                      <ChevronRight
                        className={cn(
                          "h-4 w-4 text-subtle-foreground transition-transform duration-150 ease-[var(--ease-out)]",
                          expanded && "rotate-90"
                        )}
                      />
                    </div>
                  </button>

                  {expanded && (
                    <div className="pb-4 pt-1 pl-11 pr-2">
                      {m.profile ? (
                        <div className="rounded-[var(--radius)] bg-secondary/40 border border-border p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px]">
                          <div>
                            <p className="text-subtle-foreground text-[11.5px]">
                              Pendidikan Terakhir
                            </p>
                            <p className="font-medium text-foreground mt-0.5">
                              {m.profile.educationLevel} ·{" "}
                              {m.profile.schoolOrUniversity}
                            </p>
                            <p className="text-muted-foreground">
                              {m.profile.major} ({m.profile.graduationYear})
                            </p>
                          </div>
                          <div>
                            <p className="text-subtle-foreground text-[11.5px]">
                              Nilai ({m.profile.gradeSource}) & Kontak
                            </p>
                            <p className="font-medium text-foreground mt-0.5">
                              {m.profile.lastGrade}
                            </p>
                            <p className="text-muted-foreground">
                              {m.profile.phone}
                            </p>
                          </div>
                          <div>
                            <p className="text-subtle-foreground text-[11.5px]">
                              Target Beasiswa Turki
                            </p>
                            <p className="font-medium text-foreground mt-0.5">
                              {m.profile.targetMajor}
                            </p>
                            <p className="text-muted-foreground">
                              {m.profile.targetUniversity}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[12.5px] text-subtle-foreground">
                          Mentee belum melengkapi profilnya.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  CheckCheck,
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
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { LocalTime } from "@/components/ui/local-time";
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
}

export interface ClassAssignmentDTO {
  id: string;
  type: "WRITING" | "CHECKLIST";
  title: string;
  description: string;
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

  const defaultExpandedSession =
    sessions.find((s) => s.status === "UPCOMING")?.id ?? sessions[0]?.id ?? "";

  const [openSessions, setOpenSessions] = useState<Record<string, boolean>>({
    [defaultExpandedSession]: true,
  });
  const [openSlots, setOpenSlots] = useState<Record<string, boolean>>(() => {
    const firstSes = sessions.find((s) => s.id === defaultExpandedSession);
    const firstSlotId = firstSes?.slots[0]?.id;
    return firstSlotId ? { [firstSlotId]: true } : {};
  });
  const [openMentees, setOpenMentees] = useState<Record<string, boolean>>({});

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

  return (
    <div className="space-y-6">
      {/* 5 Notion-style Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-border">
        <div
          role="tablist"
          aria-label="Navigasi ruang kelas"
          className="flex items-center gap-1 -mb-px overflow-x-auto no-scrollbar max-w-full"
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
                  "px-3 py-2 text-[13.5px] border-b-2 transition-colors whitespace-nowrap cursor-pointer",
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

        {isStaff && activeTab === "sessions" && (
          <div className="pb-2">
            <Link
              href={`/classes/${classId}/sessions/new`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Buat Sesi
            </Link>
          </div>
        )}
        {isStaff && (activeTab === "materials" || activeTab === "videos") && (
          <div className="pb-2">
            <Link
              href={`/classes/${classId}/materials/new`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Tambah Materi / Video
            </Link>
          </div>
        )}
        {isStaff && activeTab === "assignments" && (
          <div className="pb-2">
            <Link
              href={`/classes/${classId}/assignments/new`}
              className={buttonVariants({ variant: "primary", size: "sm" })}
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
            sessions.map((ses) => {
              const isOpen = Boolean(openSessions[ses.id]);
              const firstSlot = ses.slots[0];

              return (
                <div
                  key={ses.id}
                  className="rounded-[var(--radius)] border border-border bg-background overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-secondary/35">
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
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[14.5px] font-semibold text-foreground">
                            {ses.title}
                          </span>
                          <Badge
                            tone={ses.status === "COMPLETED" ? "green" : "blue"}
                          >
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
                        <p className="text-[12px] text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                          {firstSlot && (
                            <LocalTime
                              utcIso={firstSlot.startTimeUtc}
                              mode="date"
                            />
                          )}
                          <span>·</span>
                          <span>{ses.mentorName}</span>
                          <span>·</span>
                          <span>{ses.totalHours} Jam</span>
                        </p>
                      </div>
                    </button>

                    {isStaff && ses.status === "UPCOMING" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleCompleteSession(ses.id)}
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
                                  <Clock
                                    className="h-3 w-3 shrink-0"
                                    strokeWidth={1.6}
                                  />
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
                                    "self-start sm:self-auto shrink-0 ml-5 sm:ml-0"
                                  )}
                                >
                                  Gabung Google Meet · Jam {slot.hourIndex}
                                  <ExternalLink
                                    className="h-3 w-3"
                                    strokeWidth={1.6}
                                  />
                                </a>
                              )}
                            </div>

                            {slotOpen && (
                              <div className="border-t border-[var(--border-subtle)] bg-secondary/20 px-3.5 sm:px-4 py-3 sm:pl-14 space-y-2.5">
                                {isStaff ? (
                                  <>
                                    <div className="flex items-center justify-between gap-2">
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
                                          return (
                                            <div
                                              key={mentee.id}
                                              className="py-2 flex flex-wrap items-center justify-between gap-2"
                                            >
                                              <div className="flex items-center gap-2 min-w-0">
                                                <Avatar
                                                  name={mentee.name}
                                                  image={mentee.image}
                                                  size="xs"
                                                />
                                                <span className="text-[13px] text-foreground truncate">
                                                  {mentee.name}
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-1">
                                                {ATTENDANCE_OPTIONS.map(
                                                  (opt) => {
                                                    const selected =
                                                      current === opt.value;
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
                                                          "egimu-press rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11.5px] font-medium cursor-pointer transition-colors",
                                                          selected
                                                            ? opt.tone ===
                                                              "green"
                                                              ? "bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border-[var(--badge-green-border)]"
                                                              : opt.tone ===
                                                                  "amber"
                                                                ? "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)] border-[var(--badge-amber-border)]"
                                                                : opt.tone ===
                                                                    "blue"
                                                                  ? "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] border-[var(--badge-blue-border)]"
                                                                  : "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)] border-[var(--badge-red-border)]"
                                                            : "bg-background text-muted-foreground border-border hover:bg-secondary"
                                                        )}
                                                      >
                                                        {opt.label}
                                                      </button>
                                                    );
                                                  }
                                                )}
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
            })
          )}
        </div>
      )}

      {/* TAB 2: MATERI */}
      {activeTab === "materials" && (
        <div>
          {textMaterials.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada materi bacaan.
            </div>
          ) : (
            <div className="divide-y divide-border border-y border-border">
              {textMaterials.map((m) => (
                <Link
                  key={m.id}
                  href={`/classes/${classId}/materials/${m.id}`}
                  className="flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <FileText
                      className="h-4 w-4 text-subtle-foreground mt-0.5 shrink-0"
                      strokeWidth={1.6}
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-foreground truncate">
                        {m.title}
                      </p>
                      <p className="text-[12px] text-subtle-foreground mt-0.5">
                        {m.authorName}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {m.tags.map((t) => (
                      <Badge key={t} tone="gray">
                        #{t}
                      </Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VIDEO */}
      {activeTab === "videos" && (
        <div>
          {videoMaterials.length === 0 ? (
            <div className="rounded-[var(--radius)] border border-border px-5 py-10 text-center text-[13.5px] text-muted-foreground">
              Belum ada video atau rekaman.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {videoMaterials.map((v) => (
                <Link
                  key={v.id}
                  href={`/classes/${classId}/materials/${v.id}`}
                  className="group rounded-[var(--radius)] border border-border overflow-hidden bg-background hover:border-foreground/20 transition-colors"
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
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-[13.5px] font-medium text-foreground line-clamp-2 leading-snug">
                      {v.title}
                    </p>
                    <p className="text-[12px] text-subtle-foreground">
                      {v.authorName}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TUGAS — Minimal status labels only */}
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
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className="h-4 w-4 text-subtle-foreground shrink-0"
                        strokeWidth={1.6}
                      />
                      <p className="text-[14px] font-medium text-foreground truncate">
                        {asg.title}
                      </p>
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

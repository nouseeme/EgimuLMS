"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocalTime } from "@/components/ui/local-time";
import { SyncCalendarPopover } from "@/components/calendar/sync-calendar-modal";
import {
  addPersonalTaskAction,
  deletePersonalTaskAction,
  togglePersonalTaskAction,
} from "@/app/(app)/calendar/actions";

export interface CalendarEventDTO {
  id: string;
  title: string;
  subtitle: string;
  startTimeUtc: string;
  endTimeUtc: string;
  meetLink?: string;
  href: string;
  kind: "SESSION" | "TASK";
  status?: "UPCOMING" | "COMPLETED";
}

export interface PersonalTaskDTO {
  id: string;
  title: string;
  dueDateUtc: string | null;
  isCompleted: boolean;
}

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function UnifiedCalendar({
  events,
  variant = "full",
  icsUrl,
  showPersonalTasks = false,
  personalTasks = [],
}: {
  events: CalendarEventDTO[];
  variant?: "full" | "compact";
  icsUrl?: string;
  showPersonalTasks?: boolean;
  personalTasks?: PersonalTaskDTO[];
}) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  });
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [isPending, startTransition] = useTransition();

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric",
      }).format(cursor),
    [cursor]
  );

  const days = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { date: Date; inMonth: boolean; key: string }[] = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      cells.push({
        date: d,
        inMonth: false,
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
      });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum++) {
      const d = new Date(year, month, dNum);
      cells.push({
        date: d,
        inMonth: true,
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - startWeekday - daysInMonth + 1;
      const d = new Date(year, month + 1, nextIdx);
      cells.push({
        date: d,
        inMonth: false,
        key: `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`,
      });
    }
    return cells;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventDTO[]>();
    for (const ev of events) {
      const d = new Date(ev.startTimeUtc);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const todayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  }, []);

  const selectedEvents = eventsByDay.get(selectedDayKey) ?? [];

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    const title = newTaskTitle.trim();
    setNewTaskTitle("");
    startTransition(async () => {
      await addPersonalTaskAction(title);
    });
  }

  if (variant === "compact") {
    const upcoming = [...events]
      .sort(
        (a, b) =>
          new Date(a.startTimeUtc).getTime() -
          new Date(b.startTimeUtc).getTime()
      )
      .slice(0, 4);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] flex items-center gap-2">
            <CalendarIcon
              className="h-4 w-4 text-subtle-foreground"
              strokeWidth={1.6}
            />
            Jadwal Terdekat
          </h2>
          <Link
            href="/calendar"
            className="text-[12.5px] text-primary hover:underline"
          >
            Kalender penuh
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="text-[13px] text-muted-foreground py-4 border-t border-border">
            Belum ada jadwal sesi mendatang.
          </p>
        ) : (
          <div className="divide-y divide-border border-t border-border">
            {upcoming.map((ev) => (
              <Link
                key={ev.id}
                href={ev.href}
                className="block py-2.5 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/50 transition-colors"
              >
                <p className="text-[13px] font-medium text-foreground truncate">
                  {ev.title}
                </p>
                <p className="text-[12px] text-muted-foreground mt-0.5">
                  <LocalTime
                    utcIso={ev.startTimeUtc}
                    endUtcIso={ev.endTimeUtc}
                    mode="date"
                  />{" "}
                  ·{" "}
                  <LocalTime
                    utcIso={ev.startTimeUtc}
                    endUtcIso={ev.endTimeUtc}
                    mode="range"
                  />
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  const selectedDayLabel = useMemo(() => {
    const [y, m, d] = selectedDayKey.split("-").map(Number);
    if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) return "Agenda";
    const dateObj = new Date(y, m, d);
    const formatted = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: selectedDayKey === todayKey ? undefined : "numeric",
    }).format(dateObj);
    return selectedDayKey === todayKey ? `Hari Ini · ${formatted}` : formatted;
  }, [selectedDayKey, todayKey]);

  return (
    <div className="space-y-6">
      {/* Header + Sync Popover */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Kalender
        </h1>

        {icsUrl && <SyncCalendarPopover icsUrl={icsUrl} />}
      </div>

      {/* Main layout: Month Grid + Selected Day Agenda & Personal Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="lg:col-span-2 space-y-3">
          {/* Month controls */}
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDayKey(todayKey);
                }}
              >
                Hari Ini
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setCursor(
                    (c) => new Date(c.getFullYear(), c.getMonth() - 1, 1)
                  )
                }
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.6} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  setCursor(
                    (c) => new Date(c.getFullYear(), c.getMonth() + 1, 1)
                  )
                }
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.6} />
              </Button>
            </div>
          </div>

          {/* Notion-like Month Grid */}
          <div className="rounded-[var(--radius)] border border-border overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/40 text-center text-[11.5px] font-medium text-subtle-foreground">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-2">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-border">
              {days.map((cell) => {
                const dayEvents = eventsByDay.get(cell.key) ?? [];
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === selectedDayKey;

                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDayKey(cell.key)}
                    className={cn(
                      "egimu-press min-h-[56px] sm:min-h-[82px] p-1 sm:p-1.5 text-left align-top transition-colors cursor-pointer flex flex-col gap-1",
                      !cell.inMonth && "bg-secondary/20 text-subtle-foreground",
                      isSelected && "bg-[var(--badge-blue-bg)]/60"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-5 w-5 items-center justify-center rounded-full text-[11.5px] font-medium",
                        isToday
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground"
                      )}
                    >
                      {cell.date.getDate()}
                    </span>

                    {/* Mobile compact dot indicator */}
                    {dayEvents.length > 0 && (
                      <div className="flex sm:hidden items-center gap-0.5 pl-0.5 pt-0.5">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className="h-1.5 w-1.5 rounded-full bg-primary"
                          />
                        ))}
                      </div>
                    )}

                    {/* Desktop/tablet readable event pills */}
                    <div className="hidden sm:block space-y-0.5 w-full">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="truncate rounded-[3px] bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] px-1 py-0.5 text-[10.5px] font-medium"
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[10px] text-subtle-foreground pl-1">
                          +{dayEvents.length - 2} lagi
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right column: Selected Day Agenda + Mentor Personal Tasks */}
        <aside className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] capitalize">
              {selectedDayLabel}
            </h2>

            {selectedEvents.length === 0 ? (
              <p className="text-[13px] text-muted-foreground py-4 border-t border-border">
                Tidak ada sesi pada tanggal ini.
              </p>
            ) : (
              <div className="divide-y divide-border border-y border-border">
                {selectedEvents.map((ev) => (
                  <div key={ev.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={ev.status === "COMPLETED" ? "green" : "blue"}
                      >
                        <LocalTime
                          utcIso={ev.startTimeUtc}
                          endUtcIso={ev.endTimeUtc}
                          mode="range"
                        />
                      </Badge>
                    </div>
                    <Link
                      href={ev.href}
                      className="block text-[13.5px] font-medium text-foreground hover:text-primary transition-colors"
                    >
                      {ev.title}
                    </Link>
                    <p className="text-[12px] text-muted-foreground">
                      {ev.subtitle}
                    </p>
                    {ev.meetLink && ev.status !== "COMPLETED" && (
                      <a
                        href={ev.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline pt-0.5"
                      >
                        Gabung Google Meet
                        <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {showPersonalTasks && (
            <section className="space-y-3 pt-4 border-t border-border">
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                Catatan Tugas Pribadi
              </h2>
              <form onSubmit={handleAddTask} className="flex gap-1.5">
                <Input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Tambah pengingat mentor..."
                  aria-label="Tambah pengingat mentor"
                  className="h-8 text-[12.5px]"
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  aria-label="Tambah catatan tugas"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                </Button>
              </form>

              <div className="space-y-1">
                {personalTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 py-1.5 group"
                  >
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await togglePersonalTaskAction(t.id, !t.isCompleted);
                        })
                      }
                      className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span
                        className={cn(
                          "h-4 w-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors",
                          t.isCompleted
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-input bg-background"
                        )}
                      >
                        {t.isCompleted && (
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                        )}
                      </span>
                      <span
                        className={cn(
                          "text-[13px] truncate",
                          t.isCompleted
                            ? "line-through text-subtle-foreground"
                            : "text-foreground"
                        )}
                      >
                        {t.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await deletePersonalTaskAction(t.id);
                        })
                      }
                      aria-label="Hapus catatan"
                      className="egimu-press h-7 w-7 -mr-1 rounded-[var(--radius-sm)] inline-flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 text-subtle-foreground hover:text-destructive hover:bg-secondary/70 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

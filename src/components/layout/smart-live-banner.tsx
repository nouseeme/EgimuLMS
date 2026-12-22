"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Coffee, ExternalLink, Radio } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatLocalTimeRangeWithTz,
  isSameLocalDay,
} from "@/lib/timezone";

export interface LiveSlotItem {
  slotId: string;
  sessionId: string;
  classId: string;
  className: string;
  sessionTitle: string;
  hourIndex: number;
  startTimeUtc: string;
  endTimeUtc: string;
  breakEndUtc: string;
  meetLink: string;
}

export function SmartLiveBanner({ slots }: { slots: LiveSlotItem[] }) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (nowMs === null || slots.length === 0) return null;

  const nowDate = new Date(nowMs);
  const sorted = [...slots].sort(
    (a, b) =>
      new Date(a.startTimeUtc).getTime() - new Date(b.startTimeUtc).getTime()
  );

  // 1. Check if any slot is LIVE right now
  const liveSlot = sorted.find((s) => {
    const start = new Date(s.startTimeUtc).getTime();
    const end = new Date(s.endTimeUtc).getTime();
    return nowMs >= start && nowMs <= end;
  });

  if (liveSlot) {
    return (
      <section className="rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 egimu-panel-enter">
        <div className="flex items-start gap-3 min-w-0">
          <Radio
            className="h-4 w-4 text-primary mt-0.5 shrink-0"
            strokeWidth={1.8}
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="blue">LIVE · Jam {liveSlot.hourIndex}</Badge>
              <span className="text-[12px] text-muted-foreground">
                {formatLocalTimeRangeWithTz(
                  liveSlot.startTimeUtc,
                  liveSlot.endTimeUtc
                )}
              </span>
            </div>
            <p className="text-[14px] font-semibold text-foreground truncate">
              {liveSlot.sessionTitle}
            </p>
            <p className="text-[12.5px] text-muted-foreground truncate">
              {liveSlot.className}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {liveSlot.meetLink && (
            <a
              href={liveSlot.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Gabung Google Meet · Jam {liveSlot.hourIndex}
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
            </a>
          )}
        </div>
      </section>
    );
  }

  // 2. Check if currently in a 15-minute break between Jam N and Jam N+1
  const breakSlot = sorted.find((s) => {
    const end = new Date(s.endTimeUtc).getTime();
    const breakEnd = new Date(s.breakEndUtc).getTime();
    return nowMs > end && nowMs <= breakEnd;
  });

  if (breakSlot) {
    const nextSlot = sorted.find(
      (s) =>
        s.sessionId === breakSlot.sessionId &&
        s.hourIndex === breakSlot.hourIndex + 1
    );
    return (
      <section className="rounded-[var(--radius)] border border-[var(--badge-amber-border)] bg-[var(--badge-amber-bg)] px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 egimu-panel-enter">
        <div className="flex items-start gap-3 min-w-0">
          <Coffee
            className="h-4 w-4 text-[var(--badge-amber-fg)] mt-0.5 shrink-0"
            strokeWidth={1.7}
          />
          <div className="min-w-0 space-y-0.5">
            <Badge tone="amber">Istirahat 15 Menit</Badge>
            <p className="text-[14px] font-semibold text-foreground">
              {breakSlot.sessionTitle}
            </p>
            <p className="text-[12.5px] text-muted-foreground">
              {nextSlot
                ? `Persiapan pindah ke link Google Meet Jam ${nextSlot.hourIndex} (${formatLocalTimeRangeWithTz(nextSlot.startTimeUtc, nextSlot.endTimeUtc)}).`
                : "Sesi akan segera selesai."}
            </p>
          </div>
        </div>

        {nextSlot?.meetLink && (
          <a
            href={nextSlot.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            Siapkan Link Jam {nextSlot.hourIndex}
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
          </a>
        )}
      </section>
    );
  }

  // 3. Check if there is an upcoming slot later TODAY (in user's local day)
  const upcomingToday = sorted.find((s) => {
    const start = new Date(s.startTimeUtc);
    return start.getTime() > nowMs && isSameLocalDay(start, nowDate);
  });

  if (!upcomingToday) return null;

  return (
    <section className="rounded-[var(--radius)] border border-border bg-secondary/50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 egimu-panel-enter">
      <div className="flex items-start gap-3 min-w-0">
        <Clock
          className="h-4 w-4 text-primary mt-0.5 shrink-0"
          strokeWidth={1.7}
        />
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="blue">Hari Ini · Jam {upcomingToday.hourIndex}</Badge>
            <span className="text-[12px] font-medium text-foreground">
              {formatLocalTimeRangeWithTz(
                upcomingToday.startTimeUtc,
                upcomingToday.endTimeUtc
              )}
            </span>
          </div>
          <p className="text-[14px] font-semibold text-foreground truncate">
            {upcomingToday.sessionTitle}
          </p>
          <p className="text-[12.5px] text-muted-foreground truncate">
            {upcomingToday.className}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <Link
          href={`/classes/${upcomingToday.classId}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Buka Kelas
        </Link>
        {upcomingToday.meetLink && (
          <a
            href={upcomingToday.meetLink}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            Buka Google Meet · Jam {upcomingToday.hourIndex}
            <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
          </a>
        )}
      </div>
    </section>
  );
}

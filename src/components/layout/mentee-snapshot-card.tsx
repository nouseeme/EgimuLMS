"use client";

import { useState } from "react";
import { ChevronRight, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface MenteeSnapshotData {
  name: string;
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
}

export function MenteeSnapshotCard({
  profile,
}: {
  profile: MenteeSnapshotData | null;
}) {
  const [open, setOpen] = useState(true);
  if (!profile) return null;

  return (
    <div className="rounded-[var(--radius)] border border-border bg-secondary/45 overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="egimu-press w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-secondary/70 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <User className="h-3.5 w-3.5 text-subtle-foreground" strokeWidth={1.6} />
          <span className="text-[12.5px] font-semibold text-foreground">
            Mentee Snapshot · {profile.name}
          </span>
          <Badge tone={profile.targetScholarship === "YTB" ? "blue" : "green"}>
            {profile.targetScholarship} · {profile.targetDegree}
          </Badge>
        </div>
        <ChevronRight
          className={cn(
            "h-4 w-4 text-subtle-foreground shrink-0 transition-transform duration-150 ease-[var(--ease-out)]",
            open && "rotate-90"
          )}
        />
      </button>

      {open && (
        <div className="px-4 pb-3 pt-1 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <div>
            <p className="text-subtle-foreground">Pendidikan Terakhir</p>
            <p className="font-medium text-foreground mt-0.5">
              {profile.educationLevel} · {profile.schoolOrUniversity}
            </p>
            <p className="text-muted-foreground">
              {profile.major} (Lulus {profile.graduationYear})
            </p>
          </div>
          <div>
            <p className="text-subtle-foreground">Nilai ({profile.gradeSource})</p>
            <p className="font-medium text-foreground mt-0.5">
              {profile.lastGrade}
            </p>
          </div>
          <div>
            <p className="text-subtle-foreground">Target Studi Turki</p>
            <p className="font-medium text-foreground mt-0.5">
              {profile.targetMajor}
            </p>
            <p className="text-muted-foreground">{profile.targetUniversity}</p>
          </div>
        </div>
      )}
    </div>
  );
}

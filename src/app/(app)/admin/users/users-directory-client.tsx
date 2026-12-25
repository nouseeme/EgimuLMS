"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Eye,
  Filter,
  Layers,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  addAdminByEmailAction,
  removeWhitelistEntry,
  updateUserRole,
} from "../actions";
import type { UserRole } from "@/db/schema";

export interface AdminRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface MentorRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  domicile: string;
  university: string;
  major: string;
  arrivalYear: number | null;
  scholarshipStatus: string;
  totalHours: number;
  classNames: string[];
}

export interface MenteeRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  educationLevel: string;
  schoolOrUniversity: string;
  lastGrade: string;
  targetScholarship: string;
  targetDegree: string;
  targetMajor: string;
  classNames: string[];
  hasCompletedOnboarding: boolean;
}

export interface WhitelistRow {
  id: string;
  email: string;
  role: UserRole;
  defaultClassNames: string[];
  registered: boolean;
}

export function UsersDirectoryClient({
  currentAdminId,
  admins,
  mentors,
  mentees,
  whitelist,
}: {
  currentAdminId: string;
  admins: AdminRow[];
  mentors: MentorRow[];
  mentees: MenteeRow[];
  whitelist: WhitelistRow[];
}) {
  const [activeTab, setActiveTab] = useState<
    "mentors" | "mentees" | "admins" | "whitelist"
  >("mentors");
  const [search, setSearch] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [mentorGroup, setMentorGroup] = useState<
    "domicile" | "scholarshipStatus" | "none"
  >("domicile");
  const [mentorFilter, setMentorFilter] = useState<string>("ALL");
  const [mentorSort, setMentorSort] = useState<"name" | "hours">("hours");

  const [menteeGroup, setMenteeGroup] = useState<
    "class" | "targetScholarship" | "educationLevel" | "none"
  >("class");
  const [menteeFilter, setMenteeFilter] = useState<string>("ALL");
  const [menteeSort, setMenteeSort] = useState<"name" | "target">("name");

  const [isPending, startTransition] = useTransition();

  const filteredMentors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mentors
      .filter((m) => {
        if (mentorFilter !== "ALL" && m.scholarshipStatus !== mentorFilter) {
          return false;
        }
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.domicile.toLowerCase().includes(q) ||
          m.university.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        mentorSort === "hours"
          ? b.totalHours - a.totalHours
          : a.name.localeCompare(b.name)
      );
  }, [mentors, search, mentorFilter, mentorSort]);

  const groupedMentors = useMemo(() => {
    if (mentorGroup === "none") {
      return [["Semua Mentor", filteredMentors] as const];
    }
    const map = new Map<string, MentorRow[]>();
    for (const m of filteredMentors) {
      const key =
        mentorGroup === "domicile"
          ? m.domicile || "Belum Diisi"
          : m.scholarshipStatus || "Belum Diisi";
      const list = map.get(key) ?? [];
      list.push(m);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredMentors, mentorGroup]);

  const filteredMentees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mentees
      .filter((m) => {
        if (menteeFilter !== "ALL" && m.targetScholarship !== menteeFilter) {
          return false;
        }
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.schoolOrUniversity.toLowerCase().includes(q) ||
          m.targetMajor.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        menteeSort === "target"
          ? a.targetScholarship.localeCompare(b.targetScholarship)
          : a.name.localeCompare(b.name)
      );
  }, [mentees, search, menteeFilter, menteeSort]);

  const groupedMentees = useMemo(() => {
    if (menteeGroup === "none") {
      return [["Semua Mentee", filteredMentees] as const];
    }
    const map = new Map<string, MenteeRow[]>();
    for (const m of filteredMentees) {
      const key =
        menteeGroup === "class"
          ? m.classNames[0] || "Belum Masuk Kelas"
          : menteeGroup === "targetScholarship"
            ? m.targetScholarship || "Belum Diisi"
            : m.educationLevel || "Belum Diisi";
      const list = map.get(key) ?? [];
      list.push(m);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filteredMentees, menteeGroup]);

  const filteredAdmins = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter(
      (a) =>
        a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
    );
  }, [admins, search]);

  const filteredWhitelist = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return whitelist;
    return whitelist.filter(
      (w) =>
        w.email.toLowerCase().includes(q) || w.role.toLowerCase().includes(q)
    );
  }, [whitelist, search]);

  function handleRemoveWhitelist(id: string) {
    startTransition(async () => {
      await removeWhitelistEntry(id);
      toast.success("Email dihapus dari daftar akses.");
    });
  }

  function handleChangeRole(userId: string, name: string, nextRole: UserRole) {
    startTransition(async () => {
      const res = await updateUserRole(userId, nextRole);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const roleLabel =
        nextRole === "ADMIN"
          ? "Admin"
          : nextRole === "MENTOR"
            ? "Mentor"
            : "Mentee";
      toast.success(`Role ${name} diubah menjadi ${roleLabel}.`);
    });
  }

  function handleAddAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    startTransition(async () => {
      const res = await addAdminByEmailAction(newAdminEmail);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setNewAdminEmail("");
      toast.success(
        res.promotedExisting
          ? "Pengguna berhasil dipromosikan menjadi Admin."
          : "Email Admin ditambahkan ke daftar akses."
      );
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Direktori Pengguna
        </h1>

        <Link
          href="/admin/whitelist"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <Plus className="h-4 w-4" strokeWidth={1.6} />
          Undang Email Massal
        </Link>
      </div>

      {/* Separated Views Tab Bar + Clean Responsive Toolbar */}
      <div className="space-y-3">
        <div className="relative border-b border-border">
          <div
            role="tablist"
            aria-label="Kategori pengguna"
            className="flex items-center gap-1 -mb-px overflow-x-auto no-scrollbar pr-6 sm:pr-0"
          >
            {[
              { id: "mentors", label: `Mentor (${mentors.length})` },
              { id: "mentees", label: `Mentee (${mentees.length})` },
              { id: "admins", label: `Admin (${admins.length})` },
              { id: "whitelist", label: `Daftar Akses (${whitelist.length})` },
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

        {/* Responsive Filter · Group · Sort · Search */}
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
          <div className="relative flex items-center col-span-3 sm:w-[210px] sm:order-last sm:ml-auto">
            <Search
              className="h-3.5 w-3.5 text-subtle-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email..."
              aria-label="Cari pengguna"
              className="h-9 sm:h-8 pl-7 pr-2.5 w-full text-[12.5px]"
            />
          </div>

          {activeTab === "mentors" && (
            <>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[150px]">
                <Filter className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={mentorFilter}
                  onChange={(e) => setMentorFilter(e.target.value)}
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Filter status beasiswa mentor"
                >
                  <option value="ALL">Semua Beasiswa</option>
                  <option value="YTB">YTB</option>
                  <option value="TDV">TDV</option>
                  <option value="ALUMNI">Alumni</option>
                  <option value="MANDIRI">Mandiri</option>
                </Select>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[155px]">
                <Layers className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={mentorGroup}
                  onChange={(e) =>
                    setMentorGroup(e.target.value as typeof mentorGroup)
                  }
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Group mentor"
                >
                  <option value="domicile">Group: Domisili</option>
                  <option value="scholarshipStatus">Group: Beasiswa</option>
                  <option value="none">Tanpa Group</option>
                </Select>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[162px]">
                <ArrowUpDown className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={mentorSort}
                  onChange={(e) =>
                    setMentorSort(e.target.value as typeof mentorSort)
                  }
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Urutkan mentor"
                >
                  <option value="hours">Sort: Jam Mengajar</option>
                  <option value="name">Sort: Nama (A-Z)</option>
                </Select>
              </div>
            </>
          )}

          {activeTab === "mentees" && (
            <>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[140px]">
                <Filter className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={menteeFilter}
                  onChange={(e) => setMenteeFilter(e.target.value)}
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Filter target beasiswa mentee"
                >
                  <option value="ALL">Semua Target</option>
                  <option value="YTB">YTB</option>
                  <option value="TDV">TDV</option>
                </Select>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[155px]">
                <Layers className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={menteeGroup}
                  onChange={(e) =>
                    setMenteeGroup(e.target.value as typeof menteeGroup)
                  }
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Group mentee"
                >
                  <option value="class">Group: Kelas</option>
                  <option value="targetScholarship">Group: Beasiswa</option>
                  <option value="educationLevel">Group: Jenjang</option>
                  <option value="none">Tanpa Group</option>
                </Select>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 sm:w-[162px]">
                <ArrowUpDown className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
                <Select
                  value={menteeSort}
                  onChange={(e) =>
                    setMenteeSort(e.target.value as typeof menteeSort)
                  }
                  className="h-9 sm:h-8 text-[12px] py-0"
                  aria-label="Urutkan mentee"
                >
                  <option value="name">Sort: Nama (A-Z)</option>
                  <option value="target">Sort: Target Beasiswa</option>
                </Select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tab 1: Mentors & Rekap Jam */}
      {activeTab === "mentors" && (
        <div className="space-y-6">
          {groupedMentors.map(([groupName, rows]) => (
            <section key={groupName} className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge tone="gray">{groupName}</Badge>
                <span className="text-[12px] text-subtle-foreground">
                  {rows.length}
                </span>
              </div>

              {/* Mobile mentor cards */}
              <div className="md:hidden space-y-2.5">
                {rows.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={m.name} image={m.image} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-foreground truncate">
                            {m.name}
                          </p>
                          <p className="text-[11.5px] text-subtle-foreground truncate">
                            {m.email}
                          </p>
                        </div>
                      </div>
                      <Badge
                        tone={
                          m.scholarshipStatus === "YTB"
                            ? "blue"
                            : m.scholarshipStatus === "TDV"
                              ? "green"
                              : "gray"
                        }
                        className="shrink-0"
                      >
                        {m.scholarshipStatus || "Belum diisi"}
                      </Badge>
                    </div>

                    <div className="text-[12px] text-muted-foreground space-y-0.5">
                      <p className="text-foreground">
                        {m.university || "—"}
                        {m.major ? ` · ${m.major}` : ""}
                      </p>
                      <p>
                        {m.classNames.length > 0
                          ? m.classNames.join(", ")
                          : "Belum ada kelas"}{" "}
                        ·{" "}
                        <span className="font-semibold text-foreground">
                          {m.totalHours} jam
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="w-[120px]">
                        <Select
                          value="MENTOR"
                          disabled={isPending}
                          onChange={(e) =>
                            handleChangeRole(
                              m.id,
                              m.name,
                              e.target.value as UserRole
                            )
                          }
                          className="h-9 text-[12px] py-0"
                          aria-label={`Ubah role ${m.name}`}
                        >
                          <option value="MENTEE">Mentee</option>
                          <option value="MENTOR">Mentor</option>
                          <option value="ADMIN">Admin</option>
                        </Select>
                      </div>
                      <Link
                        href={`/dashboard?inspectUserId=${m.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-9"
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Inspect
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto border-y border-border">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
                      <th className="py-2 pr-4 font-medium">Mentor</th>
                      <th className="py-2 px-3 font-medium">Universitas & Jurusan</th>
                      <th className="py-2 px-3 font-medium">Beasiswa</th>
                      <th className="py-2 px-3 font-medium">Kelas</th>
                      <th className="py-2 pl-3 text-right font-medium">
                        Rekap Jam
                      </th>
                      <th className="py-2 px-3 font-medium">Role</th>
                      <th className="py-2 pl-3 text-right font-medium">
                        Inspect
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((m) => (
                      <tr
                        key={m.id}
                        className="hover:bg-secondary/40 transition-colors"
                      >
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={m.name} image={m.image} size="sm" />
                            <div>
                              <p className="font-medium text-foreground">
                                {m.name}
                              </p>
                              <p className="text-[11.5px] text-subtle-foreground">
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground">
                          <p className="text-foreground">{m.university || "—"}</p>
                          <p className="text-[11.5px] text-subtle-foreground">
                            {m.major || "Belum melengkapi profil"}
                            {m.arrivalYear ? ` · Angkatan ${m.arrivalYear}` : ""}
                          </p>
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge
                            tone={
                              m.scholarshipStatus === "YTB"
                                ? "blue"
                                : m.scholarshipStatus === "TDV"
                                  ? "green"
                                  : "gray"
                            }
                          >
                            {m.scholarshipStatus || "Belum diisi"}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 text-[12px] text-muted-foreground">
                          {m.classNames.length > 0
                            ? m.classNames.join(", ")
                            : "—"}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-semibold text-foreground whitespace-nowrap">
                          {m.totalHours} jam
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="w-[104px]">
                            <Select
                              value="MENTOR"
                              disabled={isPending}
                              onChange={(e) =>
                                handleChangeRole(
                                  m.id,
                                  m.name,
                                  e.target.value as UserRole
                                )
                              }
                              className="h-7 text-[11.5px] py-0"
                              aria-label={`Ubah role ${m.name}`}
                            >
                              <option value="MENTEE">Mentee</option>
                              <option value="MENTOR">Mentor</option>
                              <option value="ADMIN">Admin</option>
                            </Select>
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <Link
                            href={`/dashboard?inspectUserId=${m.id}`}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                            Inspect
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Tab 2: Mentees */}
      {activeTab === "mentees" && (
        <div className="space-y-6">
          {groupedMentees.map(([groupName, rows]) => (
            <section key={groupName} className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge tone="gray">{groupName}</Badge>
                <span className="text-[12px] text-subtle-foreground">
                  {rows.length}
                </span>
              </div>

              {/* Mobile mentee cards */}
              <div className="md:hidden space-y-2.5">
                {rows.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={m.name} image={m.image} size="sm" />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-foreground truncate">
                            {m.name}
                          </p>
                          <p className="text-[11.5px] text-subtle-foreground truncate">
                            {m.email}
                          </p>
                        </div>
                      </div>
                      <Badge
                        tone={m.hasCompletedOnboarding ? "green" : "amber"}
                        className="shrink-0"
                      >
                        {m.hasCompletedOnboarding ? "Aktif" : "Onboarding"}
                      </Badge>
                    </div>

                    <div className="text-[12px] text-muted-foreground space-y-1">
                      <p className="text-foreground">
                        {m.schoolOrUniversity || "—"}
                        {m.educationLevel ? ` · ${m.educationLevel}` : ""}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          tone={
                            m.targetScholarship === "YTB"
                              ? "blue"
                              : m.targetScholarship === "TDV"
                                ? "green"
                                : "gray"
                          }
                        >
                          {m.targetScholarship || "—"}
                        </Badge>
                        {m.targetDegree && <span>{m.targetDegree}</span>}
                        {m.lastGrade && <span>· Nilai {m.lastGrade}</span>}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="w-[120px]">
                        <Select
                          value="MENTEE"
                          disabled={isPending}
                          onChange={(e) =>
                            handleChangeRole(
                              m.id,
                              m.name,
                              e.target.value as UserRole
                            )
                          }
                          className="h-9 text-[12px] py-0"
                          aria-label={`Ubah role ${m.name}`}
                        >
                          <option value="MENTEE">Mentee</option>
                          <option value="MENTOR">Mentor</option>
                          <option value="ADMIN">Admin</option>
                        </Select>
                      </div>
                      <Link
                        href={`/dashboard?inspectUserId=${m.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-9"
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                        Inspect
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto border-y border-border">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
                      <th className="py-2 pr-4 font-medium">Mentee</th>
                      <th className="py-2 px-3 font-medium">Pendidikan Terakhir</th>
                      <th className="py-2 px-3 font-medium">Target Beasiswa</th>
                      <th className="py-2 px-3 font-medium">Nilai</th>
                      <th className="py-2 pl-3 text-right font-medium">Status</th>
                      <th className="py-2 px-3 font-medium">Role</th>
                      <th className="py-2 pl-3 text-right font-medium">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((m) => (
                      <tr
                        key={m.id}
                        className="hover:bg-secondary/40 transition-colors"
                      >
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={m.name} image={m.image} size="sm" />
                            <div>
                              <p className="font-medium text-foreground">
                                {m.name}
                              </p>
                              <p className="text-[11.5px] text-subtle-foreground">
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="text-foreground">
                            {m.schoolOrUniversity || "—"}
                          </p>
                          <p className="text-[11.5px] text-subtle-foreground">
                            {m.educationLevel || "Belum melengkapi profil"}
                          </p>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <Badge
                              tone={
                                m.targetScholarship === "YTB"
                                  ? "blue"
                                  : m.targetScholarship === "TDV"
                                    ? "green"
                                    : "gray"
                              }
                            >
                              {m.targetScholarship || "—"}
                            </Badge>
                            <span className="text-[12px] text-muted-foreground">
                              {m.targetDegree}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-muted-foreground">
                          {m.lastGrade || "—"}
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <Badge
                            tone={m.hasCompletedOnboarding ? "green" : "amber"}
                          >
                            {m.hasCompletedOnboarding
                              ? "Aktif"
                              : "Belum Lengkapi Profil"}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="w-[104px]">
                            <Select
                              value="MENTEE"
                              disabled={isPending}
                              onChange={(e) =>
                                handleChangeRole(
                                  m.id,
                                  m.name,
                                  e.target.value as UserRole
                                )
                              }
                              className="h-7 text-[11.5px] py-0"
                              aria-label={`Ubah role ${m.name}`}
                            >
                              <option value="MENTEE">Mentee</option>
                              <option value="MENTOR">Mentor</option>
                              <option value="ADMIN">Admin</option>
                            </Select>
                          </div>
                        </td>
                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                          <Link
                            href={`/dashboard?inspectUserId=${m.id}`}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                            Inspect
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Tab 3: Admins + Tambah Admin */}
      {activeTab === "admins" && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddAdmin}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-[var(--radius)] border border-border bg-secondary/35 p-3"
          >
            <Input
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Tambah admin baru via email Google (atau promosikan user yang ada)..."
              aria-label="Email admin baru"
              className="h-8 text-[12.5px] bg-background flex-1"
              required
            />
            <Button type="submit" size="sm" disabled={isPending}>
              <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
              Tambah Admin
            </Button>
          </form>

          <div className="overflow-x-auto border-y border-border">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
                  <th className="py-2 pr-4 font-medium">Admin</th>
                  <th className="py-2 px-3 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAdmins.map((a) => (
                  <tr key={a.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-2.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={a.name} image={a.image} size="sm" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium text-foreground">
                              {a.name}
                            </p>
                            {a.id === currentAdminId && (
                              <Badge tone="purple">Kamu</Badge>
                            )}
                          </div>
                          <p className="text-[11.5px] text-subtle-foreground">
                            {a.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="w-[104px]">
                        <Select
                          value="ADMIN"
                          disabled={isPending || admins.length <= 1}
                          onChange={(e) =>
                            handleChangeRole(
                              a.id,
                              a.name,
                              e.target.value as UserRole
                            )
                          }
                          className="h-7 text-[11.5px] py-0"
                          aria-label={`Ubah role ${a.name}`}
                        >
                          <option value="MENTEE">Mentee</option>
                          <option value="MENTOR">Mentor</option>
                          <option value="ADMIN">Admin</option>
                        </Select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Whitelist */}
      {activeTab === "whitelist" && (
        <>
          <div className="md:hidden space-y-2.5">
            {filteredWhitelist.map((w) => (
              <div
                key={w.id}
                className="rounded-[var(--radius)] border border-border bg-background p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13.5px] font-medium text-foreground break-all">
                    {w.email}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={isPending}
                    onClick={() => handleRemoveWhitelist(w.id)}
                    aria-label={`Hapus ${w.email} dari daftar akses`}
                    className="h-8 w-8 shrink-0 -mr-1 -mt-1"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    tone={
                      w.role === "ADMIN"
                        ? "purple"
                        : w.role === "MENTOR"
                          ? "blue"
                          : "green"
                    }
                  >
                    {w.role === "ADMIN"
                      ? "Admin"
                      : w.role === "MENTOR"
                        ? "Mentor"
                        : "Mentee"}
                  </Badge>
                  <Badge tone={w.registered ? "green" : "amber"}>
                    {w.registered ? "Sudah Login" : "Menunggu Login"}
                  </Badge>
                </div>
                {w.defaultClassNames.length > 0 && (
                  <p className="text-[12px] text-muted-foreground">
                    Kelas: {w.defaultClassNames.join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto border-y border-border">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11.5px] font-medium text-subtle-foreground">
                <th className="py-2 pr-4 font-medium">Email Google</th>
                <th className="py-2 px-3 font-medium">Role Awal</th>
                <th className="py-2 px-3 font-medium">Kelas Default</th>
                <th className="py-2 px-3 font-medium">Status</th>
                <th className="py-2 pl-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredWhitelist.map((w) => (
                <tr key={w.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="py-2.5 pr-4 font-medium text-foreground">
                    {w.email}
                  </td>
                  <td className="py-2.5 px-3">
                    <Badge
                      tone={
                        w.role === "ADMIN"
                          ? "purple"
                          : w.role === "MENTOR"
                            ? "blue"
                            : "green"
                      }
                    >
                      {w.role === "ADMIN"
                        ? "Admin"
                        : w.role === "MENTOR"
                          ? "Mentor"
                          : "Mentee"}
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3 text-[12px] text-muted-foreground">
                    {w.defaultClassNames.length > 0
                      ? w.defaultClassNames.join(", ")
                      : "—"}
                  </td>
                  <td className="py-2.5 px-3">
                    <Badge tone={w.registered ? "green" : "amber"}>
                      {w.registered ? "Sudah Login" : "Menunggu Login"}
                    </Badge>
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      onClick={() => handleRemoveWhitelist(w.id)}
                      aria-label={`Hapus ${w.email} dari daftar akses`}
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  ChevronsLeft,
  FolderOpen,
  HelpCircle,
  Home,
  LogOut,
  Menu,
  RefreshCw,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import type { AppSessionUser } from "@/lib/auth";
import type { ProgramType } from "@/db/schema";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { BrandMark } from "@/components/ui/brand-mark";
import {
  NotificationBellPopover,
  type TopbarNotificationDTO,
} from "@/components/notifications/notification-bell-popover";
import {
  PostOnboardingSetupModal,
  PREVIEW_SETUP_STORAGE_PREFIX,
} from "@/components/layout/post-onboarding-setup-modal";
import { DEMO_USERS } from "@/db/seed";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  matchPrefix?: string;
}

const FOCUS_ROUTE_PATTERNS = [
  /^\/onboarding$/,
  /^\/classes\/[^/]+\/materials\/.+/,
  /^\/classes\/[^/]+\/assignments\/.+/,
  /^\/library\/.+/,
  /\/new$/,
  /\/upload$/,
  /^\/admin\/whitelist$/,
];

function isFocusRoute(pathname: string): boolean {
  return FOCUS_ROUTE_PATTERNS.some((re) => re.test(pathname));
}

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  calendar: "Kalender",
  classes: "Ruang Kelas",
  library: "Resource Library",
  guide: "Panduan Penggunaan",
  profile: "Profil Saya",
  onboarding: "Lengkapi Profil",
  admin: "Admin Panel",
  users: "Direktori Pengguna",
  whitelist: "Undang Email Massal",
  new: "Buat Baru",
  materials: "Materi",
  assignments: "Tugas",
};

const NON_ROUTABLE_BREADCRUMB_PATHS = [
  /^\/admin$/,
  /^\/classes\/[^/]+\/assignments$/,
  /^\/classes\/[^/]+\/materials$/,
  /^\/classes\/[^/]+\/sessions$/,
];

function buildBreadcrumbs(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  const crumbs: { label: string; href: string; clickable: boolean }[] = [];
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    const label =
      SEGMENT_LABELS[part] ??
      (part.startsWith("cls-")
        ? "Detail Kelas"
        : part.startsWith("asg-")
          ? "Detail Tugas"
          : part.startsWith("mat-") || part.startsWith("vid-")
            ? "Detail Materi"
            : decodeURIComponent(part).replace(/-/g, " "));
    const clickable = !NON_ROUTABLE_BREADCRUMB_PATHS.some((re) => re.test(acc));
    crumbs.push({ label, href: acc, clickable });
  }
  return crumbs;
}

const PREVIEW_SWITCH_OPTIONS = [
  { id: DEMO_USERS.MENTEE, label: "Mentee · Aulia", role: "MENTEE" },
  { id: DEMO_USERS.MENTOR, label: "Mentor · Kak Farhan", role: "MENTOR" },
  { id: DEMO_USERS.ADMIN, label: "Admin · Noufal", role: "ADMIN" },
  { id: DEMO_USERS.MENTEE_NEW, label: "Onboarding Mentee", role: "MENTEE" },
  { id: DEMO_USERS.MENTOR_NEW, label: "Onboarding Mentor", role: "MENTOR" },
];

export function AppShell({
  user,
  previewMode,
  localDevBypass = false,
  sidebarClasses = [],
  notifications = [],
  children,
}: {
  user: AppSessionUser;
  previewMode: boolean;
  localDevBypass?: boolean;
  sidebarClasses?: { id: string; name: string; program: ProgramType }[];
  notifications?: TopbarNotificationDTO[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const shouldAutoCollapse = isFocusRoute(pathname);
  const [collapsed, setCollapsed] = useState(shouldAutoCollapse);
  const [hoverPeek, setHoverPeek] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [classesOpen, setClassesOpen] = useState(() =>
    pathname.startsWith("/classes")
  );
  const switcherRef = useRef<HTMLDivElement | null>(null);

  const groupedSidebarClasses = useMemo(() => {
    if (sidebarClasses.length < 5) {
      return [{ label: "", items: sidebarClasses }];
    }
    const order: { key: ProgramType; label: string }[] = [
      { key: "YTB", label: "YTB" },
      { key: "TDV", label: "TDV" },
      { key: "GENERAL", label: "Umum" },
    ];
    return order
      .map((g) => ({
        label: g.label,
        items: sidebarClasses.filter((c) => c.program === g.key),
      }))
      .filter((g) => g.items.length > 0);
  }, [sidebarClasses]);

  // Close mobile drawer & preview switcher on Escape / outside click
  useEffect(() => {
    if (!mobileOpen && !switcherOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setSwitcherOpen(false);
      }
    }
    function onPointerDown(e: MouseEvent) {
      if (
        switcherOpen &&
        switcherRef.current &&
        !switcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [mobileOpen, switcherOpen]);

  // Sync auto-collapse whenever route changes between focus and standard views
  useEffect(() => {
    setCollapsed(isFocusRoute(pathname));
    setHoverPeek(false);
    setMobileOpen(false);
  }, [pathname]);

  // Keyboard shortcut: Ctrl/Cmd + \ to toggle sidebar (instant per animate/SKILL.md)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
        e.preventDefault();
        setCollapsed((prev) => !prev);
        setHoverPeek(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const primaryNav: NavItem[] = useMemo(
    () => [
      { label: "Dashboard", href: "/dashboard", icon: Home },
      { label: "Kalender", href: "/calendar", icon: Calendar },
      {
        label: "Ruang Kelas",
        href: "/classes",
        icon: BookOpen,
        matchPrefix: "/classes",
      },
      {
        label: "Resource Library",
        href: "/library",
        icon: FolderOpen,
        matchPrefix: "/library",
      },
    ],
    []
  );

  const adminNav: NavItem[] = useMemo(
    () =>
      user.role === "ADMIN"
        ? [
            {
              label: "Direktori Pengguna",
              href: "/admin/users",
              icon: Users,
              matchPrefix: "/admin/users",
            },
            {
              label: "Kelola Kelas & Sesi",
              href: "/admin/classes",
              icon: Shield,
              matchPrefix: "/admin/classes",
            },
          ]
        : [],
    [user.role]
  );

  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);

  async function handleSignOut() {
    if (previewMode) {
      try {
        sessionStorage.removeItem(`${PREVIEW_SETUP_STORAGE_PREFIX}${user.id}`);
      } catch {
        // Ignore
      }
      await fetch("/api/preview/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      router.push("/login");
      router.refresh();
      return;
    }
    if (localDevBypass) {
      await fetch("/api/dev/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    }
    await authClient.signOut().catch(() => {});
    router.push("/login");
    router.refresh();
  }

  async function handlePreviewSwitch(userId: string) {
    try {
      setSwitching(true);
      try {
        sessionStorage.removeItem(`${PREVIEW_SETUP_STORAGE_PREFIX}${userId}`);
      } catch {
        // Ignore
      }
      const res = await fetch("/api/preview/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "switch", userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal berpindah peran.");
        return;
      }
      setSwitcherOpen(false);
      router.push(data.redirectTo || "/dashboard");
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  async function handleResetDemo() {
    try {
      setSwitching(true);
      const res = await fetch("/api/preview/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      if (!res.ok) {
        toast.error("Gagal mereset data demo.");
        return;
      }
      toast.success("Data demo berhasil direset ke kondisi awal.");
      setSwitcherOpen(false);
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-foreground select-none">
      {/* Workspace header */}
      <div
        className={cn(
          "flex items-center justify-between px-3 border-b border-[var(--border-subtle)]",
          isMobileDrawer
            ? "min-h-12 pt-[env(safe-area-inset-top,0px)]"
            : "h-12"
        )}
      >
        <Link
          href="/dashboard"
          className="flex items-center gap-2 min-w-0 rounded-[var(--radius-sm)] px-1.5 py-1 hover:bg-[var(--sidebar-hover)] transition-colors"
        >
          <BrandMark size="sm" />
          <span className="text-[13.5px] font-semibold tracking-[-0.015em] truncate">
            EgimuLMS
          </span>
        </Link>

        <button
          type="button"
          onClick={() => {
            setCollapsed(true);
            setHoverPeek(false);
            setMobileOpen(false);
          }}
          title="Sembunyikan sidebar (Ctrl+\)"
          aria-label="Sembunyikan sidebar"
          className={cn(
            "egimu-press rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground cursor-pointer",
            isMobileDrawer ? "h-9 w-9" : "h-6 w-6"
          )}
        >
          <ChevronsLeft className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-2.5 space-y-5">
        <div className="space-y-0.5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const isClassesNav = item.href === "/classes";
            const active = item.matchPrefix
              ? pathname.startsWith(item.matchPrefix)
              : pathname === item.href;

            if (isClassesNav && sidebarClasses.length > 0) {
              return (
                <div key={item.href} className="space-y-0.5">
                  <div className="flex items-center gap-0.5">
                    <Link
                      href={item.href}
                      data-tour="nav-classes"
                      className={cn(
                        "flex flex-1 min-w-0 items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 transition-colors duration-150",
                        isMobileDrawer
                          ? "py-2.5 text-[14px]"
                          : "py-1.5 text-[13.5px]",
                        pathname === "/classes"
                          ? "bg-[var(--sidebar-active)] font-medium text-foreground"
                          : active
                            ? "font-medium text-foreground hover:bg-[var(--sidebar-hover)]"
                            : "text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                    <button
                      type="button"
                      aria-expanded={classesOpen}
                      aria-label="Tampilkan daftar ruang kelas"
                      onClick={() => setClassesOpen((prev) => !prev)}
                      className={cn(
                        "egimu-press rounded-[var(--radius-sm)] inline-flex items-center justify-center text-subtle-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground cursor-pointer shrink-0",
                        isMobileDrawer ? "h-9 w-9" : "h-7 w-7"
                      )}
                    >
                      <ChevronRight
                        className={cn(
                          "h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)]",
                          classesOpen && "rotate-90"
                        )}
                        strokeWidth={1.7}
                      />
                    </button>
                  </div>

                  {classesOpen && (
                    <div className="ml-3.5 pl-2.5 border-l border-[var(--border-subtle)] space-y-2 py-0.5">
                      {groupedSidebarClasses.map((group) => (
                        <div key={group.label || "all"} className="space-y-0.5">
                          {group.label && (
                            <p className="px-2 pt-1 pb-0.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                              {group.label}
                            </p>
                          )}
                          {group.items.map((cls) => {
                            const clsActive = pathname.startsWith(
                              `/classes/${cls.id}`
                            );
                            const dotClass =
                              cls.program === "YTB"
                                ? "bg-primary"
                                : cls.program === "TDV"
                                  ? "bg-[var(--badge-green-fg)]"
                                  : "bg-subtle-foreground";
                            return (
                              <Link
                                key={cls.id}
                                href={`/classes/${cls.id}`}
                                className={cn(
                                  "flex items-center gap-2 rounded-[var(--radius-sm)] px-2 transition-colors duration-150",
                                  isMobileDrawer
                                    ? "py-2 text-[13px]"
                                    : "py-1 text-[12.5px]",
                                  clsActive
                                    ? "bg-[var(--sidebar-active)] font-medium text-foreground"
                                    : "text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground"
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full shrink-0",
                                    dotClass
                                  )}
                                />
                                <span className="truncate">{cls.name}</span>
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                data-tour={
                  item.href === "/calendar"
                    ? "nav-calendar"
                    : item.href === "/classes"
                      ? "nav-classes"
                      : item.href === "/library"
                        ? "nav-library"
                        : undefined
                }
                className={cn(
                  "flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 transition-colors duration-150",
                  isMobileDrawer ? "py-2.5 text-[14px]" : "py-1.5 text-[13.5px]",
                  active
                    ? "bg-[var(--sidebar-active)] font-medium text-foreground"
                    : "text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {adminNav.length > 0 && (
          <div data-tour="nav-admin">
            <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
              Admin
            </p>
            <div className="space-y-0.5">
              {adminNav.map((item) => {
                const Icon = item.icon;
                const active = item.matchPrefix
                  ? pathname.startsWith(item.matchPrefix)
                  : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 transition-colors duration-150",
                      isMobileDrawer ? "py-2.5 text-[14px]" : "py-1.5 text-[13.5px]",
                      active
                        ? "bg-[var(--sidebar-active)] font-medium text-foreground"
                        : "text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom section: Guide + Preview Switcher + User */}
      <div
        className={cn(
          "border-t border-[var(--border-subtle)] p-2 space-y-1.5",
          isMobileDrawer &&
            "px-2.5 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"
        )}
      >
        <Link
          href="/guide"
          data-tour="nav-guide"
          className={cn(
            "flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 transition-colors duration-150",
            isMobileDrawer ? "py-2 text-[13.5px]" : "py-1.5 text-[13px]",
            pathname === "/guide"
              ? "bg-[var(--sidebar-active)] font-medium text-foreground"
              : "text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground"
          )}
        >
          <HelpCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          <span>Panduan Penggunaan</span>
        </Link>

        {/* Preview Mode Quick Switcher Pill */}
        {previewMode && (
          <div ref={!isMobileDrawer ? switcherRef : undefined} className="relative">
            {isMobileDrawer && switcherOpen && (
              <div
                role="menu"
                className="mb-1.5 rounded-[var(--radius)] border border-border bg-popover p-1.5 shadow-[var(--shadow-xs)]"
              >
                <p className="px-2 py-1 text-[11px] font-medium text-subtle-foreground">
                  Pindah Akun Demo
                </p>
                {PREVIEW_SWITCH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={switching}
                    onClick={() => handlePreviewSwitch(opt.id)}
                    className={cn(
                      "w-full text-left flex items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] transition-colors cursor-pointer",
                      user.id === opt.id
                        ? "bg-secondary font-medium text-foreground"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {user.id === opt.id && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    )}
                  </button>
                ))}
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  disabled={switching}
                  onClick={handleResetDemo}
                  className="w-full text-left flex items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-[12.5px] text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Reset Demo Data
                </button>
              </div>
            )}

            <button
              type="button"
              aria-expanded={switcherOpen}
              aria-haspopup="menu"
              onClick={() => setSwitcherOpen((o) => !o)}
              className={cn(
                "egimu-press w-full flex items-center justify-between gap-2 rounded-[var(--radius)] border border-[var(--badge-blue-border)] bg-[var(--badge-blue-bg)] px-2.5 text-[12.5px] md:text-[12px] font-medium text-[var(--badge-blue-fg)] cursor-pointer",
                isMobileDrawer ? "py-2" : "py-1.5"
              )}
            >
              <span className="flex items-center gap-1.5 truncate">
                <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
                Preview · Ganti Peran
              </span>
              <ChevronRight
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-150 ease-[var(--ease-out)]",
                  switcherOpen && (isMobileDrawer ? "-rotate-90" : "rotate-90")
                )}
              />
            </button>

            {!isMobileDrawer && switcherOpen && (
              <div
                role="menu"
                className="egimu-popover-enter origin-bottom absolute bottom-full left-0 right-0 mb-1.5 rounded-[var(--radius)] bg-popover p-1.5 shadow-[var(--shadow-popover)] z-50"
              >
                <p className="px-2 py-1 text-[11px] font-medium text-subtle-foreground">
                  Pindah Akun Demo
                </p>
                {PREVIEW_SWITCH_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={switching}
                    onClick={() => handlePreviewSwitch(opt.id)}
                    className={cn(
                      "w-full text-left flex items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-[12.5px] transition-colors cursor-pointer",
                      user.id === opt.id
                        ? "bg-secondary font-medium text-foreground"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    {user.id === opt.id && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    )}
                  </button>
                ))}
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  disabled={switching}
                  onClick={handleResetDemo}
                  className="w-full text-left flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-[12px] text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  Reset Demo Data
                </button>
              </div>
            )}
          </div>
        )}

        {/* User row — clickable to /profile */}
        <div className="flex items-center justify-between gap-1 rounded-[var(--radius-sm)] px-1 py-0.5">
          <Link
            href="/profile"
            className={cn(
              "flex flex-1 items-center gap-2 min-w-0 rounded-[var(--radius-sm)] px-1.5 py-1 transition-colors",
              pathname === "/profile"
                ? "bg-[var(--sidebar-active)]"
                : "hover:bg-[var(--sidebar-hover)]"
            )}
          >
            <Avatar name={user.name} image={user.image} size="sm" />
            <div className="min-w-0">
              <p className="text-[13px] md:text-[12.5px] font-medium text-foreground truncate leading-tight">
                {user.name}
              </p>
              <p className="text-[11px] text-subtle-foreground truncate leading-tight mt-0.5">
                {user.role}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            title="Keluar"
            aria-label="Keluar"
            className={cn(
              "egimu-press rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-[var(--sidebar-hover)] hover:text-foreground cursor-pointer shrink-0",
              isMobileDrawer ? "h-9 w-9" : "h-7 w-7"
            )}
          >
            <LogOut className="h-4 w-4 md:h-3.5 md:w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-background text-foreground">
      {/* Desktop docked sticky sidebar (sticky directly on aside; no layout-thrashing width transition) */}
      {!collapsed && (
        <aside className="hidden md:block sticky top-0 h-dvh w-[240px] shrink-0 border-r border-border">
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Notion-style left-edge hover trigger when collapsed on desktop */}
      {collapsed && (
        <div
          className="hidden md:block fixed left-0 top-12 bottom-0 w-3 z-30"
          onMouseEnter={() => setHoverPeek(true)}
          aria-hidden="true"
        />
      )}

      {/* Desktop floating hover-peek drawer when collapsed */}
      {collapsed && hoverPeek && (
        <div
          onMouseLeave={() => setHoverPeek(false)}
          className="hidden md:block fixed left-2 top-12 bottom-3 w-[240px] z-40 rounded-[var(--radius)] overflow-hidden shadow-[var(--shadow-popover)] egimu-popover-enter origin-left"
        >
          {renderSidebarContent(false)}
        </div>
      )}

      {/* Mobile overlay drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className="fixed inset-0 z-50 md:hidden flex"
        >
          <div
            className="egimu-backdrop-enter fixed inset-0 bg-foreground/20 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="egimu-drawer-enter relative w-[276px] max-w-[84vw] h-full shadow-[var(--shadow-popover)] z-10">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main content column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Minimal sticky top bar with sidebar toggle + breadcrumb */}
        <header className="sticky top-0 z-20 bg-background/95 backdrop-blur-xs border-b border-[var(--border-subtle)] pt-[env(safe-area-inset-top,0px)]">
          <div className="h-12 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              {/* Mobile menu toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                className="md:hidden egimu-press h-9 w-9 -ml-1 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer shrink-0"
              >
                <Menu className="h-4.5 w-4.5" strokeWidth={1.6} />
              </button>

              {/* Desktop expand toggle (visible whenever collapsed) */}
              {collapsed && (
                <button
                  type="button"
                  onClick={() => {
                    setCollapsed(false);
                    setHoverPeek(false);
                  }}
                  onMouseEnter={() => setHoverPeek(true)}
                  title="Buka sidebar (Ctrl+\)"
                  aria-label="Buka sidebar"
                  className="hidden md:inline-flex egimu-press h-7 w-7 rounded-[var(--radius-sm)] items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                >
                  <Menu className="h-4 w-4" strokeWidth={1.6} />
                </button>
              )}

              {/* Smart Mobile Breadcrumb (max 2 segments so deep routes stay legible) */}
              {(() => {
                const lastCrumb = breadcrumbs[breadcrumbs.length - 1];
                const parentCrumb =
                  breadcrumbs.length > 2
                    ? [...breadcrumbs]
                        .slice(0, -1)
                        .reverse()
                        .find((c) => c.clickable)
                    : breadcrumbs.length === 2
                      ? breadcrumbs[0]
                      : null;

                return (
                  <nav
                    aria-label="Breadcrumb"
                    className="flex sm:hidden items-center gap-1 text-[13px] min-w-0 overflow-hidden"
                  >
                    {parentCrumb && (
                      <>
                        {parentCrumb.clickable ? (
                          <Link
                            href={parentCrumb.href}
                            className="text-muted-foreground hover:text-foreground transition-colors truncate max-w-[42vw]"
                          >
                            {parentCrumb.label}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground truncate max-w-[42vw]">
                            {parentCrumb.label}
                          </span>
                        )}
                        <ChevronRight
                          className="h-3.5 w-3.5 text-subtle-foreground shrink-0"
                          strokeWidth={1.6}
                        />
                      </>
                    )}
                    {lastCrumb && (
                      <span className="font-medium text-foreground truncate">
                        {lastCrumb.label}
                      </span>
                    )}
                  </nav>
                );
              })()}

              {/* Full Breadcrumb on sm+ */}
              <nav
                aria-label="Breadcrumb"
                className="hidden sm:flex items-center gap-1 text-[13px] min-w-0 overflow-hidden"
              >
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <span
                      key={crumb.href}
                      className="flex items-center gap-1 min-w-0"
                    >
                      {idx > 0 && (
                        <ChevronRight
                          className="h-3.5 w-3.5 text-subtle-foreground shrink-0"
                          strokeWidth={1.6}
                        />
                      )}
                      {isLast || !crumb.clickable ? (
                        <span
                          className={cn(
                            "truncate",
                            isLast
                              ? "font-medium text-foreground"
                              : "text-muted-foreground"
                          )}
                        >
                          {crumb.label}
                        </span>
                      ) : (
                        <Link
                          href={crumb.href}
                          className="text-muted-foreground hover:text-foreground transition-colors truncate"
                        >
                          {crumb.label}
                        </Link>
                      )}
                    </span>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {previewMode && (
                <Badge tone="blue" className="hidden sm:inline-flex">
                  Preview Mode
                </Badge>
              )}
              <NotificationBellPopover items={notifications} />
            </div>
          </div>
        </header>

        {/* Page canvas */}
        <main className="flex-1 min-w-0">{children}</main>

        {/* Minimal platform copyright footer */}
        <footer className="border-t border-[var(--border-subtle)] mt-auto">
          <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-subtle-foreground/75">
            <span>
              © {new Date().getFullYear()} EgimuLMS ·{" "}
              <a
                href="https://github.com/nouseeme"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground underline-offset-4 hover:underline transition-colors"
              >
                Noufal Rizka
              </a>
            </span>
            <div className="flex items-center gap-4">
              <Link
                href="/privacy"
                className="hover:text-foreground transition-colors"
              >
                Privasi
              </Link>
              <Link
                href="/terms"
                className="hover:text-foreground transition-colors"
              >
                Syarat &amp; Ketentuan
              </Link>
              <a
                href="mailto:lms-support@egimu.com"
                className="hover:text-foreground transition-colors"
              >
                lms-support@egimu.com
              </a>
            </div>
          </div>
        </footer>
      </div>

      {/* Desktop right-dock portal target (used by DocumentEngine comments sidebar) */}
      <div id="egimu-right-dock" className="hidden md:contents" />

      {/* Post-onboarding device-aware notification & calendar setup modal */}
      <Suspense fallback={null}>
        <PostOnboardingSetupModal
          userId={user.id}
          calendarToken={user.calendarToken}
          hasCompletedOnboarding={user.hasCompletedOnboarding}
          previewMode={previewMode}
        />
      </Suspense>
    </div>
  );
}

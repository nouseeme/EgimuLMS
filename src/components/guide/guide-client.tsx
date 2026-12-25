"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowUpRight,
  BellRing,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  Info,
  Search,
  X,
} from "lucide-react";
import type { UserRole } from "@/db/schema";
import { detectDevice, type DetailedOS, type DeviceInfo } from "@/lib/device";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  OS_META,
  ROLE_GUIDES,
  ROLE_LABELS,
  type GuideModule,
} from "./guide-data";
import { GuideOsSwitcher } from "./guide-os-switcher";
import { NotificationSetupWidget } from "./widgets/notification-setup-widget";
import { CalendarSyncWidget } from "./widgets/calendar-sync-widget";
import { YouTubeUnlistedWidget } from "./widgets/youtube-unlisted-widget";
import { ReviewFlowWidget } from "./widgets/review-flow-widget";

gsap.registerPlugin(useGSAP);

const NOTIF_SEARCH_KEYWORDS = [
  "notifikasi",
  "notif",
  "push",
  "lonceng",
  "home screen",
  "layar utama",
  "aplikasi",
  "install",
  "iphone",
  "ipad",
  "ios",
  "android",
  "macos",
  "mac",
  "windows",
  "brave",
];

const CALENDAR_SEARCH_KEYWORDS = [
  "kalender",
  "calendar",
  "ics",
  "sinkron",
  "sync",
  "jadwal",
  "apple",
  "google calendar",
  "outlook",
  "iphone",
  "ipad",
  "ios",
  "android",
  "macos",
  "mac",
  "windows",
];

function getFirstName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0];
  return first || "Kamu";
}

function AccordionModuleRow({
  module,
  isOpen,
  onToggle,
}: {
  module: GuideModule;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!isOpen || !bodyRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          bodyRef.current,
          { y: 4, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.2,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );
      });
    },
    { dependencies: [isOpen], scope: bodyRef }
  );

  return (
    <div>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="w-full flex items-start justify-between gap-4 px-4 sm:px-5 py-4 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
      >
        <div className="min-w-0 space-y-1">
          <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-foreground">
            {module.title}
          </h3>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            {module.summary}
          </p>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 mt-1 shrink-0 text-subtle-foreground transition-transform duration-200",
            isOpen && "rotate-180 text-foreground"
          )}
          strokeWidth={1.7}
        />
      </button>

      {isOpen && (
        <div
          ref={bodyRef}
          className="px-4 sm:px-5 pb-5 pt-1 space-y-4 border-t border-[var(--border-subtle)] bg-background"
        >
          <ol className="space-y-3 pt-3">
            {module.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 h-5 w-5 rounded-full bg-secondary text-foreground text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[13.5px] font-medium text-foreground">
                    {step.title}
                  </p>
                  <p className="text-[13px] text-muted-foreground leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {module.widget === "youtube-unlisted" && <YouTubeUnlistedWidget />}
          {module.widget === "review-flow-mentee" && (
            <ReviewFlowWidget mode="mentee" />
          )}
          {module.widget === "review-flow-mentor" && (
            <ReviewFlowWidget mode="mentor" />
          )}

          {module.tip && (
            <div className="rounded-[var(--radius)] bg-secondary/60 px-3.5 py-2.5 text-[12.5px] text-muted-foreground flex items-start gap-2 leading-relaxed">
              <Info
                className="h-4 w-4 mt-0.5 shrink-0 text-subtle-foreground"
                strokeWidth={1.6}
              />
              <span>{module.tip}</span>
            </div>
          )}

          {module.action && (
            <div className="pt-1">
              <Link
                href={module.action.href}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                {module.action.label}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function GuideClient({
  userName,
  userRole,
  calendarToken,
}: {
  userName: string;
  userRole: UserRole;
  calendarToken: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const notifPanelRef = useRef<HTMLDivElement>(null);
  const calendarPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = userRole === "ADMIN";
  const [viewedRole, setViewedRole] = useState<UserRole>(userRole);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [notifOs, setNotifOs] = useState<DetailedOS>("windows");
  const [calendarOs, setCalendarOs] = useState<DetailedOS>("windows");
  const [searchQuery, setSearchQuery] = useState("");
  const [openGuideIds, setOpenGuideIds] = useState<string[]>([
    ROLE_GUIDES[userRole].guides[0]?.id ?? "",
  ]);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [notifDone, setNotifDone] = useState(false);
  const [calendarDone, setCalendarDone] = useState(false);

  const icsUrl = `/api/calendar/${calendarToken}.ics`;
  const firstName = getFirstName(userName);
  const bundle = ROLE_GUIDES[viewedRole];

  // Auto-detect OS & notification status on mount
  useEffect(() => {
    const info = detectDevice();
    setDeviceInfo(info);
    setNotifOs(info.detailedOs);
    setCalendarOs(info.detailedOs);
    if (
      info.supportsPush &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      setNotifDone(true);
    }
    try {
      if (localStorage.getItem("egimu:guide-cal-synced") === "1") {
        setCalendarDone(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Press "/" to focus search
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Subtle entrance via GSAP (respects prefers-reduced-motion)
  const { contextSafe } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".guide-reveal", {
          y: 10,
          autoAlpha: 0,
          duration: 0.32,
          stagger: 0.045,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      });
    },
    { scope: containerRef }
  );

  const animatePanel = contextSafe((el: HTMLDivElement | null) => {
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.fromTo(
      el,
      { y: 6, autoAlpha: 0 },
      {
        y: 0,
        autoAlpha: 1,
        duration: 0.2,
        ease: "power2.out",
        overwrite: "auto",
        clearProps: "transform,opacity",
      }
    );
  });

  function handleNotifOsChange(nextOs: DetailedOS) {
    if (nextOs === notifOs) return;
    setNotifOs(nextOs);
    animatePanel(notifPanelRef.current);
  }

  function handleCalendarOsChange(nextOs: DetailedOS) {
    if (nextOs === calendarOs) return;
    setCalendarOs(nextOs);
    animatePanel(calendarPanelRef.current);
  }

  function handleAdminRoleViewChange(nextRole: UserRole) {
    setViewedRole(nextRole);
    setOpenGuideIds([ROLE_GUIDES[nextRole].guides[0]?.id ?? ""]);
    setOpenFaqId(null);
  }

  function handleCalendarSynced() {
    setCalendarDone(true);
    try {
      localStorage.setItem("egimu:guide-cal-synced", "1");
    } catch {
      // Ignore
    }
  }

  function toggleGuide(id: string) {
    setOpenGuideIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const showOverview = useMemo(() => {
    if (!normalizedQuery) return true;
    return bundle.overview.some((card) =>
      `${card.title} ${card.description}`.toLowerCase().includes(normalizedQuery)
    );
  }, [bundle.overview, normalizedQuery]);

  const showNotifSetup = useMemo(() => {
    if (!normalizedQuery) return true;
    return NOTIF_SEARCH_KEYWORDS.some(
      (kw) => kw.includes(normalizedQuery) || normalizedQuery.includes(kw)
    );
  }, [normalizedQuery]);

  const showCalendarSetup = useMemo(() => {
    if (!normalizedQuery) return true;
    return CALENDAR_SEARCH_KEYWORDS.some(
      (kw) => kw.includes(normalizedQuery) || normalizedQuery.includes(kw)
    );
  }, [normalizedQuery]);

  const filteredGuides = useMemo(() => {
    if (!normalizedQuery) return bundle.guides;
    return bundle.guides.filter((mod) => {
      const haystack = [
        mod.title,
        mod.summary,
        ...mod.keywords,
        ...mod.steps.flatMap((s) => [s.title, s.detail]),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [bundle.guides, normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return bundle.faqs;
    return bundle.faqs.filter((item) => {
      const haystack = [item.question, item.answer, ...item.keywords]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [bundle.faqs, normalizedQuery]);

  const hasAnyResults =
    showOverview ||
    showNotifSetup ||
    showCalendarSetup ||
    filteredGuides.length > 0 ||
    filteredFaqs.length > 0;

  const searchPlaceholder =
    viewedRole === "MENTEE"
      ? "Cari panduan: tugas menulis, review mentor, notifikasi, kalender..."
      : viewedRole === "MENTOR"
        ? "Cari panduan: absensi, review tugas, YouTube unlisted, kalender..."
        : "Cari panduan: whitelist, inspect, YouTube unlisted, kalender...";

  return (
    <div
      ref={containerRef}
      className="max-w-[820px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8"
    >
      {/* Header */}
      <header className="guide-reveal flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight text-foreground">
            Panduan Penggunaan
          </h1>
          <p className="text-[14px] text-muted-foreground leading-relaxed">
            Halo, {firstName}. {bundle.intro}
          </p>
        </div>

        <Link
          href="/dashboard?tour=1"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
          Putar Ulang Tur
        </Link>
      </header>

      {/* Search (+ Admin-only role view switcher) */}
      <div className="guide-reveal space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle-foreground"
            strokeWidth={1.6}
          />
          <Input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label="Cari panduan"
            className="h-9 pl-9 pr-14 bg-background"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full inline-flex items-center justify-center text-subtle-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.8} />
            </button>
          ) : (
            <kbd className="pointer-events-none hidden sm:inline-flex items-center rounded-[var(--radius-sm)] border border-border bg-secondary px-1.5 py-0.5 text-[11px] font-mono text-subtle-foreground absolute right-2.5 top-1/2 -translate-y-1/2">
              /
            </kbd>
          )}
        </div>

        {/* Only Admin can peek at Mentor / Mentee guides */}
        {isAdmin && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[12px] text-subtle-foreground mr-1 shrink-0">
              Lihat panduan untuk:
            </span>
            {(["ADMIN", "MENTOR", "MENTEE"] as UserRole[]).map((r) => {
              const active = viewedRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleAdminRoleViewChange(r)}
                  className={cn(
                    "egimu-press shrink-0 rounded-full border px-3 py-1 text-[12.5px] font-medium cursor-pointer transition-colors",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  {ROLE_LABELS[r]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!hasAnyResults ? (
        <div className="rounded-[var(--radius-lg)] border border-border bg-secondary/35 p-8 text-center space-y-3">
          <p className="text-[14px] font-medium text-foreground">
            Tidak ditemukan panduan untuk &ldquo;{searchQuery}&rdquo;.
          </p>
          <p className="text-[13px] text-muted-foreground">
            Coba gunakan kata kunci lebih singkat seperti &ldquo;tugas&rdquo;,
            &ldquo;review&rdquo;, &ldquo;notifikasi&rdquo;, atau
            &ldquo;kalender&rdquo;.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Reset pencarian
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section 1: Menu Overview */}
          {showOverview && (
            <section className="guide-reveal space-y-3">
              <div>
                <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                  Mengenal Menu
                </p>
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground mt-0.5">
                  Perbedaan Tiap Halaman di EgimuLMS
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {bundle.overview.map((card) => (
                  <Link
                    key={card.id}
                    href={card.href}
                    className="group rounded-[var(--radius)] border border-border bg-card p-3.5 hover:bg-secondary/40 transition-colors space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-foreground">
                        {card.title}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-subtle-foreground group-hover:text-foreground transition-colors shrink-0"
                        strokeWidth={1.7}
                      />
                    </div>
                    <p className="text-[12.5px] text-muted-foreground leading-relaxed">
                      {card.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Section 2: Main Guides */}
          {filteredGuides.length > 0 && (
            <section className="guide-reveal space-y-3">
              <div>
                <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                  Panduan Utama
                </p>
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground mt-0.5">
                  Fitur yang Paling Sering Digunakan
                </h2>
              </div>

              <div className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] divide-y divide-border overflow-hidden">
                {filteredGuides.map((mod) => (
                  <AccordionModuleRow
                    key={mod.id}
                    module={mod}
                    isOpen={
                      Boolean(normalizedQuery) || openGuideIds.includes(mod.id)
                    }
                    onToggle={() => toggleGuide(mod.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Section 3: Standalone Notifications Setup */}
          {showNotifSetup && (
            <section className="guide-reveal space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                    Pengaturan Perangkat
                  </p>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground mt-0.5 flex items-center gap-2">
                    <BellRing
                      className="h-4 w-4 text-primary"
                      strokeWidth={1.7}
                    />
                    Aktifkan Notifikasi
                  </h2>
                </div>
                {notifDone && (
                  <Badge tone="green">
                    <Check className="h-3 w-3" strokeWidth={2.2} />
                    Sudah aktif
                  </Badge>
                )}
              </div>

              <div className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-4 sm:p-5 space-y-5">
                <p className="text-[13.5px] text-muted-foreground leading-relaxed">
                  Aktifkan notifikasi agar kamu langsung mendapat pemberitahuan
                  saat ada jadwal kelas baru, balasan komentar, atau hasil
                  review tugas tanpa perlu sering membuka portal. Jika kamu
                  menggunakan HP dan laptop, aktifkan pada masing-masing
                  perangkat yang ingin menerima pengingat.
                </p>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-subtle-foreground">
                    <span>
                      Langkah untuk{" "}
                      <strong className="font-medium text-foreground">
                        {OS_META[notifOs].label}
                      </strong>{" "}
                      (kamu dapat memilih perangkat lain):
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Perangkat ini
                    </span>
                  </div>
                  <GuideOsSwitcher
                    value={notifOs}
                    detectedOs={deviceInfo?.detailedOs ?? null}
                    onChange={handleNotifOsChange}
                  />
                </div>

                <div ref={notifPanelRef}>
                  <NotificationSetupWidget
                    selectedOs={notifOs}
                    deviceInfo={deviceInfo}
                    onActivated={() => setNotifDone(true)}
                  />
                </div>
              </div>
            </section>
          )}

          {/* Section 4: Standalone Calendar Sync */}
          {showCalendarSetup && (
            <section className="guide-reveal space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                    Pengaturan Perangkat
                  </p>
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground mt-0.5 flex items-center gap-2">
                    <Calendar
                      className="h-4 w-4 text-primary"
                      strokeWidth={1.7}
                    />
                    Sambungkan Jadwal ke Kalender
                  </h2>
                </div>
                {calendarDone && (
                  <Badge tone="green">
                    <Check className="h-3 w-3" strokeWidth={2.2} />
                    Sudah disalin / ditambahkan
                  </Badge>
                )}
              </div>

              <div className="rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)] p-4 sm:p-5 space-y-5">
                <div className="space-y-2 text-[13.5px] text-muted-foreground leading-relaxed">
                  <p>
                    Sambungkan jadwal kelas ke aplikasi kalender yang biasa kamu
                    pakai (Google Calendar, Apple Calendar, atau Outlook) agar
                    semua jam kelas langsung tampil di HP atau laptopmu, dan
                    otomatis diperbarui jika ada perubahan jadwal.
                  </p>
                  <p className="text-foreground/90">
                    <strong className="font-medium text-foreground">
                      Cukup atur sekali saja
                    </strong>
                    —tidak perlu diulang di semua perangkat. Selama HP dan
                    laptopmu menggunakan akun yang sama (misalnya akun Google
                    atau Apple ID yang sama), jadwal akan otomatis tampil di
                    semuanya.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-subtle-foreground">
                    <span>
                      Langkah untuk{" "}
                      <strong className="font-medium text-foreground">
                        {OS_META[calendarOs].label}
                      </strong>{" "}
                      (kamu dapat memilih perangkat lain):
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      Perangkat ini
                    </span>
                  </div>
                  <GuideOsSwitcher
                    value={calendarOs}
                    detectedOs={deviceInfo?.detailedOs ?? null}
                    onChange={handleCalendarOsChange}
                  />
                </div>

                <div ref={calendarPanelRef}>
                  <CalendarSyncWidget
                    selectedOs={calendarOs}
                    deviceInfo={deviceInfo}
                    icsUrl={icsUrl}
                    onSynced={handleCalendarSynced}
                  />
                </div>
              </div>
            </section>
          )}

          {/* Section 5: Troubleshooting */}
          {filteredFaqs.length > 0 && (
            <section className="guide-reveal space-y-3">
              <div>
                <p className="text-[11.5px] font-medium uppercase tracking-[0.04em] text-subtle-foreground">
                  Kendala Umum
                </p>
                <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-foreground mt-0.5">
                  Pertanyaan yang Sering Muncul
                </h2>
              </div>

              <div className="rounded-[var(--radius-lg)] border border-border bg-card divide-y divide-border overflow-hidden">
                {filteredFaqs.map((faq) => {
                  const isOpen =
                    Boolean(normalizedQuery) || openFaqId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                        className="w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-3.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
                      >
                        <span className="text-[13.5px] font-medium text-foreground">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-subtle-foreground transition-transform duration-200",
                            isOpen && "rotate-180 text-foreground"
                          )}
                          strokeWidth={1.7}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 text-[13px] text-muted-foreground leading-relaxed">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Calm Support Footer */}
      <footer className="guide-reveal pt-4 border-t border-[var(--border-subtle)] text-[12.5px] text-subtle-foreground flex flex-wrap items-center justify-between gap-2">
        <span>
          Masih membutuhkan bantuan? Hubungi{" "}
          <a
            href="mailto:lms-support@egimu.com"
            className="text-foreground hover:underline font-medium"
          >
            lms-support@egimu.com
          </a>
        </span>
        <span>EgimuLMS · Panduan</span>
      </footer>
    </div>
  );
}

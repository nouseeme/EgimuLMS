"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(app)/notifications/actions";
import { PushSubscribeButton } from "./push-subscribe-button";

export interface TopbarNotificationDTO {
  id: string;
  title: string;
  message: string;
  targetUrl: string;
  isRead: boolean;
  createdAtIso: string;
}

export function NotificationBellPopover({
  items,
}: {
  items: TopbarNotificationDTO[];
}) {
  const [open, setOpen] = useState(false);
  const [optimisticReadIds, setOptimisticReadIds] = useState<Set<string>>(
    () => new Set()
  );
  const [isPending, startTransition] = useTransition();
  const closeTimer = useRef<number | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const resolvedItems = items.map((item) =>
    optimisticReadIds.has(item.id) ? { ...item, isRead: true } : item
  );
  const unreadCount = resolvedItems.filter((i) => !i.isRead).length;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function canHoverPointer() {
    return (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
  }

  function openNow() {
    if (!canHoverPointer()) return;
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setOpen(true);
  }

  function scheduleClose() {
    if (!canHoverPointer()) return;
    closeTimer.current = window.setTimeout(() => setOpen(false), 180);
  }

  function handleMarkAll() {
    setOptimisticReadIds((prev) => {
      const next = new Set(prev);
      for (const item of items) next.add(item.id);
      return next;
    });
    startTransition(async () => {
      await markAllNotificationsReadAction();
    });
  }

  function handleClickItem(id: string, isRead: boolean) {
    setOpen(false);
    if (!isRead) {
      setOptimisticReadIds((prev) => {
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      startTransition(async () => {
        await markNotificationReadAction(id);
      });
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={openNow}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        id="tour-notifications"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifikasi"
        className="egimu-press relative h-8 w-8 rounded-[var(--radius-sm)] inline-flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
      >
        <Bell className="h-4 w-4" strokeWidth={1.6} />
        {unreadCount > 0 && (
          <span
            className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-background"
            aria-label={`${unreadCount} notifikasi belum dibaca`}
          />
        )}
      </button>

      {open && (
        <div
          className="egimu-popover-enter origin-top-right absolute right-0 top-full mt-1.5 w-[330px] max-w-[92vw] rounded-[var(--radius)] bg-popover shadow-[var(--shadow-popover)] z-50 overflow-hidden"
          onMouseEnter={openNow}
          onMouseLeave={scheduleClose}
        >
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold text-foreground">
                Notifikasi
              </span>
              {unreadCount > 0 && (
                <span className="rounded-[var(--radius-sm)] bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)] px-1.5 py-0.5 text-[11px] font-medium">
                  {unreadCount} baru
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
                Tandai dibaca
              </button>
            )}
          </div>

          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {resolvedItems.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                Belum ada notifikasi.
              </p>
            ) : (
              resolvedItems.map((n) => (
                <Link
                  key={n.id}
                  href={n.targetUrl}
                  onClick={() => handleClickItem(n.id, n.isRead)}
                  className={cn(
                    "block px-3.5 py-2.5 hover:bg-secondary/60 transition-colors",
                    !n.isRead && "bg-[var(--badge-blue-bg)]/45"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-medium text-foreground leading-snug">
                      {n.title}
                    </p>
                    {!n.isRead && (
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    )}
                  </div>
                  <p className="text-[12px] text-muted-foreground mt-0.5 leading-snug line-clamp-2">
                    {n.message}
                  </p>
                </Link>
              ))
            )}
          </div>

          <PushSubscribeButton />
        </div>
      )}
    </div>
  );
}

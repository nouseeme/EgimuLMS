"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleMaterialProgressAction } from "@/app/(app)/materials/progress-actions";

export function MaterialProgressToggle({
  materialId,
  materialType,
  initialCompleted,
  revalidateTargets,
  videoIframeId,
}: {
  materialId: string;
  materialType: "MATERI" | "VIDEO";
  initialCompleted: boolean;
  revalidateTargets?: string[];
  videoIframeId?: string;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [unlocked, setUnlocked] = useState(initialCompleted);
  const [livePct, setLivePct] = useState<number>(initialCompleted ? 100 : 0);
  const [isPending, startTransition] = useTransition();
  const autoMarkedRef = useRef(initialCompleted);
  const manuallyUncheckedRef = useRef(false);

  const doneLabel =
    materialType === "VIDEO" ? "Sudah ditonton" : "Sudah dibaca";
  const undoLabel =
    materialType === "VIDEO"
      ? "Tandai sudah ditonton"
      : "Tandai sudah dibaca";
  const lockedLabel =
    materialType === "VIDEO" ? "Belum ditonton" : "Belum dibaca";

  function triggerAutoComplete() {
    if (autoMarkedRef.current || manuallyUncheckedRef.current) return;
    autoMarkedRef.current = true;
    setUnlocked(true);
    setCompleted(true);
    setLivePct(100);
    startTransition(async () => {
      try {
        await toggleMaterialProgressAction({
          materialId,
          completed: true,
          revalidateTargets,
        });
      } catch {
        // Non-blocking auto-mark
      }
    });
  }

  // Track reading scroll progress; auto-unlock & mark done at >= 90%
  useEffect(() => {
    if (materialType !== "MATERI") return;

    function checkScroll() {
      const docEl = document.documentElement;
      const totalHeight = docEl.scrollHeight;
      if (totalHeight <= 0) return;
      const ratio = Math.min(
        1,
        (window.scrollY + window.innerHeight) / totalHeight
      );
      const pct = Math.round(ratio * 100);
      setLivePct((prev) => (completed ? 100 : Math.max(prev, pct)));
      if (
        ratio >= 0.9 &&
        !autoMarkedRef.current &&
        !manuallyUncheckedRef.current
      ) {
        triggerAutoComplete();
      }
    }

    const shortTimer = window.setTimeout(() => {
      checkScroll();
    }, 3000);

    window.addEventListener("scroll", checkScroll, { passive: true });
    return () => {
      window.clearTimeout(shortTimer);
      window.removeEventListener("scroll", checkScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materialType, materialId, completed]);

  // Track YouTube playback progress locally via postMessage; auto-unlock & mark done at >= 90%
  useEffect(() => {
    if (materialType !== "VIDEO" || !videoIframeId) {
      return;
    }

    let duration = 0;

    function requestListening() {
      const iframe = document.getElementById(
        videoIframeId!
      ) as HTMLIFrameElement | null;
      if (!iframe?.contentWindow) return;
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: "listening", id: videoIframeId }),
        "https://www.youtube.com"
      );
    }

    function onMessage(e: MessageEvent) {
      if (
        typeof e.origin !== "string" ||
        !e.origin.includes("youtube.com")
      ) {
        return;
      }
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        if (data?.event === "infoDelivery" && data?.info) {
          if (typeof data.info.duration === "number" && data.info.duration > 0) {
            duration = data.info.duration;
          }
          if (typeof data.info.currentTime === "number" && duration > 0) {
            const ratio = Math.min(1, data.info.currentTime / duration);
            const pct = Math.round(ratio * 100);
            setLivePct((prev) => (completed ? 100 : Math.max(prev, pct)));
            if (
              ratio >= 0.9 &&
              !autoMarkedRef.current &&
              !manuallyUncheckedRef.current
            ) {
              triggerAutoComplete();
            }
          }
          if (
            data.info.playerState === 0 &&
            !autoMarkedRef.current &&
            !manuallyUncheckedRef.current
          ) {
            triggerAutoComplete();
          }
        }
      } catch {
        // Ignore non-JSON messages
      }
    }

    window.addEventListener("message", onMessage);
    const t1 = window.setTimeout(requestListening, 800);
    const t2 = window.setTimeout(requestListening, 2500);

    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materialType, videoIframeId, materialId, completed]);

  function handleToggle() {
    if (!unlocked) return;
    const next = !completed;
    setCompleted(next);
    if (next) {
      autoMarkedRef.current = true;
      manuallyUncheckedRef.current = false;
      setLivePct(100);
    } else {
      manuallyUncheckedRef.current = true;
      setLivePct(0);
    }
    startTransition(async () => {
      try {
        await toggleMaterialProgressAction({
          materialId,
          completed: next,
          revalidateTargets,
        });
      } catch {
        setCompleted(!next);
        toast.error("Gagal memperbarui status.");
      }
    });
  }

  const displayPct = completed ? 100 : livePct;

  return (
    <div className="flex flex-col items-end gap-1.5 shrink-0">
      <button
        type="button"
        disabled={isPending || !unlocked}
        onClick={handleToggle}
        title={
          unlocked
            ? undefined
            : materialType === "VIDEO"
              ? "Otomatis terbuka setelah menonton minimal 90% video"
              : "Otomatis terbuka setelah membaca minimal 90% materi"
        }
        className={cn(
          "egimu-press inline-flex items-center gap-1.5 rounded-[var(--radius)] border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
          !unlocked
            ? "border-border bg-secondary/50 text-subtle-foreground cursor-not-allowed"
            : completed
              ? "border-[var(--badge-green-border)] bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] cursor-pointer disabled:opacity-60"
              : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer disabled:opacity-60"
        )}
      >
        {!unlocked ? (
          <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
        ) : completed ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        ) : (
          <Circle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
        )}
        <span>
          {!unlocked ? lockedLabel : completed ? doneLabel : undoLabel}
        </span>
      </button>

      {/* Per-item live progress bar */}
      <div className="w-full min-w-[140px] flex items-center gap-2">
        <div className="flex-1 h-1 rounded-full bg-border/80 overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-200",
              completed ? "bg-[var(--badge-green-fg)]" : "bg-primary"
            )}
            style={{ width: `${displayPct}%` }}
          />
        </div>
        <span className="text-[10.5px] text-subtle-foreground tabular-nums">
          {displayPct}%
        </span>
      </div>
    </div>
  );
}

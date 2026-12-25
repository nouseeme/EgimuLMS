"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Laptop, Monitor, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/select";
import type { DetailedOS } from "@/lib/device";
import { OS_META } from "./guide-data";

gsap.registerPlugin(useGSAP);

const OS_ORDER: DetailedOS[] = ["ios", "android", "macos", "windows"];

function OsIcon({ os }: { os: DetailedOS }) {
  if (os === "ios" || os === "android") {
    return <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />;
  }
  if (os === "macos") {
    return <Laptop className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />;
  }
  return <Monitor className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />;
}

export function GuideOsSwitcher({
  value,
  detectedOs,
  onChange,
}: {
  value: DetailedOS;
  detectedOs: DetailedOS | null;
  onChange: (os: DetailedOS) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<DetailedOS, HTMLButtonElement | null>>({
    ios: null,
    android: null,
    macos: null,
    windows: null,
  });

  const { contextSafe } = useGSAP(
    () => {
      const btn = btnRefs.current[value];
      if (btn && pillRef.current) {
        gsap.set(pillRef.current, {
          x: btn.offsetLeft,
          y: btn.offsetTop,
          width: btn.offsetWidth,
          height: btn.offsetHeight,
          autoAlpha: 1,
        });
      }
    },
    { scope: listRef }
  );

  const movePill = contextSafe((targetOs: DetailedOS, immediate = false) => {
    const btn = btnRefs.current[targetOs];
    if (!btn || !pillRef.current) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (immediate || prefersReduced) {
      gsap.set(pillRef.current, {
        x: btn.offsetLeft,
        y: btn.offsetTop,
        width: btn.offsetWidth,
        height: btn.offsetHeight,
        autoAlpha: 1,
      });
      return;
    }

    gsap.to(pillRef.current, {
      x: btn.offsetLeft,
      y: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
      autoAlpha: 1,
      duration: 0.28,
      ease: "power3.out",
      overwrite: "auto",
    });
  });

  useEffect(() => {
    movePill(value, false);
  }, [value, movePill]);

  useEffect(() => {
    function handleResize() {
      movePill(value, true);
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [value, movePill]);

  return (
    <>
      {/* Mobile: Native radio dropdown */}
      <div className="sm:hidden">
        <Select
          value={value}
          onChange={(e) => onChange(e.target.value as DetailedOS)}
          aria-label="Pilih sistem operasi perangkat"
          className="h-9 text-[13px] font-medium py-0"
        >
          {OS_ORDER.map((os) => (
            <option key={os} value={os}>
              {OS_META[os].label}
              {detectedOs === os ? " (Perangkat ini)" : ""}
            </option>
          ))}
        </Select>
      </div>

      {/* Desktop/Tablet: Animated 4-pill switcher */}
      <div
        ref={listRef}
        role="tablist"
        aria-label="Pilih sistem operasi perangkat"
        className="hidden sm:grid relative grid-cols-4 gap-1 rounded-[var(--radius)] bg-secondary p-1"
      >
      <div
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-[calc(var(--radius)-2px)] bg-background shadow-[var(--shadow-xs)] opacity-0"
      />

      {OS_ORDER.map((os) => {
        const active = value === os;
        const isCurrentDevice = detectedOs === os;
        return (
          <button
            key={os}
            ref={(el) => {
              btnRefs.current[os] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(os)}
            className={cn(
              "egimu-press relative z-10 flex items-center justify-center gap-1.5 rounded-[calc(var(--radius)-2px)] px-2.5 py-1.5 text-[12.5px] font-medium cursor-pointer transition-colors",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <OsIcon os={os} />
            <span className="truncate">{OS_META[os].label}</span>
            {isCurrentDevice && (
              <span
                title="Perangkat yang sedang kamu pakai"
                className="h-1.5 w-1.5 rounded-full bg-primary shrink-0"
              />
            )}
          </button>
        );
      })}
      </div>
    </>
  );
}

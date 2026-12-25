export type DeviceOS = "ios" | "android" | "desktop";
export type DetailedOS = "ios" | "android" | "macos" | "windows";

export interface DeviceInfo {
  os: DeviceOS;
  detailedOs: DetailedOS;
  isMac: boolean;
  isWindows: boolean;
  isStandalonePwa: boolean;
  supportsPush: boolean;
}

export function detectDevice(): DeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      os: "desktop",
      detailedOs: "windows",
      isMac: false,
      isWindows: true,
      isStandalonePwa: false,
      supportsPush: false,
    };
  }

  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMac = !isIOS && /Macintosh|Mac OS X/i.test(ua);
  const isWindows = !isIOS && !isAndroid && /Windows/i.test(ua);

  const os: DeviceOS = isIOS ? "ios" : isAndroid ? "android" : "desktop";
  const detailedOs: DetailedOS = isIOS
    ? "ios"
    : isAndroid
      ? "android"
      : isMac
        ? "macos"
        : "windows";

  const isStandalonePwa =
    Boolean(window.matchMedia?.("(display-mode: standalone)").matches) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  const supportsPush =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  return { os, detailedOs, isMac, isWindows, isStandalonePwa, supportsPush };
}

export function buildCalendarUrls(icsUrl: string) {
  let resolvedHttp = icsUrl;
  let isLocalhost = false;
  try {
    const parsed = new URL(
      icsUrl,
      typeof window !== "undefined" ? window.location.origin : "https://lms.egimu.com"
    );
    if (typeof window !== "undefined") {
      resolvedHttp = `${window.location.origin}${parsed.pathname}`;
      isLocalhost =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
    } else {
      resolvedHttp = parsed.toString();
    }
  } catch {
    resolvedHttp = icsUrl;
  }

  const appleWebcalUrl = resolvedHttp.replace(/^https?:\/\//i, "webcal://");
  const googleCalendarUrl = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(
    appleWebcalUrl
  )}`;

  return {
    resolvedHttp,
    appleWebcalUrl,
    googleCalendarUrl,
    isLocalhost,
  };
}

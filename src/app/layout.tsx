import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://lms.egimu.com";
const SITE_TITLE = "EgimuLMS — LMS & Manajemen Mentor";
const SITE_DESCRIPTION =
  "Kelola ruang kelas, review esai mentee, absensi peserta, dan tracking jam kerja mentor dalam satu portal.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: "%s · EgimuLMS",
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(APP_URL),
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: APP_URL,
    siteName: "EgimuLMS",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-dvh bg-background text-foreground antialiased selection:bg-[var(--badge-blue-bg)] selection:text-primary">
        {children}
        <Toaster
          position="bottom-right"
          mobileOffset={{
            bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))",
            left: "1rem",
            right: "1rem",
          }}
          toastOptions={{
            className:
              "border border-border bg-background text-foreground shadow-[var(--shadow-popover)] rounded-[var(--radius)] text-[13px]",
          }}
        />
      </body>
    </html>
  );
}

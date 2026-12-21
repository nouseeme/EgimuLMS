import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EgimuLMS — Mentoring Beasiswa Turki",
    template: "%s · EgimuLMS",
  },
  description:
    "Cohort & Mentoring LMS Portal untuk program persiapan beasiswa Turki YTB & TDV.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://lms.egimu.com"
  ),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-[var(--badge-blue-bg)] selection:text-primary">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            className:
              "border border-border bg-background text-foreground shadow-[var(--shadow-popover)] rounded-[var(--radius)] text-[13px]",
          }}
        />
      </body>
    </html>
  );
}

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { HomeClient } from "@/components/home/home-client";

export const metadata = {
  title: "EgimuLMS — LMS & Manajemen Mentor untuk Program Pendampingan",
  description:
    "Kelola ruang kelas, review esai mentee, absensi peserta, dan tracking jam kerja mentor dalam satu portal.",
  openGraph: {
    title: "EgimuLMS — LMS & Manajemen Mentor untuk Program Pendampingan",
    description:
      "Kelola ruang kelas, review esai mentee, absensi peserta, dan tracking jam kerja mentor dalam satu portal.",
  },
  twitter: {
    card: "summary_large_image",
    title: "EgimuLMS — LMS & Manajemen Mentor untuk Program Pendampingan",
    description:
      "Kelola ruang kelas, review esai mentee, absensi peserta, dan tracking jam kerja mentor dalam satu portal.",
  },
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role !== "ADMIN" && !user.hasCompletedOnboarding) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }

  return <HomeClient />;
}

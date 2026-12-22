import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { HomeClient } from "@/components/home/home-client";

export const metadata = {
  title: "EgimuLMS — Portal Kelas Mentoring & Beasiswa",
  description:
    "Kelola jadwal kelas, absensi, materi belajar, dan review esai mentee di satu portal.",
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

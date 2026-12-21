import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { HomeClient } from "@/components/home/home-client";

export const metadata = {
  title: "EgimuLMS — Portal Mentoring & Cohort Learning",
  description:
    "Ruang kerja terpadu untuk program mentoring berbasis cohort: kelas grup & privat, review dokumen inline, absensi sesi, resource library, dan manajemen akses privat.",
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

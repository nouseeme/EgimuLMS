import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import {
  MenteeOnboardingForm,
  MentorOnboardingForm,
} from "./onboarding-forms";

export const metadata = {
  title: "Lengkapi Profil",
};

export default async function OnboardingPage() {
  const user = await requireUser({ allowIncompleteOnboarding: true });

  if (user.role === "ADMIN") {
    redirect("/dashboard");
  }

  return (
    <div className="max-w-[680px] mx-auto px-6 py-10">
      {user.role === "MENTOR" ? (
        <MentorOnboardingForm defaultName={user.name} email={user.email} />
      ) : (
        <MenteeOnboardingForm defaultName={user.name} email={user.email} />
      )}
    </div>
  );
}

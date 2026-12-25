import { requireUser } from "@/lib/auth";
import { GuideClient } from "@/components/guide/guide-client";

export const metadata = {
  title: "Panduan Penggunaan",
};

export default async function GuidePage() {
  const user = await requireUser();

  return (
    <GuideClient
      userName={user.name}
      userRole={user.role}
      calendarToken={user.calendarToken}
    />
  );
}

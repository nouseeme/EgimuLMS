import { eq } from "drizzle-orm";
import { getDb, menteeProfiles, mentorProfiles, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { ProfileClient } from "./profile-client";

export const metadata = {
  title: "Profil Saya",
};

export default async function ProfilePage() {
  const sessionUser = await requireUser();
  const db = await getDb();

  const [[userRow], [menteeRow], [mentorRow]] = await Promise.all([
    db
      .select({
        name: users.name,
        email: users.email,
        role: users.role,
        image: users.image,
        googleImage: users.googleImage,
      })
      .from(users)
      .where(eq(users.id, sessionUser.id))
      .limit(1),
    db
      .select()
      .from(menteeProfiles)
      .where(eq(menteeProfiles.userId, sessionUser.id))
      .limit(1),
    db
      .select()
      .from(mentorProfiles)
      .where(eq(mentorProfiles.userId, sessionUser.id))
      .limit(1),
  ]);

  return (
    <ProfileClient
      user={{
        name: userRow?.name ?? sessionUser.name,
        email: userRow?.email ?? sessionUser.email,
        role: userRow?.role ?? sessionUser.role,
        image: userRow?.image ?? null,
        googleImage: userRow?.googleImage ?? null,
      }}
      menteeProfile={
        menteeRow
          ? {
              phone: menteeRow.phone,
              educationLevel: menteeRow.educationLevel,
              schoolOrUniversity: menteeRow.schoolOrUniversity,
              major: menteeRow.major,
              graduationYear: menteeRow.graduationYear,
              gradeSource: menteeRow.gradeSource,
              lastGrade: menteeRow.lastGrade,
              targetScholarship: menteeRow.targetScholarship,
              targetDegree: menteeRow.targetDegree,
              targetMajor: menteeRow.targetMajor,
              targetUniversity: menteeRow.targetUniversity,
            }
          : null
      }
      mentorProfile={
        mentorRow
          ? {
              phone: mentorRow.phone,
              university: mentorRow.university,
              major: mentorRow.major,
              domicile: mentorRow.domicile,
              arrivalYear: mentorRow.arrivalYear,
              scholarshipStatus: mentorRow.scholarshipStatus,
            }
          : null
      }
    />
  );
}

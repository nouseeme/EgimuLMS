import {
  allowedEmails,
  classes,
  classMembers,
  classSessions,
  getDb,
  menteeProfiles,
  mentorProfiles,
  users,
} from "@/db";
import { requireUser } from "@/lib/auth";
import {
  UsersDirectoryClient,
  type AdminRow,
  type MenteeRow,
  type MentorRow,
  type WhitelistRow,
} from "./users-directory-client";

export const metadata = {
  title: "Direktori Pengguna",
};

export default async function AdminUsersPage() {
  const currentAdmin = await requireUser({ roles: ["ADMIN"] });
  const db = await getDb();

  const [
    allUsers,
    allMenteeProfiles,
    allMentorProfiles,
    allClasses,
    allMembers,
    allSessions,
    allWhitelist,
  ] = await Promise.all([
    db.select().from(users),
    db.select().from(menteeProfiles),
    db.select().from(mentorProfiles),
    db.select().from(classes),
    db.select().from(classMembers),
    db.select().from(classSessions),
    db.select().from(allowedEmails),
  ]);

  const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
  const menteeProfMap = new Map(allMenteeProfiles.map((p) => [p.userId, p]));
  const mentorProfMap = new Map(allMentorProfiles.map((p) => [p.userId, p]));
  const registeredEmails = new Set(
    allUsers.map((u) => u.email.toLowerCase())
  );

  const mentors: MentorRow[] = allUsers
    .filter((u) => u.role === "MENTOR")
    .map((u) => {
      const prof = mentorProfMap.get(u.id);
      const totalHours = allSessions
        .filter((s) => s.mentorId === u.id && s.status === "COMPLETED")
        .reduce((acc, s) => acc + s.totalHours, 0);
      const classNames = allMembers
        .filter((m) => m.userId === u.id)
        .map((m) => classMap.get(m.classId))
        .filter((n): n is string => Boolean(n));

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        domicile: prof?.domicile ?? "",
        university: prof?.university ?? "",
        major: prof?.major ?? "",
        arrivalYear: prof?.arrivalYear ?? null,
        scholarshipStatus: prof?.scholarshipStatus ?? "",
        totalHours,
        classNames,
      };
    });

  const mentees: MenteeRow[] = allUsers
    .filter((u) => u.role === "MENTEE")
    .map((u) => {
      const prof = menteeProfMap.get(u.id);
      const classNames = allMembers
        .filter((m) => m.userId === u.id)
        .map((m) => classMap.get(m.classId))
        .filter((n): n is string => Boolean(n));

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        educationLevel: prof?.educationLevel ?? "",
        schoolOrUniversity: prof?.schoolOrUniversity ?? "",
        lastGrade: prof?.lastGrade ?? "",
        targetScholarship: prof?.targetScholarship ?? "",
        targetDegree: prof?.targetDegree ?? "",
        targetMajor: prof?.targetMajor ?? "",
        classNames,
        hasCompletedOnboarding: u.hasCompletedOnboarding,
      };
    });

  const admins: AdminRow[] = allUsers
    .filter((u) => u.role === "ADMIN")
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
    }));

  const whitelist: WhitelistRow[] = allWhitelist.map((w) => ({
    id: w.id,
    email: w.email,
    role: w.role,
    defaultClassNames: w.defaultClassIds
      .map((id) => classMap.get(id))
      .filter((n): n is string => Boolean(n)),
    registered: registeredEmails.has(w.email.toLowerCase()),
  }));

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <UsersDirectoryClient
        currentAdminId={currentAdmin.id}
        admins={admins}
        mentors={mentors}
        mentees={mentees}
        whitelist={whitelist}
      />
    </div>
  );
}

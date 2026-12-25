import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type UserRole = "ADMIN" | "MENTOR" | "MENTEE";
export type ProgramType = "YTB" | "TDV" | "GENERAL";
export type EducationLevel = "SMA" | "S1" | "S2";
export type GradeSource = "IJAZAH" | "RAPOR" | "TRANSKRIP";
export type ScholarshipTarget = "YTB" | "TDV";
export type MentorScholarshipStatus = "YTB" | "TDV" | "ALUMNI" | "MANDIRI";
export type AttendanceStatus = "PRESENT" | "LATE" | "EXCUSED" | "ABSENT";
export type SubmissionStatus = "DRAFT" | "SUBMITTED" | "REVISION" | "APPROVED";

// ============================================================================
// 1. Auth, Whitelist & Profiles
// ============================================================================
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  googleImage: text("google_image"),
  role: text("role").$type<UserRole>().notNull().default("MENTEE"),
  calendarToken: text("calendar_token").notNull().unique(),
  hasCompletedTour: boolean("has_completed_tour").notNull().default(false),
  hasCompletedOnboarding: boolean("has_completed_onboarding")
    .notNull()
    .default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
});

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const verifications = pgTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const allowedEmails = pgTable("allowed_emails", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  role: text("role").$type<UserRole>().notNull().default("MENTEE"),
  defaultClassIds: text("default_class_ids").array().notNull().default([]),
  invitedBy: text("invited_by").references(() => users.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const menteeProfiles = pgTable("mentee_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  phone: text("phone").notNull(),
  educationLevel: text("education_level").$type<EducationLevel>().notNull(),
  schoolOrUniversity: text("school_or_university").notNull(),
  major: text("major").notNull(),
  graduationYear: integer("graduation_year").notNull(),
  gradeSource: text("grade_source").$type<GradeSource>().notNull(),
  lastGrade: text("last_grade").notNull(),
  targetScholarship: text("target_scholarship")
    .$type<ScholarshipTarget>()
    .notNull(),
  targetDegree: text("target_degree").notNull(),
  targetMajor: text("target_major").notNull(),
  targetUniversity: text("target_university").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const mentorProfiles = pgTable("mentor_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  phone: text("phone").notNull(),
  university: text("university").notNull(),
  major: text("major").notNull(),
  domicile: text("domicile").notNull(),
  arrivalYear: integer("arrival_year").notNull(),
  scholarshipStatus: text("scholarship_status")
    .$type<MentorScholarshipStatus>()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ============================================================================
// 2. Classes, Sessions & Attendance (Sesi -> Jam -> Absensi)
// ============================================================================
export const classes = pgTable("classes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  program: text("program").$type<ProgramType>().notNull().default("YTB"),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const classMembers = pgTable(
  "class_members",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleInClass: text("role_in_class")
      .$type<"MENTOR" | "MENTEE">()
      .notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.classId, table.userId] })]
);

export const classSessions = pgTable("class_sessions", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  mentorId: text("mentor_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  title: text("title").notNull(),
  totalHours: integer("total_hours").notNull().default(2),
  status: text("status")
    .$type<"UPCOMING" | "COMPLETED">()
    .notNull()
    .default("UPCOMING"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessionSlots = pgTable("session_slots", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => classSessions.id, { onDelete: "cascade" }),
  hourIndex: integer("hour_index").notNull(),
  startTimeUtc: timestamp("start_time_utc", { withTimezone: true }).notNull(),
  endTimeUtc: timestamp("end_time_utc", { withTimezone: true }).notNull(),
  breakEndUtc: timestamp("break_end_utc", { withTimezone: true }).notNull(),
  meetLink: text("meet_link").notNull().default(""),
});

export const sessionSlotAttendance = pgTable(
  "session_slot_attendance",
  {
    slotId: text("slot_id")
      .notNull()
      .references(() => sessionSlots.id, { onDelete: "cascade" }),
    menteeId: text("mentee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<AttendanceStatus>()
      .notNull()
      .default("PRESENT"),
    note: text("note").default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.slotId, table.menteeId] })]
);

// ============================================================================
// 3. Materials & Resource Library (Single Source of Truth)
// ============================================================================
export const materials = pgTable("materials", {
  id: text("id").primaryKey(),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  type: text("type").$type<"MATERI" | "VIDEO">().notNull().default("MATERI"),
  title: text("title").notNull(),
  content: jsonb("content").$type<unknown[]>().notNull().default([]),
  youtubeUrl: text("youtube_url"),
  youtubeVideoId: text("youtube_video_id"),
  tags: text("tags").array().notNull().default([]),
  isShared: boolean("is_shared").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const classMaterials = pgTable(
  "class_materials",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    materialId: text("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    orderIndex: integer("order_index").notNull().default(0),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.classId, table.materialId] })]
);

export const materialProgress = pgTable(
  "material_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    materialId: text("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.materialId] })]
);

// ============================================================================
// 4. Assignments (WRITING & CHECKLIST) & Comments (Max 2 Levels + @mention)
// ============================================================================
export const assignments = pgTable("assignments", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  type: text("type").$type<"WRITING" | "CHECKLIST">().notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  templateContent: jsonb("template_content").$type<unknown[]>(),
  dueDateUtc: timestamp("due_date_utc", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const submissions = pgTable(
  "submissions",
  {
    id: text("id").primaryKey(),
    assignmentId: text("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    menteeId: text("mentee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: jsonb("content").$type<unknown[]>().notNull().default([]),
    inlineComments: jsonb("inline_comments")
      .$type<unknown[]>()
      .notNull()
      .default([]),
    status: text("status")
      .$type<SubmissionStatus>()
      .notNull()
      .default("DRAFT"),
    lastReviewedBy: text("last_reviewed_by").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("submissions_assignment_mentee_idx").on(
      table.assignmentId,
      table.menteeId
    ),
  ]
);

export const checklistItems = pgTable("checklist_items", {
  id: text("id").primaryKey(),
  assignmentId: text("assignment_id")
    .notNull()
    .references(() => assignments.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
});

export const checklistCompletions = pgTable(
  "checklist_completions",
  {
    checklistItemId: text("checklist_item_id")
      .notNull()
      .references(() => checklistItems.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.checklistItemId, table.userId] })]
);

export const comments = pgTable("comments", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  materialId: text("material_id").references(() => materials.id, {
    onDelete: "cascade",
  }),
  assignmentId: text("assignment_id").references(() => assignments.id, {
    onDelete: "cascade",
  }),
  parentId: text("parent_id"),
  mentionedUserIds: text("mentioned_user_ids").array().notNull().default([]),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ============================================================================
// 5. Personal Tasks, Announcements, Notifications & Web Push
// ============================================================================
export const personalTasks = pgTable("personal_tasks", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  dueDateUtc: timestamp("due_date_utc", { withTimezone: true }),
  isCompleted: boolean("is_completed").notNull().default(false),
});

export const announcements = pgTable("announcements", {
  id: text("id").primaryKey(),
  authorId: text("author_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  targetUrl: text("target_url").notNull().default("/dashboard"),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

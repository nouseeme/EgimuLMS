import type { PGlite } from "@electric-sql/pglite";
import type { PgDatabase } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export const PREVIEW_DDL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT,
  google_image TEXT,
  role TEXT NOT NULL DEFAULT 'MENTEE',
  calendar_token TEXT NOT NULL UNIQUE,
  has_completed_tour BOOLEAN NOT NULL DEFAULT FALSE,
  has_completed_onboarding BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip_address TEXT,
  user_agent TEXT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  id_token TEXT,
  access_token_expires_at TIMESTAMPTZ,
  refresh_token_expires_at TIMESTAMPTZ,
  scope TEXT,
  password TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verifications (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS allowed_emails (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'MENTEE',
  default_class_ids TEXT[] NOT NULL DEFAULT '{}',
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mentee_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  education_level TEXT NOT NULL,
  school_or_university TEXT NOT NULL,
  major TEXT NOT NULL,
  graduation_year INTEGER NOT NULL,
  grade_source TEXT NOT NULL,
  last_grade TEXT NOT NULL,
  target_scholarship TEXT NOT NULL,
  target_degree TEXT NOT NULL,
  target_major TEXT NOT NULL,
  target_university TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mentor_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT NOT NULL,
  university TEXT NOT NULL,
  major TEXT NOT NULL,
  domicile TEXT NOT NULL,
  arrival_year INTEGER NOT NULL,
  scholarship_status TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  program TEXT NOT NULL DEFAULT 'YTB',
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_members (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_in_class TEXT NOT NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (class_id, user_id)
);

CREATE TABLE IF NOT EXISTS class_sessions (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  mentor_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  total_hours INTEGER NOT NULL DEFAULT 2,
  status TEXT NOT NULL DEFAULT 'UPCOMING',
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session_slots (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
  hour_index INTEGER NOT NULL,
  start_time_utc TIMESTAMPTZ NOT NULL,
  end_time_utc TIMESTAMPTZ NOT NULL,
  break_end_utc TIMESTAMPTZ NOT NULL,
  meet_link TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS session_slot_attendance (
  slot_id TEXT NOT NULL REFERENCES session_slots(id) ON DELETE CASCADE,
  mentee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'PRESENT',
  note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (slot_id, mentee_id)
);

CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  type TEXT NOT NULL DEFAULT 'MATERI',
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '[]'::jsonb,
  youtube_url TEXT,
  youtube_video_id TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS class_materials (
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (class_id, material_id)
);

CREATE TABLE IF NOT EXISTS material_progress (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, material_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  template_content JSONB,
  due_date_utc TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  mentee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content JSONB NOT NULL DEFAULT '[]'::jsonb,
  inline_comments JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  last_reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS submissions_assignment_mentee_idx ON submissions(assignment_id, mentee_id);

CREATE TABLE IF NOT EXISTS checklist_items (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS checklist_completions (
  checklist_item_id TEXT NOT NULL REFERENCES checklist_items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (checklist_item_id, user_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  material_id TEXT REFERENCES materials(id) ON DELETE CASCADE,
  assignment_id TEXT REFERENCES assignments(id) ON DELETE CASCADE,
  parent_id TEXT,
  mentioned_user_ids TEXT[] NOT NULL DEFAULT '{}',
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS personal_tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date_utc TIMESTAMPTZ,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_url TEXT NOT NULL DEFAULT '/dashboard',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export const DEMO_USERS = {
  ADMIN: "user-admin-1",
  MENTOR: "user-mentor-1",
  MENTEE: "user-mentee-1",
  MENTEE_NEW: "user-mentee-new",
  MENTOR_NEW: "user-mentor-new",
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seedPreviewDatabase(db: PgDatabase<any, typeof schema>) {
  const existing = await db.select().from(schema.users).limit(1);
  if (existing.length > 0) return;

  const now = new Date();
  const in2Hours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const in2h45m = new Date(in2Hours.getTime() + 45 * 60 * 1000);
  const in3h = new Date(in2Hours.getTime() + 60 * 60 * 1000);
  const in3h45m = new Date(in3h.getTime() + 45 * 60 * 1000);
  const in4h = new Date(in3h.getTime() + 60 * 60 * 1000);

  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const y1End = new Date(yesterday.getTime() + 45 * 60 * 1000);
  const y1Break = new Date(yesterday.getTime() + 60 * 60 * 1000);
  const y2End = new Date(y1Break.getTime() + 45 * 60 * 1000);
  const y2Break = new Date(y1Break.getTime() + 60 * 60 * 1000);

  await db.insert(schema.users).values([
    {
      id: DEMO_USERS.ADMIN,
      name: "Noufal Rizka",
      email: "admin@egimu.com",
      emailVerified: true,
      role: "ADMIN",
      calendarToken: "cal-admin-demo-001",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: DEMO_USERS.MENTOR,
      name: "Kak Farhan Pratama",
      email: "farhan.mentor@egimu.com",
      emailVerified: true,
      role: "MENTOR",
      calendarToken: "cal-mentor-demo-001",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: "user-mentor-2",
      name: "Kak Aisyah Zahra",
      email: "aisyah.mentor@egimu.com",
      emailVerified: true,
      role: "MENTOR",
      calendarToken: "cal-mentor-demo-002",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: DEMO_USERS.MENTOR_NEW,
      name: "Kak Reza Mahendra",
      email: "reza.mentor@egimu.com",
      emailVerified: true,
      role: "MENTOR",
      calendarToken: "cal-mentor-demo-003",
      hasCompletedTour: false,
      hasCompletedOnboarding: false,
    },
    {
      id: DEMO_USERS.MENTEE,
      name: "Aulia Rahma",
      email: "aulia.mentee@egimu.com",
      emailVerified: true,
      role: "MENTEE",
      calendarToken: "cal-mentee-demo-001",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: "user-mentee-2",
      name: "Dimas Saputra",
      email: "dimas.mentee@egimu.com",
      emailVerified: true,
      role: "MENTEE",
      calendarToken: "cal-mentee-demo-002",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: "user-mentee-3",
      name: "Nadia Putri",
      email: "nadia.mentee@egimu.com",
      emailVerified: true,
      role: "MENTEE",
      calendarToken: "cal-mentee-demo-003",
      hasCompletedTour: true,
      hasCompletedOnboarding: true,
    },
    {
      id: DEMO_USERS.MENTEE_NEW,
      name: "Rafi Ramadhan",
      email: "rafi.mentee@egimu.com",
      emailVerified: true,
      role: "MENTEE",
      calendarToken: "cal-mentee-demo-004",
      hasCompletedTour: false,
      hasCompletedOnboarding: false,
    },
  ]);

  await db.insert(schema.mentorProfiles).values([
    {
      userId: DEMO_USERS.MENTOR,
      phone: "+90 555 214 8890",
      university: "Middle East Technical University (METU)",
      major: "Computer Engineering",
      domicile: "Ankara",
      arrivalYear: 2022,
      scholarshipStatus: "YTB",
    },
    {
      userId: "user-mentor-2",
      phone: "+90 552 901 4432",
      university: "Istanbul University",
      major: "Islamic Studies (Ilahiyat)",
      domicile: "Istanbul",
      arrivalYear: 2021,
      scholarshipStatus: "TDV",
    },
  ]);

  await db.insert(schema.menteeProfiles).values([
    {
      userId: DEMO_USERS.MENTEE,
      phone: "+62 812-3456-7890",
      educationLevel: "S1",
      schoolOrUniversity: "Institut Teknologi Bandung",
      major: "Teknik Informatika",
      graduationYear: 2025,
      gradeSource: "TRANSKRIP",
      lastGrade: "3.78 / 4.00",
      targetScholarship: "YTB",
      targetDegree: "S2 (Master)",
      targetMajor: "Computer Engineering",
      targetUniversity: "METU / ITU",
    },
    {
      userId: "user-mentee-2",
      phone: "+62 813-9988-2211",
      educationLevel: "SMA",
      schoolOrUniversity: "MAN Insan Cendekia Serpong",
      major: "MIPA",
      graduationYear: 2026,
      gradeSource: "RAPOR",
      lastGrade: "92.4 / 100",
      targetScholarship: "YTB",
      targetDegree: "S1 (Sarjana)",
      targetMajor: "Electrical & Electronics Engineering",
      targetUniversity: "Istanbul Technical University",
    },
    {
      userId: "user-mentee-3",
      phone: "+62 857-4411-0092",
      educationLevel: "SMA",
      schoolOrUniversity: "MA Darul Ulum Jombang",
      major: "Keagamaan",
      graduationYear: 2025,
      gradeSource: "IJAZAH",
      lastGrade: "90.8 / 100",
      targetScholarship: "TDV",
      targetDegree: "S1 (Sarjana)",
      targetMajor: "Ilahiyat",
      targetUniversity: "Marmara University",
    },
  ]);

  await db.insert(schema.classes).values([
    {
      id: "cls-ytb-batch-1",
      name: "YTB Batch 2026 — Grup A (Engineering)",
      program: "YTB",
      description:
        "Kelas intensif persiapan Letter of Intent, riset profesor, dan simulasi wawancara YTB bidang teknik & sains.",
    },
    {
      id: "cls-tdv-batch-1",
      name: "TDV S1 Ilahiyat — Grup B",
      program: "TDV",
      description:
        "Bimbingan khusus pelamar TDV S1 dari lulusan MA/SMA: pemberkasan, esai motivasi, dan persiapan wawancara.",
    },
    {
      id: "cls-private-aulia",
      name: "Privat YTB S2 — Aulia Rahma",
      program: "YTB",
      description:
        "Mentoring 1-on-1 penyusunan Research Proposal & Letter of Intent S2 Computer Engineering.",
    },
  ]);

  await db.insert(schema.allowedEmails).values([
    {
      id: "wl-1",
      email: "admin@egimu.com",
      role: "ADMIN",
      defaultClassIds: [],
      invitedBy: DEMO_USERS.ADMIN,
    },
    {
      id: "wl-2",
      email: "farhan.mentor@egimu.com",
      role: "MENTOR",
      defaultClassIds: ["cls-ytb-batch-1", "cls-private-aulia"],
      invitedBy: DEMO_USERS.ADMIN,
    },
    {
      id: "wl-3",
      email: "aisyah.mentor@egimu.com",
      role: "MENTOR",
      defaultClassIds: ["cls-tdv-batch-1"],
      invitedBy: DEMO_USERS.ADMIN,
    },
    {
      id: "wl-4",
      email: "aulia.mentee@egimu.com",
      role: "MENTEE",
      defaultClassIds: ["cls-ytb-batch-1", "cls-private-aulia"],
      invitedBy: DEMO_USERS.ADMIN,
    },
    {
      id: "wl-5",
      email: "dimas.mentee@egimu.com",
      role: "MENTEE",
      defaultClassIds: ["cls-ytb-batch-1"],
      invitedBy: DEMO_USERS.ADMIN,
    },
    {
      id: "wl-6",
      email: "calon.mentee@gmail.com",
      role: "MENTEE",
      defaultClassIds: ["cls-ytb-batch-1"],
      invitedBy: DEMO_USERS.ADMIN,
    },
  ]);

  await db.insert(schema.classMembers).values([
    {
      classId: "cls-ytb-batch-1",
      userId: DEMO_USERS.MENTOR,
      roleInClass: "MENTOR",
    },
    {
      classId: "cls-ytb-batch-1",
      userId: DEMO_USERS.MENTEE,
      roleInClass: "MENTEE",
    },
    {
      classId: "cls-ytb-batch-1",
      userId: "user-mentee-2",
      roleInClass: "MENTEE",
    },
    {
      classId: "cls-tdv-batch-1",
      userId: "user-mentor-2",
      roleInClass: "MENTOR",
    },
    {
      classId: "cls-tdv-batch-1",
      userId: "user-mentee-3",
      roleInClass: "MENTEE",
    },
    {
      classId: "cls-private-aulia",
      userId: DEMO_USERS.MENTOR,
      roleInClass: "MENTOR",
    },
    {
      classId: "cls-private-aulia",
      userId: DEMO_USERS.MENTEE,
      roleInClass: "MENTEE",
    },
  ]);

  await db.insert(schema.classSessions).values([
    {
      id: "ses-ytb-01",
      classId: "cls-ytb-batch-1",
      mentorId: DEMO_USERS.MENTOR,
      title: "Sesi 1: Bedah Struktur Letter of Intent YTB",
      totalHours: 2,
      status: "COMPLETED",
      completedAt: y2Break,
    },
    {
      id: "ses-ytb-02",
      classId: "cls-ytb-batch-1",
      mentorId: DEMO_USERS.MENTOR,
      title: "Sesi 2: Strategi Memilih 12 Universitas & Riset Kurikulum",
      totalHours: 2,
      status: "UPCOMING",
    },
    {
      id: "ses-tdv-01",
      classId: "cls-tdv-batch-1",
      mentorId: "user-mentor-2",
      title: "Sesi 1: Pemetaan Berkas & Syarat TDV S1",
      totalHours: 2,
      status: "COMPLETED",
      completedAt: y2Break,
    },
  ]);

  await db.insert(schema.sessionSlots).values([
    {
      id: "slot-ytb-01-1",
      sessionId: "ses-ytb-01",
      hourIndex: 1,
      startTimeUtc: yesterday,
      endTimeUtc: y1End,
      breakEndUtc: y1Break,
      meetLink: "https://meet.google.com/egimu-ytb-s1-j1",
    },
    {
      id: "slot-ytb-01-2",
      sessionId: "ses-ytb-01",
      hourIndex: 2,
      startTimeUtc: y1Break,
      endTimeUtc: y2End,
      breakEndUtc: y2Break,
      meetLink: "https://meet.google.com/egimu-ytb-s1-j2",
    },
    {
      id: "slot-ytb-02-1",
      sessionId: "ses-ytb-02",
      hourIndex: 1,
      startTimeUtc: in2Hours,
      endTimeUtc: in2h45m,
      breakEndUtc: in3h,
      meetLink: "https://meet.google.com/egimu-ytb-s2-j1",
    },
    {
      id: "slot-ytb-02-2",
      sessionId: "ses-ytb-02",
      hourIndex: 2,
      startTimeUtc: in3h,
      endTimeUtc: in3h45m,
      breakEndUtc: in4h,
      meetLink: "https://meet.google.com/egimu-ytb-s2-j2",
    },
  ]);

  await db.insert(schema.sessionSlotAttendance).values([
    {
      slotId: "slot-ytb-01-1",
      menteeId: DEMO_USERS.MENTEE,
      status: "PRESENT",
    },
    {
      slotId: "slot-ytb-01-1",
      menteeId: "user-mentee-2",
      status: "PRESENT",
    },
    {
      slotId: "slot-ytb-01-2",
      menteeId: DEMO_USERS.MENTEE,
      status: "PRESENT",
    },
    {
      slotId: "slot-ytb-01-2",
      menteeId: "user-mentee-2",
      status: "LATE",
      note: "Kendala sinyal 10 menit",
    },
  ]);

  await db.insert(schema.announcements).values([
    {
      id: "ann-1",
      authorId: DEMO_USERS.ADMIN,
      title: "Timeline Pendaftaran YTB & TDV 2026 Telah Diperbarui",
      content:
        "Pastikan seluruh mentee sudah melengkapi profil onboarding dan mengecek panduan berkas terbaru di Resource Library sebelum sesi minggu ini.",
      isPinned: true,
    },
  ]);

  await db.insert(schema.notifications).values([
    {
      id: "notif-1",
      userId: DEMO_USERS.MENTEE,
      title: "Jadwal Sesi 2 Tersedia",
      message:
        "Kak Farhan menjadwalkan Sesi 2: Strategi Memilih 12 Universitas & Riset Kurikulum.",
      targetUrl: "/classes/cls-ytb-batch-1",
      isRead: false,
    },
    {
      id: "notif-2",
      userId: DEMO_USERS.MENTOR,
      title: "1 Tugas Menunggu Review",
      message: "Aulia Rahma mengumpulkan Draft LoI Paragraf 1–3 untuk direview.",
      targetUrl: "/classes/cls-ytb-batch-1/assignments/asg-loi-1",
      isRead: false,
    },
    {
      id: "notif-3",
      userId: DEMO_USERS.MENTEE,
      title: "Komentar Baru di Draft LoI",
      message:
        "Kak Farhan meninggalkan catatan koreksi pada paragraf latar belakang akademikmu.",
      targetUrl: "/classes/cls-ytb-batch-1/assignments/asg-loi-1",
      isRead: false,
    },
  ]);

  // Fase 3 Seed: Shared Materials & Class Videos (Single Source of Truth)
  await db.insert(schema.materials).values([
    {
      id: "mat-loi-guide",
      authorId: DEMO_USERS.MENTOR,
      type: "MATERI",
      title: "Struktur Letter of Intent (LoI) YTB yang Kuat & Terarah",
      content: [
        {
          id: "b1",
          type: "h2",
          text: "1. Benang Merah Akademik (Academic Thread)",
        },
        {
          id: "b2",
          type: "p",
          text: "Seleksi YTB menilai konsistensi antara latar belakang studi/pengalamanmu, alasan memilih jurusan di Turki, dan kontribusi pasca-lulus. Hindari kalimat klise yang terlalu umum.",
        },
        {
          id: "b3",
          type: "callout",
          text: "Tips Mentor: Sebutkan 1–2 mata kuliah atau laboratorium riset spesifik di universitas tujuan Turki agar esai terasa benar-benar diriset.",
        },
        {
          id: "b4",
          type: "h2",
          text: "2. Struktur 4 Paragraf yang Disarankan",
        },
        {
          id: "b5",
          type: "bullet",
          text: "Paragraf 1: Masalah konkret atau ketertarikan riset yang mendorongmu melamar jurusan ini.",
        },
        {
          id: "b6",
          type: "bullet",
          text: "Paragraf 2: Bukti kesiapan akademik (skripsi, proyek, organisasi, atau nilai mata kuliah relevan).",
        },
        {
          id: "b7",
          type: "bullet",
          text: "Paragraf 3: Alasan memilih Turki & universitas/departemen tujuan secara spesifik.",
        },
        {
          id: "b8",
          type: "bullet",
          text: "Paragraf 4: Rencana kontribusi nyata setelah kembali ke Indonesia.",
        },
      ],
      tags: ["YTB", "LoI", "Wajib"],
      isShared: true,
    },
    {
      id: "mat-berkas-ytb",
      authorId: DEMO_USERS.ADMIN,
      type: "MATERI",
      title: "Checklist Berkas & Timeline Pendaftaran YTB / TDV 2026",
      content: [
        {
          id: "b1",
          type: "h2",
          text: "Timeline Umum Pendaftaran",
        },
        {
          id: "b2",
          type: "p",
          text: "Pendaftaran YTB umumnya dibuka pada pertengahan Januari hingga 20 Februari. Pastikan seluruh terjemahan tersumpah dan surat rekomendasi sudah selesai minimal H-10.",
        },
        {
          id: "b3",
          type: "h2",
          text: "Dokumen Wajib (Pelamar S1 & S2)",
        },
        {
          id: "b4",
          type: "bullet",
          text: "Paspor / KTP yang masih berlaku (disarankan Paspor).",
        },
        {
          id: "b5",
          type: "bullet",
          text: "Ijazah / Surat Keterangan Lulus & Rapor/Transkrip Nilai terakhir.",
        },
        {
          id: "b6",
          type: "bullet",
          text: "Minimal 2 Surat Rekomendasi (Guru/Dosen/Atasan) dengan kop & tanda tangan basah.",
        },
      ],
      tags: ["YTB", "TDV", "Berkas"],
      isShared: true,
    },
    {
      id: "vid-sesi-1",
      authorId: DEMO_USERS.MENTOR,
      type: "VIDEO",
      title: "Rekaman Sesi 1: Bedah Struktur Letter of Intent YTB",
      content: [
        {
          id: "v1",
          type: "p",
          text: "Rekaman lengkap pembahasan bedah esai LoI bersama Kak Farhan beserta sesi tanya jawab penentuan topik riset.",
        },
      ],
      youtubeUrl: "https://www.youtube.com/watch?v=LXb3EKWsInQ",
      youtubeVideoId: "LXb3EKWsInQ",
      tags: ["YTB", "LoI", "Rekaman"],
      isShared: true,
    },
  ]);

  await db.insert(schema.classMaterials).values([
    {
      classId: "cls-ytb-batch-1",
      materialId: "mat-loi-guide",
      orderIndex: 1,
    },
    {
      classId: "cls-ytb-batch-1",
      materialId: "mat-berkas-ytb",
      orderIndex: 2,
    },
    {
      classId: "cls-ytb-batch-1",
      materialId: "vid-sesi-1",
      orderIndex: 3,
    },
    {
      classId: "cls-private-aulia",
      materialId: "mat-loi-guide",
      orderIndex: 1,
    },
    {
      classId: "cls-tdv-batch-1",
      materialId: "mat-berkas-ytb",
      orderIndex: 1,
    },
  ]);

  // Fase 3 Seed: Assignments (WRITING + CHECKLIST)
  const in5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  await db.insert(schema.assignments).values([
    {
      id: "asg-loi-1",
      classId: "cls-ytb-batch-1",
      authorId: DEMO_USERS.MENTOR,
      type: "WRITING",
      title: "Draft Letter of Intent — Paragraf 1–3",
      description:
        "Tuliskan draft awal Letter of Intent (300–500 kata) mencakup motivasi akademik, pengalaman relevan, dan alasan memilih Turki.",
      templateContent: [
        { id: "t1", type: "h2", text: "1. Motivasi & Latar Belakang" },
        { id: "t2", type: "p", text: "Tuliskan alasan utama memilih jurusan..." },
        { id: "t3", type: "h2", text: "2. Pengalaman Akademik & Proyek" },
        { id: "t4", type: "p", text: "Jelaskan proyek atau riset terbaikmu..." },
      ],
      dueDateUtc: in5Days,
    },
    {
      id: "asg-chk-1",
      classId: "cls-ytb-batch-1",
      authorId: DEMO_USERS.MENTOR,
      type: "CHECKLIST",
      title: "Checklist Persiapan Berkas Wajib YTB",
      description:
        "Centang setiap item yang sudah kamu siapkan. Progres teman sekelas terlihat untuk saling menyemangati.",
      dueDateUtc: in5Days,
    },
  ]);

  await db.insert(schema.submissions).values([
    {
      id: "sub-aulia-loi-1",
      assignmentId: "asg-loi-1",
      menteeId: DEMO_USERS.MENTEE,
      status: "REVISION",
      lastReviewedBy: DEMO_USERS.MENTOR,
      content: [
        {
          id: "p1",
          type: "h2",
          text: "1. Academic Background & Motivation",
        },
        {
          id: "p2",
          type: "p",
          text: "During my undergraduate studies in Informatics Engineering at ITB, I developed a strong interest in distributed systems and low-latency edge computing for rural healthcare clinics in Indonesia.",
        },
        {
          id: "p3",
          type: "h2",
          text: "2. Why Türkiye & METU",
        },
        {
          id: "p4",
          type: "p",
          text: "Turkey has rapidly growing engineering research labs, especially the Computer Networks Research Group at METU which aligns directly with my thesis on fault-tolerant mesh networks.",
        },
      ],
      inlineComments: [
        {
          id: "ic-1",
          blockId: "p2",
          originalQuote: "low-latency edge computing for rural healthcare clinics",
          authorId: DEMO_USERS.MENTOR,
          authorName: "Kak Farhan Pratama",
          authorRole: "MENTOR",
          content:
            "Bagus sekali! Tambahkan 1 angka/metrik hasil pengujian skripsimu di sini supaya klaimnya makin kuat.",
          isDone: false,
          isOrphaned: false,
          createdAt: yesterday.toISOString(),
          replies: [
            {
              id: "ic-1-r1",
              authorId: DEMO_USERS.MENTEE,
              authorName: "Aulia Rahma",
              authorRole: "MENTEE",
              content:
                "Siap Kak! Nanti aku tambahkan hasil penurunan latency 38% dari uji coba di Bandung.",
              createdAt: now.toISOString(),
            },
          ],
        },
        {
          id: "ic-2",
          blockId: "p4",
          originalQuote: "Turkey is a very beautiful country with great universities",
          authorId: DEMO_USERS.MENTOR,
          authorName: "Kak Farhan Pratama",
          authorRole: "MENTOR",
          content:
            "Kalimat ini masih terlalu umum — ganti dengan nama lab atau profesor spesifik di METU.",
          isDone: true,
          doneBy: DEMO_USERS.MENTOR,
          isOrphaned: true,
          createdAt: yesterday.toISOString(),
          replies: [],
        },
      ],
    },
  ]);

  await db.insert(schema.checklistItems).values([
    {
      id: "ci-1",
      assignmentId: "asg-chk-1",
      title: "Scan Paspor / KTP berwarna resolusi jelas (PDF)",
      orderIndex: 1,
    },
    {
      id: "ci-2",
      assignmentId: "asg-chk-1",
      title: "Transkrip nilai / Rapor terakhir + terjemahan Inggris",
      orderIndex: 2,
    },
    {
      id: "ci-3",
      assignmentId: "asg-chk-1",
      title: "2 Surat Rekomendasi (Dosen/Guru) sudah ditandatangani",
      orderIndex: 3,
    },
  ]);

  await db.insert(schema.checklistCompletions).values([
    { checklistItemId: "ci-1", userId: DEMO_USERS.MENTEE },
    { checklistItemId: "ci-1", userId: "user-mentee-2" },
    { checklistItemId: "ci-2", userId: DEMO_USERS.MENTEE },
  ]);

  // Fase 3 Seed: 2-Level Q&A Comments with @mention & Mentor Badge
  await db.insert(schema.comments).values([
    {
      id: "cmt-1",
      userId: "user-mentee-2",
      materialId: "mat-loi-guide",
      content:
        "Kak, kalau pelamar S1 dari SMA/MA belum punya skripsi, apakah pengalaman lomba olimpiade & OSIS bisa dipakai di Paragraf 2?",
      mentionedUserIds: [],
    },
    {
      id: "cmt-2",
      userId: DEMO_USERS.MENTOR,
      materialId: "mat-loi-guide",
      parentId: "cmt-1",
      content:
        "@Dimas Saputra sangat bisa! Fokuskan ke peran spesifik kamu di proyek/lomba tersebut dan apa yang kamu pelajari untuk jurusan target.",
      mentionedUserIds: ["user-mentee-2"],
    },
    {
      id: "cmt-3",
      userId: DEMO_USERS.MENTEE,
      assignmentId: "asg-chk-1",
      content:
        "Apakah surat rekomendasi harus menggunakan kop surat resmi sekolah/kampus?",
      mentionedUserIds: [],
    },
    {
      id: "cmt-4",
      userId: DEMO_USERS.MENTOR,
      assignmentId: "asg-chk-1",
      parentId: "cmt-3",
      content:
        "@Aulia Rahma iya, sangat disarankan pakai kop surat resmi + stempel dan kontak email institusi pemberi rekomendasi.",
      mentionedUserIds: [DEMO_USERS.MENTEE],
    },
  ]);
}

export async function resetPgliteDatabase(
  client: PGlite,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: PgDatabase<any, typeof schema>
) {
  await client.exec(`
    TRUNCATE TABLE
      push_subscriptions,
      notifications,
      announcements,
      personal_tasks,
      comments,
      checklist_completions,
      checklist_items,
      submissions,
      assignments,
      material_progress,
      class_materials,
      materials,
      session_slot_attendance,
      session_slots,
      class_sessions,
      class_members,
      classes,
      mentor_profiles,
      mentee_profiles,
      allowed_emails,
      verifications,
      accounts,
      sessions,
      users
    CASCADE;
  `);
  await seedPreviewDatabase(db);
}

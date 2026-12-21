# Product Requirements Document (PRD)
## EgimuLMS — Scholarship Mentoring Cohort Portal (YTB & TDV)

**Version:** 1.2 (MVP — Final Scope)  
**Target Scale:** ~100 Active Users (Admin, Mentor, Mentee)  
**Infrastructure:** Serverless (Vercel + Neon PostgreSQL + PWA)  
**Design Language:** Notion-inspired (clean, restrained, minimalist, modern)  
**UI Language:** Bahasa Indonesia with standard product/scholarship terms (*Dashboard*, *Resource Library*, *Submitted*, *Revision*, *Approved*)

---

## 1. Product Overview & Architecture Philosophy

EgimuLMS is a **Cohort & Mentoring Portal** tailored for Turkish scholarship mentoring programs (**YTB** and **TDV**). Rather than a passive video-course LMS, it centers on **flexible classrooms, cross-timezone session/hour scheduling (Indonesia–Türkiye), native Letter of Intent (LoI) drafting and inline review, collaborative checklists, and mentor attendance/hour tracking**.

### System Simplification Principles
- **No Separate `Group` vs. `Individual` Package Logic:** Group and private classes share the exact same classroom model—a group class has multiple mentees, while an individual class has one mentee.
- **Uniform Review Access:** Every enrolled mentee can submit writing drafts and receive mentor feedback without artificial quota gates.
- **Flexible Program Info via Shared Materials:** Scholarship timelines and document requirements live as **Shared Materials** in the Resource Library rather than rigid hardcoded modules.

### Core Modularity (*"1 Engine, Multiple Modes"*)
The portal is built around **three reusable core modules**:
1. **`<DocumentEngine />` (Tiptap):** A single minimalist rich-text editor powering material authoring, material reading, mentee LoI drafting, mentor inline highlight & comment review, and the in-app usage guide.
2. **`<UnifiedCalendar />`:** A single Notion-style calendar shared across Mentee, Mentor, and Admin views, driven by role-scoped data sources.
3. **`<NotificationBellPopover />` & Web Push:** A unified in-app notification popover paired with event-driven PWA Web Push notifications.

---

## 2. Tech Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework & PWA** | Next.js 15 (App Router, Node.js runtime) | SSR, Server Actions, non-blocking `after()` for push notifications, and PWA manifest/service worker. |
| **Hosting** | **Vercel** | Full Node.js serverless runtime supporting `web-push`, `after()`, and Drizzle without edge workarounds. |
| **Database & ORM** | **Neon** (Serverless PostgreSQL) + **Drizzle ORM** | Serverless PostgreSQL with end-to-end TypeScript schema safety. |
| **Authentication** | **Better Auth** (Google OAuth) | First-class Drizzle adapter, role/admin hooks, and unified auth tables in PostgreSQL. |
| **UI & Styling** | Tailwind CSS v4 + custom Notion tokens | Calm, high-clarity workspace aesthetic with subtle GPU-composited micro-interactions. |
| **Editor & Review** | **Tiptap** | Open-source, React 19 compatible, native table support, and ProseMirror transaction mapping for inline comment highlights. |
| **Calendar Sync** | `ical-generator` (`.ics` Feed) | Standard UTC calendar subscriptions compatible with Apple Calendar, Google Calendar, and Outlook. |
| **Push Notifications** | `web-push` (VAPID Keys) | Standards-based W3C Web Push triggered asynchronously via `after()`. |
| **Onboarding Tour** | `Driver.js` | Lightweight interactive spotlight tour for first-time users. |
| **External Media** | YouTube Unlisted & Google Meet | Embedded video playback and external live meeting links to keep storage and egress minimal. |

---

## 3. Access Control & User Roles

### Registration Policy: First-Admin Bootstrap + Email Whitelist
- EgimuLMS is a **private cohort portal**. Only Google accounts listed in `allowed_emails` (or configured via optional `ADMIN_EMAILS`) may sign in.
- **First-Admin Bootstrap:** On a freshly initialized production database with zero Admin users, the very first Google account to sign in is automatically assigned `ADMIN`, recorded in `allowed_emails`, and open registration immediately locks to whitelist-only.
- Unauthorized Google accounts are redirected to `/unauthorized` with zero access to portal data.

### Roles
- **Mentee:** Joins one or more classes (single-class users are routed directly into their classroom), accesses materials/videos/assignments, drafts LoI documents, tracks checklists, and views personal attendance.
- **Mentor:** Cross-assignable across multiple classes and assignable as a substitute mentor at the session level. Displays a `Mentor` badge across all Q&A and inline review comments.
- **Admin:** Full access across all classes, sessions, and users; manages roles (`MENTEE` / `MENTOR` / `ADMIN`), adds Admins, bulk-whitelists emails, and can open **Inspect Mode** to view any Mentor's or Mentee's Dashboard and Calendar.

---

## 4. Core Feature Specifications

### 4.1. Onboarding, Profiles & Usage Guide
- **Mentee Onboarding:** Dedicated separated fields supporting both high-school (`SMA/MA/SMK` S1 applicants) and university (`S1/D4`, `S2`) backgrounds, including `gradeSource` (`Ijazah` / `Rapor` / `Transkrip`) and `lastGrade`, plus scholarship targets (`YTB` / `TDV`, target degree, major, university).
- **Mentor Onboarding:** Triggered automatically for whitelisted `MENTOR` accounts, capturing full name, WhatsApp number, university, major, domicile in Türkiye, arrival year, and scholarship status (`YTB` / `TDV` / `Alumni` / `Mandiri`).
- **Mentee Snapshot Card:** Collapsible profile summary shown to Mentors during LoI review and inside the classroom's Mentee Directory accordion.
- **Interactive Tour & Guide:** First-run `Driver.js` spotlight tour plus a full `/guide` page rendered via `<DocumentEngine mode="material-view" />`.

### 4.2. Dashboard
- **Smart Live Banner:** Detects active sessions (`LIVE · Jam N`), 15-minute break windows between blocks, and upcoming sessions today in the user's local timezone.
- **Mentee View:** Pinned announcement, summary strip (active classes, pending tasks, attendance rate), incomplete assignments, enrolled classes, and upcoming schedule.
- **Mentor View:** Active classes, upcoming sessions, LoI review queue (`SUBMITTED` drafts), and teaching hour summary.

### 4.3. Classes, Sessions (`Session → Hour → Attendance`) & Timezones
- **UTC Storage, Local Display:** All timestamps are stored in UTC and converted client-side to the browser's local timezone with explicit timezone abbreviations (`WIB`, `WITA`, `WIT`, `TRT`).
- **Hour Blocks:** Each teaching hour equals **45 minutes active + 15 minutes break**, with an individual Google Meet link per hour block.
- **Collapsible Attendance Accordion:** `Session → Hour → Attendance` with instant optimistic local toggles, **1-second debounced bulk auto-save**, per-hour *"Mark All Present"*, and a session-level *"Complete Session"* action that locks teaching hours for Mentor payroll while keeping attendance editable.
- **Personal `.ics` Calendar Feed:** `/api/calendar/[token]` splits multi-hour sessions into individual calendar events with per-hour Google Meet links.

### 4.4. Classroom Structure & Shared Resource Library
- **5 Classroom Tabs:** `Sesi & Absensi` | `Materi` | `Video` | `Tugas` | `Daftar Mentee`.
- **Single Source of Truth (`materials` + `class_materials`):** Materials marked `isShared = true` appear in the global `/library` with dynamic tag chips and Notion-style Filter, Group, Sort, and Search controls.
- **2-Level Q&A Threads:** Global per material with `@mention` auto-prefill, `Mentor` badge, and soft-delete (`(deleted comment)`) so child replies stay intact.

### 4.5. Assignments (`WRITING` & `CHECKLIST`)
- **Writing / LoI (`WRITING`):** Flexible rich-text instructions (collapsible), optional copy-on-start template, Mentee continuous autosave, Mentor read-only review with floating comment button on text selection, Google Docs-style persistent highlights (retaining an empty anchor strip if highlighted text is deleted until resolved), `originalQuote` orphaned comments, Mentor `Done` & delete controls, and server-side guards preventing Mentees from resolving or deleting mentor comments.
- **Collaborative Checklist (`CHECKLIST`):** Per-item social completion indicators showing classmates who have completed each item, plus a 2-level discussion thread.

### 4.6. Notifications (In-App + PWA Web Push)
- Top-bar notification bell popover with unread count, mark-as-read actions, and one-click Web Push opt-in.
- Event-driven push notifications via `after()` on new sessions, materials, assignments, comments, and review status updates.

### 4.7. Admin Panel
- **User Directory (`/admin/users`):** Separate `Mentor`, `Mentee`, `Admin`, and `Whitelist` tabs with Notion-style Filter, Group, Sort, Search, inline role switching (`MENTEE` / `MENTOR` / `ADMIN`), quick **Add Admin** form, and **Inspect** links.
- **Classes & Master Sessions (`/admin/classes`):** Create classes, manage memberships, reassign substitute mentors per session, and lock/unlock completed sessions.
- **Bulk Whitelist (`/admin/whitelist`):** Paste multiple Google emails with initial role and optional default class enrollment.

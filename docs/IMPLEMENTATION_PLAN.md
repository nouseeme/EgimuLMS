# EgimuLMS — Architecture & Implementation Plan

## 1. Tech Stack & Deployment Architecture

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript) | Node.js runtime; supports Server Actions and non-blocking `after()`. |
| **Hosting & Domain** | Vercel — `lms.egimu.com` | Automated Git deployments; see [SETUP_INFRA.md](./SETUP_INFRA.md) for Neon, Google OAuth, DNS, and VAPID setup. |
| **Database & ORM** | Neon (Serverless PostgreSQL) + Drizzle ORM | Pooled `DATABASE_URL` in production; in-process `@electric-sql/pglite` when `PREVIEW_MODE="true"`. |
| **Authentication** | Better Auth (Google OAuth + Drizzle Adapter) | Email whitelist + First-Admin Bootstrap; bypassed by role-switcher cookie in Preview Mode. |
| **UI & Motion** | Tailwind CSS v4 + Notion tokens (`DESIGN.md`) | Crisp GPU-composited micro-animations with accessible `prefers-reduced-motion` handling. |
| **Rich Text & Review** | Tiptap (`@tiptap/react` + Table extension) | Unified `<DocumentEngine mode={...} />` supporting 4 modes and ProseMirror inline comment tracking. |
| **Calendar Sync** | `ical-generator` | Dynamic UTC `.ics` subscription endpoint per user token. |
| **Push Notifications** | `web-push` (VAPID) + Service Worker (`public/sw.js`) | Dispatched non-blocking via Next.js `after()`. |
| **Onboarding Tour** | `driver.js` | Triggered once for new users (`hasCompletedTour === false`). |

---

## 2. Dual-Mode Architecture (Preview Mode vs. Production)

Controlled via a single environment variable: `PREVIEW_MODE`.

- **`PREVIEW_MODE="true"` (Local Demo / Preview):**
  - Connects to an in-process PostgreSQL instance (`@electric-sql/pglite`) stored under `.pglite-data/`.
  - Auto-creates schema and seeds realistic cohort data (`src/db/seed.ts`) on first request.
  - Displays a role-picker on `/login` and a sidebar footer switcher + **Reset Demo Data** action.
- **`PREVIEW_MODE="false"` or unset (Production):**
  - Connects directly to Neon PostgreSQL via `DATABASE_URL`.
  - Enables full Better Auth Google OAuth with **First-Admin Bootstrap** and **Email Whitelist** enforcement.

---

## 3. Database Schema (Drizzle ORM — PostgreSQL)

All tables live in `src/db/schema.ts`:

### Identity, Whitelist & Profiles
- **`users`**: `id`, `name`, `email`, `emailVerified`, `image`, `role` (`ADMIN` | `MENTOR` | `MENTEE`), `calendarToken`, `hasCompletedTour`, `hasCompletedOnboarding`, `createdAt`, `updatedAt`.
- **`sessions`**, **`accounts`**, **`verifications`**: Standard Better Auth tables.
- **`allowed_emails`**: `id`, `email` (unique), `role`, `defaultClassIds` (text[]), `invitedBy`, `createdAt`.
- **`mentee_profiles`**: `userId` (PK), `whatsapp`, `educationLevel`, `schoolOrUniversity`, `major`, `graduationYear`, `gradeSource`, `lastGrade`, `targetScholarship`, `targetDegree`, `targetMajor`, `targetUniversity`.
- **`mentor_profiles`**: `userId` (PK), `whatsapp`, `university`, `major`, `domicile`, `arrivalYear`, `scholarshipStatus`.

### Classes, Sessions & Attendance (`Session → Hour → Attendance`)
- **`classes`**: `id`, `name`, `program` (`YTB` | `TDV` | `GENERAL`), `description`, `createdAt`.
- **`class_members`**: `classId`, `userId`, `roleInClass` (`MENTOR` | `MENTEE`).
- **`class_sessions`**: `id`, `classId`, `mentorId`, `title`, `totalHours`, `status` (`UPCOMING` | `COMPLETED`), `completedAt`, `createdAt`.
- **`session_slots`**: `id`, `sessionId`, `hourIndex`, `startTimeUtc`, `endTimeUtc`, `breakEndUtc`, `meetLink`.
- **`session_slot_attendance`**: `slotId`, `menteeId`, `status` (`PRESENT` | `LATE` | `EXCUSED` | `ABSENT`), `markedBy`, `updatedAt`.

### Materials, Assignments & Collaboration
- **`materials`** & **`class_materials`**: Single-source-of-truth written materials and unlisted YouTube videos (`content` JSONB Tiptap document, `tags`, `isShared`).
- **`assignments`**: `id`, `classId`, `authorId`, `type` (`WRITING` | `CHECKLIST`), `title`, `description`, `instructionContent` (JSONB Tiptap), `templateContent` (JSONB Tiptap), `dueDateUtc`.
- **`submissions`**: `id`, `assignmentId`, `menteeId`, `content` (JSONB Tiptap), `inlineComments` (JSONB thread store with `originalQuote`, `anchorFrom`, `anchorTo`, `isOrphaned`, `isDone`, `doneBy`), `status` (`DRAFT` | `SUBMITTED` | `REVISION` | `APPROVED`), `lastReviewedBy`, `updatedAt`.
- **`checklist_items`** & **`checklist_completions`**: Per-item social completion tracking.
- **`comments`**: Polymorphic 2-level Q&A threads (`targetType`, `targetId`, `parentId`, `mentionUserId`, soft-delete sentinel).
- **`personal_tasks`**, **`announcements`**, **`notifications`**, **`push_subscriptions`**.

---

## 4. App Router Structure

```text
src/
├── app/
│   ├── page.tsx                              # Public landing page (redirects signed-in users to /dashboard)
│   ├── privacy/page.tsx                      # Public Privacy Policy
│   ├── terms/page.tsx                        # Public Terms of Service
│   ├── manifest.ts                           # PWA Web App Manifest
│   ├── (auth)/
│   │   ├── login/                            # Google OAuth + First-Admin Setup / Preview Role Picker
│   │   └── unauthorized/                     # Non-whitelisted account screen
│   ├── (app)/
│   │   ├── layout.tsx                        # Sticky collapsible sidebar, breadcrumbs, Notification Bell
│   │   ├── onboarding/                       # Role-specific Mentee & Mentor onboarding forms
│   │   ├── dashboard/                        # Role-aware workspace + Smart Live Banner + Driver.js tour
│   │   ├── calendar/                         # <UnifiedCalendar /> + SyncCalendarPopover (.ics)
│   │   ├── classes/                          # Auto-redirects single-class users; 5-tab classroom & sub-routes
│   │   ├── library/                          # Shared Resource Library (Filter/Group/Sort/Search + upload)
│   │   ├── guide/                            # Usage Guide rendered via <DocumentEngine />
│   │   └── admin/                            # User Directory (Role Management + Inspect), Classes, Whitelist
│   └── api/
│       ├── auth/[...all]/route.ts            # Better Auth handler
│       ├── calendar/[token]/route.ts         # Dynamic UTC .ics feed
│       ├── push/subscribe/route.ts           # Web Push subscription storage
│       └── preview/switch/route.ts           # Preview Mode switcher & reset (active only in Preview Mode)
├── components/
│   ├── document-engine/                      # <DocumentEngine /> (Tiptap, 4 modes, sticky toolbar)
│   ├── calendar/                             # <UnifiedCalendar /> & <SyncCalendarPopover />
│   ├── comments/                             # 2-level Q&A thread with @mention & soft-delete
│   ├── layout/                               # AppShell, SmartLiveBanner, InspectBanner, OnboardingTour
│   ├── notifications/                        # NotificationBellPopover & PushSubscribeButton
│   └── ui/                                   # Notion-styled primitives (Button, Input, Select, Skeleton, etc.)
├── db/                                       # schema.ts, index.ts, accessor.ts, seed.ts
└── lib/                                      # auth.ts, auth-client.ts, env.ts, timezone.ts, push.ts, inspect.ts
```

---

## 5. Delivery Milestones

- **Phase 1 — Foundation, Auth, App Shell & Onboarding:** Next.js 15 + Drizzle + Dual-Mode DB, Better Auth Google OAuth + Whitelist + First-Admin Bootstrap, Notion design tokens, collapsible sticky sidebar, and Mentee/Mentor onboarding.
- **Phase 2 — Sessions, Timezones, Attendance & `.ics`:** UTC storage with local timezone rendering, flexible multi-hour blocks, collapsible `Session → Hour → Attendance` with 1s debounced bulk auto-save, Smart Live Banner, and `/api/calendar/[token]`.
- **Phase 3 — `<DocumentEngine />`, Library, Assignments & Q&A:** Tiptap single-canvas editor with tables & sticky toolbar, Google Docs-style inline review highlights & orphaned comments, Shared Resource Library with Filter/Group/Sort/Search, and 2-level Q&A threads.
- **Phase 4 — PWA, Web Push, Inspect Mode, Tour & Polish:** Web App Manifest + Service Worker, event-driven `web-push` via `after()`, Admin Inspect Mode & inline role management, `Driver.js` tour, `/guide`, public legal pages, and targeted skeleton loaders.

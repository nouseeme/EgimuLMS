# EgimuLMS

A calm, Notion-inspired **Cohort & Mentoring LMS** built for high-touch mentoring programs, scholarship fellowships, bootcamps, and private academies.

Rather than functioning as a passive video-course player, EgimuLMS consolidates the entire operational workflow of cohort mentoring—structured classrooms, Google Docs-style inline writing reviews, live session attendance, a single-source-of-truth resource library, and private role-based access—into one unified workspace.

---

## Why EgimuLMS?

Most mentoring cohorts end up scattered across Google Docs, spreadsheets, chat groups, and ad-hoc calendar links. EgimuLMS replaces that fragmentation with two architectural principles:

- **One Unified Classroom Model**: Group cohorts and 1-on-1 private mentoring share the exact same classroom schema—no separate package logic or duplicated workflows.
- **1 Engine, Multiple Modes**: Three reusable core primitives (`<DocumentEngine />`, `<UnifiedCalendar />`, and the notification pipeline) power the entire portal, keeping behavior predictable and making the codebase straightforward to extend.

---

## Core Capabilities

### 1. Native Document Authoring & Inline Review (`<DocumentEngine />`)
- **Single-Canvas Rich Text Editor**: Powered by Tiptap with headings, lists, tables, and a sticky formatting toolbar—used across course materials, assignment instructions, the in-app guide, and student writing workspaces.
- **Google Docs-Style Inline Feedback**: Mentors highlight specific sentences in a mentee's draft (essays, Letters of Intent, research proposals) to attach threaded inline comments.
- **Orphaned-Quote Preservation**: If a mentee edits or deletes highlighted text before a comment is resolved, the review anchor and `originalQuote` remain intact until the mentor marks it done.
- **Server-Enforced Review Ownership & Status Flow**: Structured progression (`DRAFT` → `SUBMITTED` → `REVISION` → `APPROVED`) with copy-on-start templates, continuous autosave, and server-side guards preventing mentees from resolving or deleting mentor comments.

### 2. Structured Classrooms, Attendance & Teaching Hours
- **5 Focused Classroom Tabs**: `Sessions & Attendance`, `Materials`, `Videos`, `Assignments`, and `Mentee Directory`.
- **Optimistic Roll-Call & Auto-Save**: Collapsible `Session → Hour → Attendance` accordion with instant local toggles, 1-second debounced bulk auto-save, and per-hour *"Mark All Present"*.
- **Teaching Hour Locking & Substitute Mentors**: Reassign substitute mentors at the individual session level and lock completed sessions for accurate mentor hour tracking while keeping attendance editable.
- **Personal Calendar Sync (`.ics`)**: Per-user `/api/calendar/[token]` feeds that split multi-hour sessions into individual calendar events with direct meeting links for Apple Calendar, Google Calendar, and Outlook.

### 3. Shared Resource Library, Checklists & 2-Level Q&A
- **Single Source of Truth**: Update a shared material once in `/library` and changes propagate to every linked classroom, complete with dynamic tag chips and Notion-style **Filter, Group, Sort, and Search**.
- **Collaborative Checklists**: Assignment checklists with social peer-completion indicators so mentees can track cohort progress alongside a dedicated discussion thread.
- **2-Level Threaded Q&A**: Contextual discussions per material with `@mention` auto-prefill, `Mentor` badges, and soft-delete (`(deleted comment)`) to preserve reply chains.
- **Zero-Egress Media**: Unlisted YouTube embeds and external meeting links keep hosting costs minimal.

### 4. Private Access Control, Roles & Admin Inspect Mode
- **First-Admin Bootstrap + Email Whitelist**: On a freshly initialized production database with zero Admins, the first Google account to sign in automatically becomes the primary `ADMIN` and locks registration to whitelist-only.
- **Role Management**: Bulk email whitelisting with optional default class enrollment, inline role switching (`MENTEE` / `MENTOR` / `ADMIN`), and dedicated onboarding flows.
- **Admin Inspect Mode**: Admins can preview any Mentor's or Mentee's Dashboard and Calendar in read-only mode for fast operational support.

### 5. Event-Driven Notifications & PWA
- **In-App + W3C Web Push**: Notification bell popover paired with non-blocking PWA Web Push (`web-push` + VAPID keys dispatched via Next.js `after()`) for new sessions, materials, assignments, comments, and review updates.
- **Interactive Onboarding**: First-run spotlight tour (`driver.js`) plus a built-in `/guide` page.

---

## Use Cases

Originally deployed for Turkish scholarship mentoring cohorts (**YTB & TDV**), EgimuLMS avoids hardcoded program logic so it adapts cleanly to any structured mentoring workflow:

| Use Case | How EgimuLMS Fits |
| :--- | :--- |
| **Scholarship & Admissions Mentoring** | Inline LoI/essay review with academic snapshot cards, document checklists, and alumni mentor Q&A (YTB, TDV, LPDP, Fulbright, etc.). |
| **Cohort-Based Bootcamps & Academies** | Live session schedules, unlisted lecture recordings, centralized curriculum library, and peer-visible assignment checklists. |
| **Academic & Research Fellowships** | Iterative proposal and manuscript reviews with persistent inline highlights and mentor-protected resolution states. |
| **1-on-1 & Executive Coaching** | Private single-mentee classrooms using the exact same attendance, hour-tracking, and whitelisted access controls. |

---

## Customizability & Extensibility

EgimuLMS is designed to be forked, rebranded, and tailored without fighting the framework:

- **Tokenized Design System**: All surfaces, ink hierarchy, semantic status badges, radii, shadows, and motion curves live in [`src/app/globals.css`](./src/app/globals.css) and are documented in [`docs/DESIGN.md`](./docs/DESIGN.md). Rebranding colors or typography takes a single file edit.
- **Zero-Hardcode Program Content**: Scholarship timelines, syllabi, FAQs, and writing templates live as dynamic **Shared Materials** and assignment templates in PostgreSQL rather than hardcoded routes.
- **Schema-First TypeScript Backend**: Clean Drizzle ORM schema (`src/db/schema.ts`) paired with role-scoped Next.js Server Actions—easy to extend with custom onboarding fields, evaluation rubrics, or new assignment types.
- **Zero-Setup Local Preview Mode**: Runs locally with an in-process PostgreSQL instance (`@electric-sql/pglite`), seeded cohort data, and an instant role switcher (`Admin`, `Mentor`, `Mentee`, and first-run onboarding flows)—no external database or OAuth credentials required to evaluate or develop.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework & Runtime** | Next.js 15 (App Router, React 19, TypeScript) |
| **Styling & Motion** | Tailwind CSS v4, custom CSS design tokens, GSAP (`@gsap/react`) |
| **Database & ORM** | Neon Serverless PostgreSQL + Drizzle ORM (`@electric-sql/pglite` for local Preview Mode) |
| **Authentication** | Better Auth (Google OAuth + First-Admin Bootstrap + Email Whitelist) |
| **Editor & Inline Review** | Tiptap (`@tiptap/react`, `@tiptap/extension-table`, ProseMirror) |
| **Calendar, Push & UX** | `ical-generator`, `web-push` (VAPID), `driver.js`, `sonner` |

---

## Quick Start (Preview Mode)

Run the entire portal locally with seeded demo data and no external setup:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the homepage, or go directly to [http://localhost:3000/login](http://localhost:3000/login) to pick any demo role (`Mentee`, `Mentor`, `Admin`, or first-run onboarding accounts). You can switch roles or reset demo data anytime from the sidebar footer.

---

## Production Deployment

1. Set `PREVIEW_MODE="false"` (or omit it) and configure your environment variables:
   - `DATABASE_URL` (Neon PostgreSQL)
   - `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
2. Push the Drizzle schema to PostgreSQL:
   ```bash
   npx drizzle-kit push
   ```
3. Deploy to Vercel (Node.js runtime) and sign in first with your Google account to trigger **First-Admin Bootstrap** and lock registration to whitelist-only.

---

## Project Structure

```text
src/
├── app/
│   ├── (app)/          # Authenticated workspace (dashboard, classes, library, calendar, admin, guide)
│   ├── (auth)/         # Login & unauthorized pages
│   ├── api/            # Better Auth, .ics calendar feed, Web Push, Preview role switcher
│   ├── globals.css     # Centralized design system tokens & editor styles
│   └── page.tsx        # Public homepage
├── components/         # Reusable engines (<DocumentEngine />, <UnifiedCalendar />, UI primitives, home)
├── db/                 # Drizzle schema, Neon/PGlite client, and Preview Mode seed
└── lib/                # Auth helpers, push dispatcher, and utilities
docs/                   # PRD, Implementation Plan, Design Language, Infrastructure Guide
```

---

## Documentation

- [Product Requirements Document (PRD)](./docs/PRD.md)
- [Architecture & Implementation Plan](./docs/IMPLEMENTATION_PLAN.md)
- [Design Language](./docs/DESIGN.md)
- [Infrastructure & Deployment Guide](./docs/SETUP_INFRA.md)

## Scripts

```bash
npm run dev        # Start local development server
npm run typecheck  # Run TypeScript type checking
npm run lint       # Run ESLint
npm run build      # Create production build
npm run db:push    # Push Drizzle schema to PostgreSQL
npm run db:studio  # Open Drizzle Studio
```

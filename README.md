<p align="center">
  <img src="./public/logo.png" alt="EgimuLMS" width="72" />
</p>

<h1 align="center">EgimuLMS</h1>

<p align="center">
  <strong>A Cohort LMS &amp; Mentor Management platform for high-touch learning programs.</strong><br />
  Manage classrooms, inline document reviews, mentee attendance, and mentor teaching hours in one self-hostable workspace.
</p>

---

## Core Capabilities

- **Native Inline Document Review (`<DocumentEngine />`)**  
  Rich-text drafting and sentence-level mentor feedback built directly into the portal. Tracks structured review stages (`DRAFT` → `SUBMITTED` → `REVISION` → `APPROVED`), preserves review quotes across edits, and enforces mentor-only resolution on the server.
- **Mentor Management, Attendance & Teaching-Hour Tracking**  
  Run both group cohorts and 1-on-1 private mentoring on one unified classroom model. Track mentee attendance per session hour, reassign substitute mentors on individual sessions, lock completed sessions for accurate mentor payroll/hour reporting, and sync schedules via personal `.ics` feeds.
- **Single-Source Resource Library & Collaborative Checklists**  
  Maintain curriculum materials once and sync across classes automatically. Includes dynamic Filter / Group / Sort, peer-progress checklists, unlisted video embeds, and threaded Q&A.
- **Private Cohort Governance & Admin Inspect Mode**  
  Whitelist-only Google OAuth with **First-Admin Bootstrap** (first sign-in on a fresh database claims Admin and locks public registration), bulk cohort whitelisting, and read-only **Admin Inspect Mode** to view any Mentor's or Mentee's workspace.
- **Zero-Setup Local Preview Mode**  
  Evaluate or develop the full portal locally in seconds with an in-process PostgreSQL database (`@electric-sql/pglite`), seeded cohort data, and an instant role switcher—no external database or OAuth credentials required.

---

## Use Cases

Originally built for scholarship mentoring cohorts (**YTB & TDV**), EgimuLMS contains zero hardcoded program rules and adapts directly to any structured mentoring model:

| Program Type | How EgimuLMS Fits |
| :--- | :--- |
| **Scholarship & Admissions Mentoring** | Inline Letter of Intent / essay review, academic profile snapshots, and document checklists (YTB, TDV, LPDP, Fulbright). |
| **Cohort-Based Bootcamps & Academies** | Live session operations, centralized curriculum library, lecture recordings, and peer-visible milestones. |
| **Academic & Research Fellowships** | Iterative proposal and manuscript reviews with persistent inline highlights and mentor-protected feedback. |
| **1-on-1 & Executive Coaching** | Private single-mentee classrooms with attendance, mentor hour tracking, and whitelist-gated access. |

---

## Customizability

- **Single-File Rebranding** — All colors, semantic status badges, typography, radii, and elevation tokens live in [`src/app/globals.css`](./src/app/globals.css) ([Design System](./docs/DESIGN.md)).
- **Dynamic Curriculum** — Timelines, guides, and writing templates live in PostgreSQL as Shared Materials and assignment templates rather than hardcoded pages.
- **Modular Architecture** — Built on three reusable engines (`<DocumentEngine />`, `<UnifiedCalendar />`, and the notification pipeline) over a type-safe Drizzle ORM schema ([`src/db/schema.ts`](./src/db/schema.ts)) and Next.js Server Actions.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Database:** Neon Serverless PostgreSQL + Drizzle ORM (`PGlite` in Preview Mode)
- **Auth:** Better Auth (Google OAuth + Whitelist + First-Admin Bootstrap)
- **Editor & UI:** Tiptap (ProseMirror), Tailwind CSS v4, GSAP
- **Integrations:** `ical-generator`, W3C Web Push (`web-push` + VAPID)

---

## Quick Start

Run the full app locally with seeded demo cohorts and instant role switching:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) or jump straight into [http://localhost:3000/login](http://localhost:3000/login) to test `Admin`, `Mentor`, and `Mentee` roles.

## Production Deployment

1. Set `PREVIEW_MODE="false"` and configure `DATABASE_URL` (Neon), `BETTER_AUTH_*`, `GOOGLE_CLIENT_*`, and VAPID keys.
2. Push the schema:
   ```bash
   npx drizzle-kit push
   ```
3. Deploy to Vercel and sign in first with your Google account to initialize the primary Admin and lock access to whitelist-only.

---

## Documentation

[PRD](./docs/PRD.md) · [Architecture & Implementation Plan](./docs/IMPLEMENTATION_PLAN.md) · [Design System](./docs/DESIGN.md) · [Infrastructure Guide](./docs/SETUP_INFRA.md) · [Dual Deployment Guide](./docs/DEPLOYMENT.md)

---

<p align="center">
  © 2026 EgimuLMS · Created by <a href="https://github.com/nouseeme">Noufal Rizka</a>
</p>

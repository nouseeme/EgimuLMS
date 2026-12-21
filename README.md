# EgimuLMS

A calm, Notion-inspired **Cohort & Mentoring LMS Portal** built for Turkish scholarship mentoring (**YTB & TDV**) across Indonesia (`WIB`/`WITA`/`WIT`) and Türkiye (`TRT`) timezones.

## Highlights

- **Zero-Setup Preview Mode**: Run locally with an in-process PostgreSQL database (`@electric-sql/pglite`), seeded cohort data, and an instant role switcher (`Admin`, `Mentor`, `Mentee`, and first-run onboarding flows) when `PREVIEW_MODE="true"`.
- **Timezone-Aware Scheduling & `.ics` Calendar Sync**: All sessions are stored in UTC and rendered in each user's local timezone with explicit timezone labels (`WIB`, `WITA`, `WIT`, `TRT`), Smart Live Banners, 45-minute active + 15-minute break blocks, and personal `.ics` calendar subscription feeds.
- **Native Writing & Inline Review (`<DocumentEngine />`)**: Built with **Tiptap**, featuring single-canvas editing, tables, sticky formatting toolbar, Google Docs-style inline text highlights & review comments, orphaned-comment preservation (`originalQuote`), and server-enforced review permissions.
- **Collapsible Attendance & Teaching Hours (`Session → Hour → Attendance`)**: Instant optimistic roll-call toggles with 1-second debounced bulk auto-save, session-level completion overrides, and automated mentor hour tracking.
- **Shared Resource Library & 2-Level Q&A**: Single-source-of-truth materials and unlisted YouTube embeds with dynamic tag chips, Notion-style Filter / Group / Sort / Search, and 2-level Q&A threads with `@mention` and soft-delete (`(deleted comment)`).
- **Private Cohort Access & Role Management**: Google OAuth via **Better Auth** with **First-Admin Bootstrap** (first sign-in on an empty production database becomes the primary Admin and immediately locks sign-up to whitelist-only), bulk email whitelisting, inline role switching, and Admin Inspect Mode.
- **PWA & Event-Driven Web Push**: Native W3C Web Push (`web-push` with VAPID keys) dispatched non-blocking via Next.js `after()`.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript) |
| **Styling** | Tailwind CSS v4 + Notion-inspired design tokens |
| **Database & ORM** | Neon Serverless PostgreSQL + Drizzle ORM (+ PGlite for local Preview Mode) |
| **Authentication** | Better Auth (Google OAuth + Email Whitelist + First-Admin Bootstrap) |
| **Editor & Review** | Tiptap (`@tiptap/react`, `@tiptap/extension-table`) |
| **Calendar & Push** | `ical-generator`, `web-push` (VAPID), `driver.js`, `sonner` |

## Quick Start (Preview Mode)

Run the full application locally with seeded demo data and no external database or OAuth setup:

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login) and pick any demo role (`Mentee`, `Mentor`, `Admin`, or first-time onboarding accounts). You can switch roles or reset demo data anytime from the sidebar footer.

## Production Deployment

1. Set `PREVIEW_MODE="false"` (or omit it) and configure `DATABASE_URL` (Neon), `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and VAPID keys.
2. Push the Drizzle schema to Neon:
   ```bash
   npx drizzle-kit push
   ```
3. Deploy to Vercel and sign in with your Google account first to initialize the primary Admin and lock registration to whitelist-only.

See the full guides in `docs/`:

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
```

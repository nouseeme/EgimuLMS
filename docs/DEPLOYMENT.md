# Dual Deployment Guide (Production & Live Preview) — EgimuLMS

EgimuLMS supports running **two independent deployments** from a single repository:

1. **Production Deployment** — Connected to Neon PostgreSQL, Google OAuth SSO, First-Admin Bootstrap, Web Push notifications, and a custom domain (`lms.egimu.com`).
2. **Live Preview / Demo Deployment** — Runs in `PREVIEW_MODE="true"` using an in-process PGlite database with seeded cohort data and an instant role switcher, completely isolated from production data and requiring no external database or OAuth credentials.

This guide also covers **decoupled CI/CD deployment** using **GitHub Actions + Vercel CLI**, allowing the source repository to live on one GitHub account while deploying to a separate Vercel account or organization team without linking GitHub OAuth to Vercel.

---

## Architecture Overview

```mermaid
flowchart LR
  Repo["Git Repository (main)"] -->|"GitHub Actions (Vercel CLI)"| Prod["Production Project (Organization Vercel)"]
  Repo -->|"Native Git Integration or Second Workflow Job"| Demo["Preview / Demo Project (Standalone Vercel)"]

  Prod --> Neon["Neon PostgreSQL + Google OAuth"]
  Demo --> PGlite["In-Process PGlite (Seeded Demo Data)"]
```

| Dimension | Production Deployment | Live Preview / Demo Deployment |
| :--- | :--- | :--- |
| **`PREVIEW_MODE`** | `false` (or omitted) | `true` |
| **Database** | Neon Serverless PostgreSQL (`DATABASE_URL`) | In-process PGlite (auto-seeded per instance) |
| **Authentication** | Better Auth + Google OAuth + Whitelist | Instant Role Switcher (cookie-based) |
| **In-App Notifications** | Enabled (persisted in Neon) | Enabled (persisted in PGlite) |
| **PWA Web Push** | Enabled (VAPID keys) | Optional (add VAPID keys to enable) |
| **Recommended Trigger** | GitHub Actions → Vercel CLI | Native Vercel Git Import or GitHub Actions |

---

## 1. Production Deployment (Decoupled GitHub → Vercel via CLI)

Use this setup when your GitHub repository and your Vercel team belong to **different accounts** and you do not want to link or clone the repository inside Vercel.

### Step 1: Link the Project Locally with Vercel CLI

Run these commands once from the repository root using the target Vercel account/team:

```bash
npx vercel login
npx vercel link
```

When prompted:
- Select the target **Vercel Scope / Team**.
- Create a new Vercel project (e.g., `egimu-lms-prod`) or link an existing one.
- Accept the detected Next.js settings.

This creates a local, gitignored `.vercel/project.json` containing:
- `orgId` → your `VERCEL_ORG_ID`
- `projectId` → your `VERCEL_PROJECT_ID`

### Step 2: Configure Production Environment Variables in Vercel

In the Vercel dashboard (**Project → Settings → Environment Variables**), configure the full production set (see [Infrastructure Guide](./SETUP_INFRA.md) for provisioning Neon, Google OAuth, and VAPID keys):

```env
PREVIEW_MODE="false"
NEXT_PUBLIC_APP_URL="https://lms.egimu.com"
DATABASE_URL="postgresql://..."
BETTER_AUTH_SECRET="<32-byte-base64>"
BETTER_AUTH_URL="https://lms.egimu.com"
GOOGLE_CLIENT_ID="<google-client-id>"
GOOGLE_CLIENT_SECRET="<google-client-secret>"
ADMIN_EMAILS="admin@example.com"
NEXT_PUBLIC_VAPID_PUBLIC_KEY="<vapid-public-key>"
VAPID_PRIVATE_KEY="<vapid-private-key>"
VAPID_SUBJECT="mailto:admin@example.com"
```

### Step 3: Create a Vercel API Token

1. In the target Vercel account, open **Account Settings → Tokens**.
2. Create a new token scoped to the target **Team** (e.g., `github-actions-deploy`).
3. Copy the token value securely.

### Step 4: Add GitHub Actions Secrets

In your GitHub repository, open **Settings → Secrets and variables → Actions** and add:

| Secret Name | Value |
| :--- | :--- |
| `VERCEL_TOKEN` | API token from Step 3 |
| `VERCEL_ORG_ID` | `orgId` from `.vercel/project.json` (e.g., `team_xxxxxxxxxxxx`) |
| `VERCEL_PROJECT_ID` | `projectId` from `.vercel/project.json` (e.g., `prj_xxxxxxxxxxxx`) |

### Step 5: Automated Deploy Workflow

The repository includes [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml), which automatically runs on every push to `main` (and supports manual triggers via `workflow_dispatch`):

```yaml
name: Deploy to Vercel Production

on:
  push:
    branches:
      - main
  workflow_dispatch:

env:
  VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Install Vercel CLI
        run: npm install --global vercel@latest

      - name: Deploy to Vercel Production (Remote Build)
        run: vercel deploy --prod --yes --token=${{ secrets.VERCEL_TOKEN }}
```

### Step 6: Domain & First-Admin Bootstrap

1. In Vercel (**Project → Settings → Domains**), add your custom domain (e.g., `lms.egimu.com`) and point the DNS `CNAME` record to `cname.vercel-dns.com`.
2. Push to `main` to trigger the first production deployment.
3. Immediately visit `/login` on the production domain and sign in with your primary Google account. On an empty database, the first authenticated user is promoted to `ADMIN` and open sign-up automatically locks to **whitelist-only**.

---

## 2. Live Preview / Demo Deployment (`PREVIEW_MODE`)

Use this setup to host a public interactive demo alongside production without sharing any database, user records, or OAuth credentials.

### Minimum Environment Variables

Only **one** environment variable is required:

```env
PREVIEW_MODE="true"
```

### Optional Environment Variables (Custom URL & Web Push)

- **In-app notifications** (header notification bell, unread badges, and notification feed) work automatically with `PREVIEW_MODE="true"` alone.
- To also demonstrate **PWA Web Push notifications** and match the deployed demo URL, add:

```env
PREVIEW_MODE="true"
NEXT_PUBLIC_APP_URL="https://demo.example.com"
NEXT_PUBLIC_VAPID_PUBLIC_KEY="<vapid-public-key>"
VAPID_PRIVATE_KEY="<vapid-private-key>"
VAPID_SUBJECT="mailto:admin@example.com"
```

> [!NOTE]
> Generate a separate VAPID key pair (`npx web-push generate-vapid-keys`) for the Preview deployment rather than reusing production keys.

### Deployment Options for Preview

- **Option A — Direct Vercel Git Import (Recommended for personal/demo account):**
  Import the repository into a separate Vercel project, set the environment variables above, and deploy. Every push to `main` updates the live demo automatically alongside the GitHub Actions production deploy.
- **Option B — Second Job in GitHub Actions:**
  Link a second Vercel project and add a parallel job in `.github/workflows/deploy.yml` using separate secrets (`VERCEL_DEMO_TOKEN`, `VERCEL_DEMO_ORG_ID`, `VERCEL_DEMO_PROJECT_ID`).

### Serverless Persistence Note

In `PREVIEW_MODE="true"`, PGlite runs in-process inside the serverless runtime. Seeded cohorts, classes, assignments, and comments are initialized automatically on boot, while interactive edits made during a demo session may reset when a serverless instance cold-starts or scales.

---

## 3. Security Checklist for Public Repositories

- Keep `.env.local`, `.env.vercel`, and `.vercel/` excluded via `.gitignore`—never commit secrets or real project IDs.
- Store all deployment tokens and IDs exclusively in **GitHub Actions Secrets** and **Vercel Environment Variables**.
- Never reuse production `DATABASE_URL`, `BETTER_AUTH_SECRET`, or Google OAuth credentials in a Preview deployment.

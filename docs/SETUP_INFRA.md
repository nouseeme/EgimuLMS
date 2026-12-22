# Infrastructure & Deployment Guide — EgimuLMS (`lms.egimu.com`)

Step-by-step guide to provision **Neon PostgreSQL**, **Google OAuth SSO**, **VAPID Web Push keys**, and **Vercel deployment** with a custom domain when moving from **Preview Mode** to **Production**.

> [!TIP]
> While `PREVIEW_MODE="true"`, the app runs locally using an in-process PGlite PostgreSQL instance with seeded demo data and no external accounts. Setting `PREVIEW_MODE="false"` (or omitting it) switches automatically to `DATABASE_URL` (Neon) and Google OAuth.

---

## 1. Database: Neon Serverless PostgreSQL

1. Open [console.neon.tech](https://console.neon.tech) and create a new project (e.g., `egimu-lms`) in your preferred region (such as `ap-southeast-1` Singapore or `eu-central-1` Frankfurt).
2. Click **Connect**, enable **Connection pooling**, and copy the pooled `DATABASE_URL`:
   ```env
   DATABASE_URL="postgresql://neondb_owner:xxxx@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
   ```
3. Push the Drizzle schema from your local terminal:
   ```bash
   npx drizzle-kit push
   ```

---

## 2. Google OAuth SSO (Google Cloud Console)

1. Open [console.cloud.google.com](https://console.cloud.google.com) and create/select a project (e.g., `egimulms`).
2. Navigate to **APIs & Services → OAuth consent screen** (Google Auth Platform):
   - **Audience:** `External`
   - **Branding:**
     - **App name:** `EgimuLMS`
     - **Application home page:** `https://lms.egimu.com`
     - **Privacy policy link:** `https://lms.egimu.com/privacy`
     - **Terms of service link:** `https://lms.egimu.com/terms`
     - **Authorized domains:** `egimu.com`
   - Under **Audience**, click **Publish App** (only basic `openid`, `email`, and `profile` scopes are requested).
3. Navigate to **Clients → Create Client**:
   - **Application type:** `Web application`
   - **Authorized JavaScript origins:**
     - `http://localhost:3000`
     - `https://lms.egimu.com`
   - **Authorized redirect URIs:**
     - `http://localhost:3000/api/auth/callback/google`
     - `https://lms.egimu.com/api/auth/callback/google`
4. Copy the generated `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

---

## 3. Generate Auth Secret & VAPID Keys

Run the following commands in the project directory:

```bash
# Generate BETTER_AUTH_SECRET (32-byte base64)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Generate VAPID keys for PWA Web Push
npx web-push generate-vapid-keys
```

---

## 4. Deploy to Vercel & Connect `lms.egimu.com`

> [!TIP]
> Running **both** a Production instance and a standalone Live Preview (`PREVIEW_MODE="true"`) deployment—or deploying across separate GitHub and Vercel accounts via GitHub Actions—is documented in [Dual Deployment Guide](./DEPLOYMENT.md).

1. Push the repository to GitHub and import it at [vercel.com/new](https://vercel.com/new) (Next.js preset is detected automatically), or configure GitHub Actions + Vercel CLI as described in [DEPLOYMENT.md](./DEPLOYMENT.md).
2. Configure the following **Environment Variables** in Vercel:

| Variable | Example Value | Description |
| :--- | :--- | :--- |
| `PREVIEW_MODE` | `false` | Must be `false` (or omitted) in production. |
| `DATABASE_URL` | `postgresql://...` | Pooled connection string from Neon. |
| `BETTER_AUTH_SECRET` | `<32-byte-base64>` | Session encryption secret for Better Auth. |
| `BETTER_AUTH_URL` | `https://lms.egimu.com` | Public base URL for auth callbacks. |
| `NEXT_PUBLIC_APP_URL` | `https://lms.egimu.com` | Public base URL for links and `.ics` feeds. |
| `GOOGLE_CLIENT_ID` | `xxxx.apps.googleusercontent.com` | From Google Cloud Console. |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-xxxx` | From Google Cloud Console. |
| `ADMIN_EMAILS` | `admin@example.com` *(optional)* | Optional comma-separated Admin emails. On an empty DB, the first Google sign-in automatically becomes the primary Admin. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | `<vapid-public-key>` | Public VAPID key for Web Push. |
| `VAPID_PRIVATE_KEY` | `<vapid-private-key>` | Private VAPID key for Web Push. |
| `VAPID_SUBJECT` | `mailto:admin@example.com` | Contact URI for Web Push. |

3. Deploy the project, then go to **Project Settings → Domains** and add `lms.egimu.com`.
4. Add the DNS `CNAME` record (`lms` → `cname.vercel-dns.com`) at your DNS provider.
5. Visit `https://lms.egimu.com/login` and sign in immediately with your primary Google account to initialize the first Admin and lock registration to whitelist-only.

---

## 5. Local Environment Reference (`.env.local`)

### Preview Mode (Local Demo)
```env
PREVIEW_MODE="true"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Real Database & OAuth Mode
```env
PREVIEW_MODE="false"
DATABASE_URL="postgresql://..."
BETTER_AUTH_SECRET="..."
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
```

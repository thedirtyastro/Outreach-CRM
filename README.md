# OutReach CRM

A full-stack CRM for freelancers and agencies to track outreach leads from LinkedIn, Twitter, GitHub, and Instagram. Includes a Next.js web app, a Chrome extension for one-click profile capture, and a structured service layer ready to be extracted into a standalone API.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Credentials](#getting-credentials)
- [Local Setup](#local-setup)
- [Environment Variables Reference](#environment-variables-reference)
- [Running the App](#running-the-app)
- [Chrome Extension](#chrome-extension)
- [Feature Guide](#feature-guide)
- [API Authentication](#api-authentication)
- [Deployment](#deployment)
- [Known Limitations](#known-limitations)

---

## Features

- **Lead Management** — Add, edit, and track leads with 15 pipeline statuses, 4 priority levels, tagging, budgets, and project types
- **Kanban Pipeline** — Drag-and-drop board view of your leads by status
- **Email Outreach** — Compose and send emails via Resend, with open/click tracking and thread view
- **Email Templates** — Reusable templates with variable substitution (7 built-in types)
- **Follow-ups** — Scheduled follow-up tasks with due dates
- **Meetings** — Track calls, video calls, and in-person meetings against leads
- **Notes** — Pinnable notes per lead
- **Activity Feed** — Auto-logged timeline of all actions taken on a lead
- **Analytics** — Charts and metrics on pipeline performance, conversion rates, and outreach activity
- **Client Acquisition Tracker** — Daily outreach goals, streaks, an activity heatmap, a conversion funnel, and a forecast
- **Import and export** — Import leads from Excel or CSV, and export them to CSV
- **Calendar** — Month, week, and agenda views of scheduled follow-ups and meetings
- **Notifications** — In-app notification bell for reminders and events
- **Admin Panel** — User list, platform analytics, and system status
- **Settings** — Email signature, notification preferences, timezone, and API key management
- **Chrome Extension** — One-click lead capture from LinkedIn, Twitter/X, GitHub, and Instagram
- **API Key Auth** — Generate a personal API key for use with the Chrome extension or external integrations

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Language | TypeScript 5 |
| Database | Supabase (PostgreSQL) |
| Auth | better-auth v1 + PostgreSQL adapter |
| Email | Resend + React Email |
| UI | Radix UI + Tailwind CSS v4 |
| Charts | Recharts |
| Tables | TanStack Table |
| Forms | React Hook Form + Zod v4 |
| State | Zustand |
| Drag & drop | dnd-kit |
| Spreadsheets | SheetJS (`xlsx`) |
| Animations | Framer Motion |

---

## Project Structure

```
outreach-crm/
├── apps/
│   └── web/                 Next.js 16 — frontend + API routes (BFF)
│       ├── app/             App Router pages and API route handlers
│       ├── components/      React UI components
│       ├── hooks/           Custom React hooks
│       ├── lib/             Client utilities, API client, re-exports
│       ├── store/           Zustand state stores
│       └── .env.example     App-level env reference
│
├── packages/
│   ├── shared/              Types + Zod schemas (no Node deps — safe everywhere)
│   ├── database/            Supabase client, table types, SQL migrations
│   └── server/              Service layer, auth, Resend client
│
├── extension/               Chrome Extension (Manifest V3)
├── SPECIFICATION.md         Detailed application specification
├── .env.example             Root env reference → copy to apps/web/.env.local
└── package.json             npm workspaces root
```

---

## Prerequisites

- **Node.js** 20+ and **npm** 10+
- **Supabase account** — free tier at [supabase.com](https://supabase.com) for PostgreSQL database
- **Resend account** — for sending transactional emails ([resend.com](https://resend.com))

---

## Getting Credentials

### Supabase

1. Sign up at [supabase.com](https://supabase.com) and create a new project
2. Go to **Project Settings → API** and copy:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
3. Go to **Project Settings → Database** and copy the **Connection string** (URI mode):
   ```
   DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres
   ```
4. Open the **SQL Editor** and run both migrations in order:
   - `packages/database/migrations/001_initial_schema.sql` creates the CRM tables
   - `packages/database/migrations/002_acquisition_tracker.sql` creates the acquisition tracker tables

### Resend (Email)

1. Sign up at [resend.com](https://resend.com)
2. Go to **API Keys** → click **Create API Key** → copy it:
   ```
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxx
   ```
3. Go to **Domains** → add and verify your sending domain (or use `onboarding@resend.dev` for testing):
   ```
   RESEND_FROM_EMAIL=OutReach CRM <noreply@yourdomain.com>
   ```
4. Go to **Webhooks** → click **Add Webhook**
   - Set endpoint to `https://your-domain.com/api/webhooks/resend`
   - Select events: `email.delivered`, `email.opened`, `email.clicked`, `email.bounced`, `email.complained`
   - Copy the signing secret:
     ```
     RESEND_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxx
     ```
   > For local development you can use [ngrok](https://ngrok.com) to expose `localhost:3000` and point the webhook at your ngrok URL.

### Auth Secret

Generate a random 32-character string for session signing:

```bash
# macOS / Linux
openssl rand -base64 32

# Or use node
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

```
BETTER_AUTH_SECRET=<paste the generated string>
```

---

## Local Setup

### 1. Clone and install

```bash
git clone https://github.com/thedirtyastro/Outreach-CRM.git
cd Outreach-CRM
npm install
```

### 2. Configure environment variables

```bash
cp .env.example apps/web/.env.local
```

Open `apps/web/.env.local` and fill in all required values (see [Environment Variables Reference](#environment-variables-reference) below).

### 3. Create the auth tables

The SQL migrations don't include the better-auth tables (`user`, `session`, `account`, `verification`). Create them with the better-auth CLI:

```bash
npx dotenv-cli -e apps/web/.env.local -- npx auth@latest migrate --config packages/server/src/auth.ts
```

### 4. Start the development server

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

### 5. Create your account

Navigate to [http://localhost:3000/signup](http://localhost:3000/signup) and register. No email verification is required in the default configuration.

---

## Environment Variables Reference

Copy `.env.example` to `apps/web/.env.local` and set these values:

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase service role key (server-side only) |
| `DATABASE_URL` | ✅ | Postgres connection string for better-auth |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public base URL — `http://localhost:3000` in dev, your domain in production |
| `BETTER_AUTH_SECRET` | ✅ | Random 32-char string for signing sessions |
| `RESEND_API_KEY` | ✅ | API key from [resend.com/api-keys](https://resend.com/api-keys) |
| `RESEND_FROM_EMAIL` | ✅ | Verified sender address, e.g. `OutReach CRM <noreply@yourdomain.com>` |
| `RESEND_WEBHOOK_SECRET` | ✅ | Webhook signing secret from [resend.com/webhooks](https://resend.com/webhooks) |
| `ADMIN_EMAIL` | ☐ | Email address of the account that can open `/admin` |
| `BETTER_AUTH_URL` | ☐ | Overrides `NEXT_PUBLIC_APP_URL` as the auth base URL |
| `NGROK_HOSTNAME` | ☐ | Fixed ngrok hostname to trust in development |
| `AWS_ACCESS_KEY_ID` | ☐ | AWS access key (reserved for S3 uploads) |
| `AWS_SECRET_ACCESS_KEY` | ☐ | AWS secret key |
| `AWS_REGION` | ☐ | AWS region, e.g. `us-east-1` |
| `AWS_S3_BUCKET` | ☐ | S3 bucket name |
| `R2_ACCOUNT_ID` | ☐ | Cloudflare account ID (reserved for R2 uploads) |
| `R2_ACCESS_KEY_ID` | ☐ | R2 access key |
| `R2_SECRET_ACCESS_KEY` | ☐ | R2 secret key |
| `R2_BUCKET` | ☐ | R2 bucket name |
| `R2_PUBLIC_URL` | ☐ | R2 public URL, e.g. `https://pub-xxxx.r2.dev` |

> The S3 and R2 variables are placeholders. The code doesn't read them yet; see [Known Limitations](#known-limitations).

---

## Running the App

All commands run from the repo root:

```bash
npm run dev        # Start dev server → http://localhost:3000
npm run build      # Production build
npm run start      # Start production server
npm run lint       # Lint apps/web
npm run lint:all   # Lint all workspaces
```

To run commands directly inside the web app:

```bash
npm run dev --workspace=apps/web
```

---

## Chrome Extension

The extension captures lead profiles from LinkedIn, Twitter/X, GitHub, and Instagram with one click, and saves them directly to your CRM.

### Build the extension

```bash
# From the repo root — install if needed
npm install

# Build to extension/dist/
node extension/build.mjs

# Watch mode during development
node extension/build.mjs --watch
```

### Load in Chrome

> `extension/manifest.json` refers to `icons/icon16.png`, `icon32.png`, `icon48.png` and `icon128.png`, which aren't in the repository. Add them to `extension/icons/` and rebuild first, or Chrome will refuse to load the extension.

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `extension/dist/` folder

### Connect to your CRM

1. In the CRM, go to **Settings → API Key** and click **Generate API Key**
2. Click the extension icon in your browser toolbar
3. Click the ⚙ settings icon
4. Paste your API key
5. Set the CRM URL (default: `http://localhost:3000`)
6. Click **Save Settings**

Now visit any supported profile and a save card will appear automatically.

| Site | Data extracted |
|---|---|
| LinkedIn | Name, headline, company, location, bio, profile image |
| Twitter / X | Name, bio, location, profile image |
| GitHub | Name, bio, company, location, email |
| Instagram | Name, bio, profile image |

---

## Feature Guide

### Dashboard

The home screen at `/dashboard` shows:
- Key metrics: total leads, win rate, revenue pipeline, active follow-ups
- Leads-by-status chart and platform breakdown
- Recent activity feed

### Lead Management (`/dashboard/leads`)

- **Add a lead** — click **New Lead**, fill in contact details, choose the platform and initial status
- **Search** — find leads from the toolbar
- **Import** — upload an `.xlsx` or `.xls` file with the toolbar **Import** button, which also offers a template. `name` and `platform` are required. CSV import is under **Settings → Data**
- **Export** — download all leads as CSV from **Settings → Data**

#### Lead detail page (`/dashboard/leads/[id]`)

Each lead has a detail page with these tabs:
- **Emails** — composed threads with open/click status indicators
- **Notes** — pinnable free-text notes
- **Meetings** — logged calls, video calls, and in-person meetings
- **Attachments** — uploaded files linked to the lead
- **Activity** — auto-generated timeline of all interactions

### Pipeline (`/dashboard/pipeline`)

Kanban board with columns for each status. Drag cards between columns to update lead status in real time.

Available statuses: `New → Initiated → Message Sent → Viewed → Responded → Interested → Meeting Scheduled → Proposal Sent → Negotiation → Waiting → Won / Lost / Ghosted / Rejected / Archived`

### Emails (`/dashboard/emails`)

- Compose emails from any lead's detail page or the Emails section
- Select a template or write from scratch
- View threaded email history per lead
- Open and click events are tracked automatically via Resend webhooks

### Email Templates (`/dashboard/templates`)

- Create reusable templates with subject and body
- Insert variables like `{{name}}`, `{{company}}` that get replaced on send
- Template types: Introduction, Follow-up, Reminder, Proposal, Meeting Confirmation, Thank You, Custom
- Mark a template as default to pre-select it in the compose dialog

### Follow-ups (`/dashboard/followups`)

- Schedule a follow-up against any lead with a due date
- Mark as completed
- Overdue follow-ups are highlighted

### Meetings (`/dashboard/calendar` and lead detail)

- Log meetings of type: Call, Video, In-Person, Other
- Set start/end times, location, and meeting URL
- View all meetings in the Calendar view (month, week, or agenda)

### Client Acquisition (`/dashboard/acquisition`)

- Set daily targets per platform, plus calls, meetings, and revenue
- Log each outreach and mark replies, meetings, proposals, and wins
- See progress, streaks, a heatmap, a conversion funnel, insights, and a forecast

### Admin Panel (`/admin`)

- Browse users, platform analytics, and system status
- Set `ADMIN_EMAIL` to the account that should have access

### Analytics (`/dashboard/analytics`)

- Pipeline funnel showing conversion at each stage
- Leads by platform breakdown
- Email engagement rates (open, click, bounce)
- Activity volume over time

### Settings (`/dashboard/settings`)

- **Profile** — update your name and profile image
- **Notifications** — toggle email, desktop, follow-up reminders, and meeting reminders
- **Email** — set your default email signature and toggle open/click tracking
- **Timezone** — select your local timezone for follow-up and meeting times
- **API Key** — generate or regenerate a personal API key for Chrome extension and external API access

---

## API Authentication

The API is designed for two authentication methods:

**1. Session cookie** (browser)
Standard better-auth session set on login. Used automatically by the web app.

**2. API key** (external / Chrome extension)
Pass the key generated in Settings in one of these headers:

```
X-API-Key: your-api-key
# or
Authorization: Bearer your-api-key
```

---

## Deployment

Deploy `apps/web` to [Vercel](https://vercel.com) (recommended) or any Node.js host.

### Vercel

1. Connect your repository in the Vercel dashboard
2. Set **Root Directory** to `apps/web`
3. Set **Framework Preset** to Next.js
4. Add all environment variables from the [reference table above](#environment-variables-reference) in **Project Settings → Environment Variables**
5. Deploy

The local `packages/` are compiled at build time via `transpilePackages` in `next.config.ts` — no separate build step is needed for them.

### Resend webhook in production

After deploying, update your Resend webhook endpoint to `https://your-domain.com/api/webhooks/resend` and ensure `RESEND_WEBHOOK_SECRET` is set to the same signing secret shown in the Resend dashboard.

---

## Known Limitations

- **API keys and webhooks are redirected to login.** `apps/web/proxy.ts` sends any request without a session cookie to `/login`. This affects API-key requests, including the Chrome extension's, and the Resend webhook, so opens and clicks aren't recorded. Those paths need to be allowed in the proxy.
- **Attachments save details only.** Uploading a file records its name, size, and type. The file itself isn't stored until cloud storage is connected in `packages/server/src/services/attachment.service.ts`.
- **Recurring follow-ups and bulk lead updates have no interface yet.** The API accepts them, but the next recurrence isn't created automatically.

# Target Exam Tak

A UPSC / state-PCS test-prep platform: Next.js student app, a separate Next.js admin console, and a plain Express + Prisma + MySQL API. Bilingual (English/Hindi) throughout, with a server-authoritative test engine (scoring, timers and negative marking are computed on the backend — the client can never influence a result).

## Stack

- **Backend** (`/target-exam-backend-`) — Express 4, JavaScript, Prisma ORM, MySQL, JWT auth, role-based authorization, scheduled jobs, and Razorpay payments
- **Frontend** (`/frontend`) — Next.js 15 App Router, TypeScript, Tailwind CSS, shadcn-style components, `next-intl` (EN/HI)
- **Admin** (`/admin`) — Next.js 15 App Router, TypeScript, Tailwind CSS — separate app, same API, `ADMIN`-role only

## 1. Requirements

- Node.js 22+ and npm 10+
- Docker Desktop (for local MySQL) — or your own MySQL 8 server

## 2. Install

From the repo root (the backend workspace is named `backend` and lives in `target-exam-backend-`):

```bash
npm install
```

## 3. Environment variables

Create each env file from its example if it does not already exist. The backend loads `target-exam-backend-/.env`.

```bash
cp .env.example .env
cp target-exam-backend-/.env.example target-exam-backend-/.env
```

Also create `frontend/.env.local` and `admin/.env.local`:

```bash
echo "NEXT_PUBLIC_API_URL=http://localhost:4100/api" > frontend/.env.local
echo "NEXT_PUBLIC_ADMIN_API_URL=http://localhost:4100/api" > admin/.env.local
```

(The API defaults to port `4100`. If you change `PORT` in `target-exam-backend-/.env`, update both `NEXT_PUBLIC_*_API_URL` values to match.)

See `.env.example` for every variable, including:

- `DATABASE_URL` — MySQL connection string
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — set these to long random strings before anything beyond local dev
- `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` — leave blank in dev; free items still work, paid checkout requires real keys
- Email and SMS require a configured delivery adapter. See the [backend setup notes](target-exam-backend-/README.md).

## 4. MySQL setup (Docker)

```bash
npm run db:up
```

This starts MySQL 8 on `localhost:3307` (root password `root`, database `test_mela`) and Adminer at `http://localhost:8080`. Use the matching `DATABASE_URL` from the root env example in `target-exam-backend-/.env` when using Docker. Stop it with `npm run db:down`.

If you'd rather use your own MySQL server, just point `DATABASE_URL` at it — the app doesn't require Docker specifically, only a MySQL 8+ database. Note: Prisma Migrate needs a user with `CREATE DATABASE` privileges (for its shadow database), which is why local dev uses `root`; use a least-privilege user in production.

## 5. Prisma migration & seed

```bash
npm run prisma:migrate   # applies MySQL migrations for development
npm run prisma:seed      # optional, creates demo data (see below)
```

Seed data includes:

- Admin login: `admin@testmela.com` / `Admin@123`
- Student login: `student@testmela.com` / `Student@123`
- A course → test series → test volume → a 5-question bilingual practice test
- A sample blog post, current-affairs entry, and batch

## 6. Running the apps

Each in its own terminal (or use the root scripts):

```bash
npm run dev:backend    # Express API — http://localhost:4100/api
npm run dev:frontend   # Student app — http://localhost:3000
npm run dev:admin      # Admin console — http://localhost:3002
```

Open `http://localhost:3000`, sign in with the student account (or register a new one), and try a test. Open `http://localhost:3002` and sign in with the admin account to manage content.

## 7. Production build

```bash
npm run build   # builds backend, frontend, and admin in sequence
```

Or individually: `npm run build:backend`, `npm run build:frontend`, `npm run build:admin`.

Deploy API migrations with `npm run prisma:deploy -w backend`, then start Express with `npm run start:prod -w backend`. The frontend/admin apps run with `npm start` in their own directories after `next build`.

Backend unit/smoke tests run with `npm test -w backend`. Database-backed API tests run with `npm run test:e2e -w backend` after configuring and seeding a local test database.

## Typing tests

In the admin console, open **Typing Courses** to enter an English or Hindi passage, set the duration, qualifying WPM and minimum correct words, and publish the course. Students can start published tests from **Typing Tests** and see their saved results. The API computes WPM over the configured test duration and requires both thresholds for qualification.

## AI tutor

Signed-in students can open **AI Tutor** for blackboard lessons or practical walkthroughs with instrument labels. The site language determines the lesson language. The API saves each student's recent lessons in MySQL. In local development, the API loads `OPENAI_API_KEY` from the ignored `target-exam-backend-/.env.local` file. In production, inject the key through the deployment environment.

## 8. Importing legacy questions

From the admin Question Bank, use **Import Excel** and download the template.
The `.xlsx` template uses one row per question with bilingual question,
explanation, and option columns, plus `correctOption`, optional subject/topic,
comma-separated existing tag names, type, difficulty, and marks. Correct
option numbers can be comma-separated for multiple-choice questions. The
dialog previews and validates rows before import, supports up to 100 questions
per workbook, and reports row-specific validation issues.

The legacy question importer reads the original MySQL `questions` and
`questiontags` tables. Restore the legacy SQL dump into a separate scratch
database first; do not restore it over the application's database. Set
`DATABASE_URL` to the application's database and `LEGACY_DB_*` to the scratch
database connection, then run the importer from the repository root:

```powershell
$env:DATABASE_URL = "mysql://app_user:app_password@localhost:3306/test_mela"
$env:LEGACY_DB_HOST = "localhost"
$env:LEGACY_DB_PORT = "3306"
$env:LEGACY_DB_USER = "legacy_user"
$env:LEGACY_DB_PASSWORD = "legacy_password"
$env:LEGACY_DB_NAME = "legacy_import"
npm run import:legacy:questions -w backend
```

The import is repeatable: existing legacy question IDs and tag IDs are
recognized, questions without valid text/options/correct answers are logged
and skipped, and imported questions retain their legacy tags. A question
containing Devanagari is stored as Hindi; otherwise it is stored as English.
This does not translate content or infer separate bilingual translations. Use
`IMPORT_LIMIT` to run a small positive-integer sample first. To re-derive
question and option text from the source after a decoding fix, run
`npm run fix:legacy:question-entities -w backend` with the same environment.
Imported questions remain unpublished and follow the existing legacy
eligibility/review workflow.

## 9. Project layout

```
target-exam-backend-/    Express API — domain controllers and services (auth, users, catalog, test-series,
            tests, questions, attempts, notes, videos, blogs, current-affairs,
            batches, coins, coupons, payments), Prisma schema and migrations in prisma/
frontend/   Student-facing Next.js app, locale-prefixed routes (/en, /hi)
admin/      Admin console — separate Next.js app, English-only UI, ADMIN-role gated
legacy-static/   The original static HTML/CSS/JS prototype, kept for reference
```

## 10. Notes on the test engine

The API computes scoring, timers and negative marking in `target-exam-backend-/src/attempts/attempts.service.js`. It looks up the correct options in MySQL and computes marks from the student's selected options. Scheduled jobs auto-submit expired attempts, release expired slot reservations, sweep live-test state, and deliver due notification reminders.

## 11. Deployment (outline)

- **Database**: run `npm run prisma:deploy -w backend` against your production MySQL instance (this applies migrations without needing shadow-database privileges).
- **Backend**: prepare with `npm run build:backend` and run `npm run start:prod -w backend` behind a process manager or in a container. Set production `JWT_*` secrets, `RAZORPAY_*` keys, `CORS_ORIGINS` and `NODE_ENV=production`.
- **Frontend/Admin**: `npm run build:frontend` / `npm run build:admin`, then deploy the standard Next.js output (Vercel, or `next start` behind a reverse proxy). Point `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_ADMIN_API_URL` at your deployed backend origin.
- Put all three services behind HTTPS; the refresh-token cookie is marked `secure` automatically when `NODE_ENV=production`.

# EngineerReady AI

An AI-powered career development and placement readiness platform built for engineering students across every major branch (CSE/IT, AI & Data Science, ECE, Electrical, Mechanical, Civil, and Chemical).

## Features (Phases 1–5 Active)

### Active Modules & Foundation
- **Premium SaaS Landing Page (`/`)**: Navigation bar, Hero section with interactive branch preview, 8-module Platform Architecture section, How It Works workflow, Multi-discipline Engineering Branches explorer, CTA section, and Footer.
- **Full Supabase Authentication & Profile Persistence (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`)**: Email/password login, branch-aware signup, password recovery flow, and editable student profile persisted to `public.student_profiles`.
- **Student Dashboard UI (`/dashboard`, `/dashboard/settings`)**: Responsive desktop sidebar and mobile drawer navigation, active engineering branch switcher, Competency Blueprint chart synced to live session data, and server-side integration status checks.
- **Module 1 — AI Communication Coach (`/dashboard/communication-coach`)**: Branch-specific technical & STAR prompts, voice dictation via Gemini audio transcription, server-side Gemini API (`gemini-3.5-flash-lite`) structured rubric scoring (Clarity, Structure, Technical Precision), executive rewrite, and session history persisted to `public.communication_sessions` with RLS.
- **Module 2 — AI Mock Interview (`/dashboard/mock-interview`)**: Multi-turn 1-on-1 video interview stage with branch-tailored AI interviewer, custom self-practice questions (optional custom-only or AI follow-up blend), voice dictation, turn-by-turn feedback, final hire-readiness scorecard, and persistence in `public.mock_interviews` with RLS.
- **Module 3 — AI Resume and CV Builder (`/dashboard/resume-builder`)**: Multi-version engineering CV editor with branch-specific starters, live print-ready ATS preview (`Export PDF`), Gemini ATS scorecard, missing keyword insights, 1-click AI summary polish & bullet rewrites, and persistence in `public.resumes` with RLS.
- **Module 4 — Engineering Mock Tests (`/dashboard/mock-tests`)**: Timed branch-core, quantitative aptitude, logical/verbal, and full placement assessments generated via Gemini, live countdown timer & question navigator, server-graded topic accuracy breakdown, AI study prescription, and persistence in `public.mock_test_attempts` with RLS.

### Planned Platform Modules (Phases 6–9)
5. **Career Roadmap** — Semester-by-semester preparation milestones
6. **Job and Placement Preparation** — Company-pattern playbooks and pipeline tracking
7. **Performance Analytics** — Composite readiness index and topic mastery trends
8. **AI Career Mentor** — Context-aware guidance for projects, internships, and roles

## Technology Stack

- **Framework:** Next.js 15 (App Router) + TypeScript (`strict: true`)
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui (Radix UI primitives) + Lucide Icons
- **Authentication & Database:** Supabase Auth + PostgreSQL with Row Level Security (RLS)
- **AI Layer (Phases 2–9):** Gemini API (server-side only)
- **Hosting:** Vercel

## Installation & Local Development

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/Siddhi-patil29/EngineerReady-AI.git
   cd EngineerReady-AI
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (never commit `.env.local` or any `.env*` secret file):
   ```bash
   cp .env.example .env.local
   ```

   Required and upcoming environment variable names:
   - `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase public anon key (protected by RLS)
   - `NEXT_PUBLIC_APP_URL` — Base URL (e.g., `http://localhost:3000` locally)
   - `GEMINI_API_KEY` — Server-side only Gemini API key (used starting Phase 2; never prefix with `NEXT_PUBLIC_`)

3. **Apply the Supabase database schema:**
   Open your Supabase Project → **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql) to create the `student_profiles` table, Row Level Security policies, and `handle_new_student()` signup trigger.

4. **Start the local development server:**
   ```bash
   npm run dev
   ```
   Visit [http://localhost:3000](http://localhost:3000).

5. **Run quality checks:**
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

## GitHub & Vercel Deployment

### Push to GitHub
```bash
git add .
git status
git commit -m "feat: complete EngineerReady AI Phase 1 foundation"
git branch -M main
git push -u origin main
```

### Deploy on Vercel
1. Go to [Vercel](https://vercel.com) → **Add New Project** and import `Siddhi-patil29/EngineerReady-AI`.
2. Framework preset is automatically detected as **Next.js**.
3. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_APP_URL` (set to your deployed `https://...vercel.app` URL)
   - `GEMINI_API_KEY` (when enabling Phase 2+ AI endpoints)
4. In **Supabase → Authentication → URL Configuration**, add `https://<your-vercel-domain>/auth/callback` to **Redirect URLs**.
5. Click **Deploy**.

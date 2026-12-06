# EngineerReady AI

An AI-powered career development and placement readiness platform built for engineering students across every major branch (CSE/IT, AI & Data Science, ECE, Electrical, Mechanical, Civil, and Chemical).

- **Live Web App:** [https://engineerready-ai.vercel.app](https://engineerready-ai.vercel.app)
- **GitHub Repository:** [https://github.com/Siddhi-patil29/EngineerReady-AI](https://github.com/Siddhi-patil29/EngineerReady-AI)

## Platform Modules, Quality Upgrade & Trust Pages (Stages 1–5)

### Core Modules & Honest Release Statuses
- **Premium SaaS Landing Page (`/`)**: Navigation bar, Hero section with interactive branch selector & light/dark theme toggle, 8-module Platform Architecture section with accurate release badges (`Available` / `Beta` / `Coming Soon`), Workflow Walkthrough (non-live rubric illustrations clearly labeled), Student Benefits, Strong CTA, and Footer.
- **Full Supabase Authentication & Profile Persistence (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`)**: Email/password login, branch-aware signup, password recovery flow, and editable student profile (`academic_year`, `current_semester`, `graduation_year`, `daily_goal_minutes`) persisted to `public.student_profiles`.
- **Personalized Student Dashboard (`/dashboard`, `/dashboard/settings`)**: Responsive desktop sidebar & mobile drawer navigation, Light/Dark theme switcher, dynamic student profile context (no hardcoded branch/year defaults), Daily Practice Goals tracker, Recent Activities feed, Competency Blueprint chart, and Self-Service Data Deletion (`DataDeletionCard` + `/api/account/data`).
- **Module 1 — AI Communication Coach (`Beta`, `/dashboard/communication-coach`)**: Explicit microphone/audio consent toggle, Start/Pause/Resume/Stop/Replay controls, `.mp3/.wav/.webm/.m4a` audio upload, measured WPM speech pace & pause heuristics, filler-word detection, AI grammar/vocabulary feedback, attempt progress comparison, and session persistence in `public.communication_sessions` with RLS.
- **Module 2 — AI Mock Interview (`Available`, `/dashboard/mock-interview`)**: Multi-turn 1-on-1 video interview stage with branch-tailored & resume-grounded AI interviewer (Technical, Core Fundamentals, HR/Behavioral, Mixed), custom self-practice questions, explicit voice consent with Pause/Replay dictation, turn-by-turn evaluation, final hire-readiness scorecard, and persistence in `public.mock_interviews` with RLS.
- **Module 3 — AI Resume and CV Builder (`Beta`, `/dashboard/resume-builder`)**: 8 ATS templates, typography & photo layout controls, 1-click Profile-Based Draft Generator, AI professional summary & bullet improvement, live JD keyword comparison, ATS compatibility audit, native A4 binary PDF export (`export-pdf.ts`), and version saving in `public.resumes` with RLS.
- **Module 4 — Engineering Mock Tests (`Available`, `/dashboard/mock-tests`)**: Timed CSE/IT, ECE, EE, ME, CE, Chemical & custom-branch assessments (Quantitative Aptitude, Logical/Verbal, Branch Core, Mixed), selectable difficulty & presets/custom counts, automatic server scoring, per-question explanations, AI study prescription, and historical tracking in `public.mock_test_attempts` with RLS.
- **Module 5 — Career Roadmap (`Available`, `/dashboard/career-roadmap`)**: Semester-by-semester milestone planner and prompt-first AI refinement calibrated to branch, semester, graduation year, weekly hours, and saved resume gaps, persisted in `public.career_roadmaps` with RLS.
- **Module 6 — Job and Placement Preparation (`Beta`, `/dashboard/placement-prep`)**: Live internship & job opening search across Remotive, Arbeitnow, Google-grounded web discovery, and curated branch career portals, plus AI company-pattern playbooks and application pipeline tracking in `public.placement_playbooks` and `public.placement_applications` with RLS.
- **Module 7 — Performance Analytics (`Beta`, `/dashboard/analytics`)**: Unified Composite Engineering Readiness Index gauge, 5-pillar SVG radar chart vs. target-role benchmarks, chronological score trajectory, mock-test topic mastery breakdown, drive funnel conversion metrics, and diagnostic snapshots persisted in `public.analytics_snapshots` with RLS.
- **Module 8 — AI Career Mentor (`Beta`, `/dashboard/career-mentor`)**: Context-aware multi-turn AI career mentorship grounded in the student's live branch, saved resume, Analytics Readiness Index, and tracked applications, featuring decision tradeoff matrices and persistent threads in `public.career_mentor_threads` with RLS.
- **Trust, Governance & Support Pages (`/about`, `/privacy`, `/terms`, `/contact`, `/help`)**: Transparent platform documentation, microphone/audio/AI disclosure privacy notice, terms of service, validated `/api/contact` feedback form, interactive FAQ, and authenticated self-service account/module data deletion (`/api/account/data`).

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
   npm test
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

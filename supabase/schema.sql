-- EngineerReady AI - Phase 1 PostgreSQL Schema (Supabase)
-- Run this in your Supabase SQL Editor before enabling live student accounts.

create table if not exists public.student_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  email text not null,
  engineering_branch text not null default 'cse-it',
  graduation_year integer not null default 2027 check (graduation_year between 2020 and 2040),
  target_role text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;

drop policy if exists "Students can view their own profile" on public.student_profiles;
create policy "Students can view their own profile"
  on public.student_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Students can insert their own profile" on public.student_profiles;
create policy "Students can insert their own profile"
  on public.student_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Students can update their own profile" on public.student_profiles;
create policy "Students can update their own profile"
  on public.student_profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Keep updated_at current on profile edits
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
  before update on public.student_profiles
  for each row execute procedure public.set_updated_at();

-- Automatic profile creation on new user signup with safe metadata parsing
create or replace function public.handle_new_student()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  raw_year text;
  parsed_year integer;
  raw_name text;
begin
  raw_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  raw_year := new.raw_user_meta_data ->> 'graduation_year';

  if raw_year ~ '^\d{4}$' then
    parsed_year := raw_year::integer;
    if parsed_year < 2020 or parsed_year > 2040 then
      parsed_year := 2027;
    end if;
  else
    parsed_year := 2027;
  end if;

  insert into public.student_profiles (
    id,
    full_name,
    email,
    engineering_branch,
    graduation_year
  )
  values (
    new.id,
    coalesce(raw_name, 'Engineering Student'),
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'engineering_branch'), ''), 'cse-it'),
    parsed_year
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_student() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_student();


-- Phase 2: AI Communication Coach sessions
create table if not exists public.communication_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  engineering_branch text not null,
  prompt_category text not null check (
    prompt_category in (
      'project_pitch',
      'technical_explanation',
      'behavioral_star',
      'system_tradeoff'
    )
  ),
  prompt_title text not null check (char_length(trim(prompt_title)) between 1 and 200),
  prompt_question text not null check (char_length(trim(prompt_question)) between 1 and 2000),
  student_response text not null check (char_length(trim(student_response)) between 10 and 8000),
  word_count integer not null default 0 check (word_count >= 0),
  filler_word_count integer not null default 0 check (filler_word_count >= 0),
  clarity_score integer not null check (clarity_score between 0 and 100),
  structure_score integer not null check (structure_score between 0 and 100),
  technical_precision_score integer not null check (technical_precision_score between 0 and 100),
  overall_score integer not null check (overall_score between 0 and 100),
  strengths text[] not null default '{}',
  improvements text[] not null default '{}',
  improved_rewrite text not null,
  coach_summary text not null,
  model_used text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_communication_sessions_user_created
  on public.communication_sessions (user_id, created_at desc);

alter table public.communication_sessions enable row level security;

drop policy if exists "Students can view their own communication sessions" on public.communication_sessions;
create policy "Students can view their own communication sessions"
  on public.communication_sessions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own communication sessions" on public.communication_sessions;
create policy "Students can insert their own communication sessions"
  on public.communication_sessions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own communication sessions" on public.communication_sessions;
create policy "Students can delete their own communication sessions"
  on public.communication_sessions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- Phase 3: AI Mock Interview sessions
create table if not exists public.mock_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  engineering_branch text not null,
  interview_type text not null check (
    interview_type in ('technical', 'hr_behavioral', 'core_fundamentals', 'mixed')
  ),
  difficulty text not null check (
    difficulty in ('internship', 'entry_level', 'advanced')
  ),
  target_role text not null check (char_length(trim(target_role)) between 1 and 120),
  status text not null default 'in_progress' check (
    status in ('in_progress', 'completed')
  ),
  total_questions integer not null default 5 check (total_questions between 1 and 8),
  current_question_index integer not null default 0 check (current_question_index >= 0),
  custom_questions text[] not null default '{}',
  resume_context text not null default '',
  transcript jsonb not null default '[]'::jsonb,
  technical_score integer check (technical_score is null or technical_score between 0 and 100),
  problem_solving_score integer check (problem_solving_score is null or problem_solving_score between 0 and 100),
  communication_score integer check (communication_score is null or communication_score between 0 and 100),
  overall_score integer check (overall_score is null or overall_score between 0 and 100),
  hire_readiness text,
  strengths text[] not null default '{}',
  gaps text[] not null default '{}',
  final_summary text,
  model_used text not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_mock_interviews_user_created
  on public.mock_interviews (user_id, created_at desc);

alter table public.mock_interviews enable row level security;

drop policy if exists "Students can view their own mock interviews" on public.mock_interviews;
create policy "Students can view their own mock interviews"
  on public.mock_interviews
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own mock interviews" on public.mock_interviews;
create policy "Students can insert their own mock interviews"
  on public.mock_interviews
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own mock interviews" on public.mock_interviews;
create policy "Students can update their own mock interviews"
  on public.mock_interviews
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own mock interviews" on public.mock_interviews;
create policy "Students can delete their own mock interviews"
  on public.mock_interviews
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- Phase 4: AI Resume & CV Builder
create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 150),
  engineering_branch text not null,
  target_role text not null check (char_length(trim(target_role)) between 1 and 120),
  contact_info jsonb not null default '{}'::jsonb,
  summary text not null default '',
  education jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  achievements text[] not null default '{}',
  ats_score integer check (ats_score is null or ats_score between 0 and 100),
  ats_feedback jsonb,
  model_used text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_updated
  on public.resumes (user_id, updated_at desc);

alter table public.resumes enable row level security;

drop policy if exists "Students can view their own resumes" on public.resumes;
create policy "Students can view their own resumes"
  on public.resumes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own resumes" on public.resumes;
create policy "Students can insert their own resumes"
  on public.resumes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own resumes" on public.resumes;
create policy "Students can update their own resumes"
  on public.resumes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own resumes" on public.resumes;
create policy "Students can delete their own resumes"
  on public.resumes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists resumes_set_updated_at on public.resumes;
create trigger resumes_set_updated_at
  before update on public.resumes
  for each row execute procedure public.set_updated_at();


-- Phase 5: Engineering Mock Tests
create table if not exists public.mock_test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  engineering_branch text not null,
  test_category text not null check (
    test_category in ('core_subjects', 'quantitative_aptitude', 'logical_verbal', 'full_placement')
  ),
  difficulty text not null check (
    difficulty in ('foundation', 'placement_ready', 'advanced')
  ),
  topic_focus text not null default '',
  status text not null default 'in_progress' check (
    status in ('in_progress', 'completed')
  ),
  question_count integer not null check (question_count between 3 and 30),
  duration_minutes integer not null check (duration_minutes between 3 and 90),
  questions jsonb not null default '[]'::jsonb,
  selected_answers jsonb not null default '{}'::jsonb,
  correct_count integer,
  score_percentage integer check (score_percentage is null or score_percentage between 0 and 100),
  time_spent_seconds integer check (time_spent_seconds is null or time_spent_seconds >= 0),
  topic_breakdown jsonb not null default '[]'::jsonb,
  ai_study_plan text,
  model_used text not null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_mock_test_attempts_user_created
  on public.mock_test_attempts (user_id, created_at desc);

alter table public.mock_test_attempts enable row level security;

drop policy if exists "Students can view their own mock test attempts" on public.mock_test_attempts;
create policy "Students can view their own mock test attempts"
  on public.mock_test_attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own mock test attempts" on public.mock_test_attempts;
create policy "Students can insert their own mock test attempts"
  on public.mock_test_attempts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own mock test attempts" on public.mock_test_attempts;
create policy "Students can update their own mock test attempts"
  on public.mock_test_attempts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own mock test attempts" on public.mock_test_attempts;
create policy "Students can delete their own mock test attempts"
  on public.mock_test_attempts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- Phase 6: Career Roadmap & Semester Milestones
create table if not exists public.career_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  engineering_branch text not null,
  target_role text not null check (char_length(trim(target_role)) between 1 and 120),
  current_semester integer not null default 5 check (current_semester between 1 and 8),
  graduation_year integer not null default 2027 check (graduation_year between 2020 and 2040),
  weekly_hours integer not null default 12 check (weekly_hours between 3 and 50),
  focus_track text not null default 'campus_placement' check (
    focus_track in ('campus_placement', 'product_swe', 'core_engineering', 'higher_studies')
  ),
  milestones jsonb not null default '[]'::jsonb,
  skill_checklist jsonb not null default '[]'::jsonb,
  project_ideas jsonb not null default '[]'::jsonb,
  completion_percentage integer not null default 0 check (completion_percentage between 0 and 100),
  ai_summary text not null default '',
  model_used text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_career_roadmaps_user_updated
  on public.career_roadmaps (user_id, updated_at desc);

alter table public.career_roadmaps enable row level security;

drop policy if exists "Students can view their own career roadmaps" on public.career_roadmaps;
create policy "Students can view their own career roadmaps"
  on public.career_roadmaps
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own career roadmaps" on public.career_roadmaps;
create policy "Students can insert their own career roadmaps"
  on public.career_roadmaps
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own career roadmaps" on public.career_roadmaps;
create policy "Students can update their own career roadmaps"
  on public.career_roadmaps
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own career roadmaps" on public.career_roadmaps;
create policy "Students can delete their own career roadmaps"
  on public.career_roadmaps
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists career_roadmaps_set_updated_at on public.career_roadmaps;
create trigger career_roadmaps_set_updated_at
  before update on public.career_roadmaps
  for each row execute procedure public.set_updated_at();


-- Phase 7: Job and Placement Preparation (Application Pipeline + Company Playbooks)
create table if not exists public.placement_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_name text not null check (char_length(trim(company_name)) between 1 and 140),
  role_title text not null check (char_length(trim(role_title)) between 1 and 140),
  drive_type text not null default 'campus_drive' check (
    drive_type in ('campus_drive', 'off_campus', 'internship', 'referral')
  ),
  engineering_branch text not null,
  stage text not null default 'saved' check (
    stage in ('saved', 'applied', 'oa_test', 'interviewing', 'offer', 'rejected')
  ),
  package_ctc text not null default '',
  application_url text not null default '',
  deadline_date date,
  notes text not null default '',
  readiness_checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_placement_apps_user_updated
  on public.placement_applications (user_id, updated_at desc);

alter table public.placement_applications enable row level security;

drop policy if exists "Students can view their own placement applications" on public.placement_applications;
create policy "Students can view their own placement applications"
  on public.placement_applications
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own placement applications" on public.placement_applications;
create policy "Students can insert their own placement applications"
  on public.placement_applications
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own placement applications" on public.placement_applications;
create policy "Students can update their own placement applications"
  on public.placement_applications
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own placement applications" on public.placement_applications;
create policy "Students can delete their own placement applications"
  on public.placement_applications
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists placement_applications_set_updated_at on public.placement_applications;
create trigger placement_applications_set_updated_at
  before update on public.placement_applications
  for each row execute procedure public.set_updated_at();


create table if not exists public.placement_playbooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  company_or_track text not null check (char_length(trim(company_or_track)) between 1 and 150),
  target_role text not null check (char_length(trim(target_role)) between 1 and 120),
  engineering_branch text not null,
  hiring_tier text not null default 'campus_core' check (
    hiring_tier in ('service_it', 'product_tech', 'core_psu', 'startup_intern')
  ),
  overview text not null default '',
  selection_rounds jsonb not null default '[]'::jsonb,
  must_prepare_topics jsonb not null default '[]'::jsonb,
  likely_questions jsonb not null default '[]'::jsonb,
  prep_checklist jsonb not null default '[]'::jsonb,
  completion_percentage integer not null default 0 check (completion_percentage between 0 and 100),
  model_used text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_placement_playbooks_user_updated
  on public.placement_playbooks (user_id, updated_at desc);

alter table public.placement_playbooks enable row level security;

drop policy if exists "Students can view their own placement playbooks" on public.placement_playbooks;
create policy "Students can view their own placement playbooks"
  on public.placement_playbooks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own placement playbooks" on public.placement_playbooks;
create policy "Students can insert their own placement playbooks"
  on public.placement_playbooks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own placement playbooks" on public.placement_playbooks;
create policy "Students can update their own placement playbooks"
  on public.placement_playbooks
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own placement playbooks" on public.placement_playbooks;
create policy "Students can delete their own placement playbooks"
  on public.placement_playbooks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists placement_playbooks_set_updated_at on public.placement_playbooks;
create trigger placement_playbooks_set_updated_at
  before update on public.placement_playbooks
  for each row execute procedure public.set_updated_at();


-- Phase 8: Performance Analytics & Readiness Diagnostic Snapshots
create table if not exists public.analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  engineering_branch text not null,
  target_role text not null check (char_length(trim(target_role)) between 1 and 120),
  readiness_index integer not null check (readiness_index between 0 and 100),
  readiness_tier text not null check (
    readiness_tier in ('Foundation', 'Developing', 'Competitive', 'Placement Ready')
  ),
  pillar_scores jsonb not null default '{}'::jsonb,
  executive_summary text not null default '',
  strengths jsonb not null default '[]'::jsonb,
  priority_gaps jsonb not null default '[]'::jsonb,
  weekly_action_plan jsonb not null default '[]'::jsonb,
  total_evidence_count integer not null default 0 check (total_evidence_count >= 0),
  model_used text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_snapshots_user_created
  on public.analytics_snapshots (user_id, created_at desc);

alter table public.analytics_snapshots enable row level security;

drop policy if exists "Students can view their own analytics snapshots" on public.analytics_snapshots;
create policy "Students can view their own analytics snapshots"
  on public.analytics_snapshots
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own analytics snapshots" on public.analytics_snapshots;
create policy "Students can insert their own analytics snapshots"
  on public.analytics_snapshots
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop trigger if exists analytics_snapshots_set_updated_at on public.analytics_snapshots;

drop policy if exists "Students can delete their own analytics snapshots" on public.analytics_snapshots;
create policy "Students can delete their own analytics snapshots"
  on public.analytics_snapshots
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- Phase 9: AI Career Mentor (Persistent Context-Aware Advisory Threads)
create table if not exists public.career_mentor_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 160),
  engineering_branch text not null,
  topic_mode text not null default 'general' check (
    topic_mode in (
      'general',
      'electives_projects',
      'internship_offer',
      'higher_studies_vs_job',
      'career_pivot'
    )
  ),
  target_role text not null default '',
  context_summary text not null default '',
  messages jsonb not null default '[]'::jsonb,
  pinned_takeaways jsonb not null default '[]'::jsonb,
  model_used text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_career_mentor_threads_user_updated
  on public.career_mentor_threads (user_id, updated_at desc);

alter table public.career_mentor_threads enable row level security;

drop policy if exists "Students can view their own career mentor threads" on public.career_mentor_threads;
create policy "Students can view their own career mentor threads"
  on public.career_mentor_threads
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Students can insert their own career mentor threads" on public.career_mentor_threads;
create policy "Students can insert their own career mentor threads"
  on public.career_mentor_threads
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can update their own career mentor threads" on public.career_mentor_threads;
create policy "Students can update their own career mentor threads"
  on public.career_mentor_threads
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Students can delete their own career mentor threads" on public.career_mentor_threads;
create policy "Students can delete their own career mentor threads"
  on public.career_mentor_threads
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop trigger if exists career_mentor_threads_set_updated_at on public.career_mentor_threads;
create trigger career_mentor_threads_set_updated_at
  before update on public.career_mentor_threads
  for each row execute procedure public.set_updated_at();

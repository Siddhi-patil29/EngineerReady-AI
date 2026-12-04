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

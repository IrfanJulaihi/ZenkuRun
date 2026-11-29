/**
 * Supabase Architecture Integration & Schema Guide
 * 
 * ZenkuRun is architected from Day 1 to connect seamlessly to Supabase.
 * When you are ready to connect to your live Supabase project:
 * 1. Add your project environment variables in .env:
 *    VITE_SUPABASE_URL=https://your-project.supabase.co
 *    VITE_SUPABASE_ANON_KEY=your-anon-key
 * 2. Run the SQL Migration below in your Supabase SQL Editor.
 * 3. Swap the repository data sources to use supabase.from(...)
 */

export const SUPABASE_CONFIG = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  isConfigured: Boolean(
    import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
  ),
};

/**
 * READY-TO-USE SUPABASE SQL MIGRATION SCRIPT
 */
export const SUPABASE_SQL_SCHEMA = `
-- ZenkuRun Database Schema (PostgreSQL / Supabase)

-- 1. Activities Table
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  date timestamptz not null default now(),
  distance_km numeric(6, 2) not null,
  duration_seconds integer not null,
  workout_type text not null,
  avg_heart_rate integer,
  max_heart_rate integer,
  effort integer not null check (effort between 1 and 10),
  cadence integer,
  terrain text,
  feeling text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for fast weekly mileage and user history queries
create index if not exists idx_activities_user_date on public.activities (user_id, date desc);

-- 2. Daily Recovery & Soreness Check-ins
create table if not exists public.recovery_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  date date not null,
  sleep_hours numeric(3, 1) not null,
  sleep_quality integer not null check (sleep_quality between 1 and 5),
  muscle_soreness integer not null check (muscle_soreness between 1 and 10),
  soreness_areas text[] default array[]::text[],
  energy_level integer not null check (energy_level between 1 and 10),
  mental_readiness integer not null check (mental_readiness between 1 and 10),
  resting_heart_rate integer,
  readiness_score integer not null check (readiness_score between 0 and 100),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_recovery_user_date on public.recovery_checkins (user_id, date desc);

-- 3. Weekly Training Plans
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  week_start_date date not null,
  name text not null,
  focus text not null,
  workouts jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Running Shoes & Gear
create table if not exists public.running_shoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  brand text not null,
  max_mileage_km numeric(6, 2) not null default 650,
  initial_mileage_km numeric(6, 2) not null default 0,
  is_default boolean not null default false,
  is_retired boolean not null default false,
  image_url text,
  purchase_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.activities enable row level security;
alter table public.recovery_checkins enable row level security;
alter table public.weekly_plans enable row level security;

-- Policies
create policy "Users can manage their own activities" on public.activities
  for all using (auth.uid() = user_id);

create policy "Users can manage their own recovery checkins" on public.recovery_checkins
  for all using (auth.uid() = user_id);

create policy "Users can manage their own weekly plans" on public.weekly_plans
  for all using (auth.uid() = user_id);
`;

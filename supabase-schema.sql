-- Supabase Schema for Shift Tracking PWA
-- Run this in the Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  role text not null default 'worker' check (role in ('worker', 'employer')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Shifts table
create table public.shifts (
  id uuid default uuid_generate_v4() primary key,
  worker_id uuid references public.profiles(id) on delete cascade not null,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  status text not null default 'active' check (status in ('active', 'completed', 'edited')),
  notes text,
  break_minutes integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Shift edit history log
create table public.shift_edits (
  id uuid default uuid_generate_v4() primary key,
  shift_id uuid references public.shifts(id) on delete cascade not null,
  edited_by uuid references public.profiles(id) not null,
  field_changed text not null,
  old_value text,
  new_value text,
  reason text,
  created_at timestamptz default now()
);

-- Notification preferences
create table public.notification_preferences (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique not null,
  shift_reminders boolean default true,
  late_alerts boolean default true,
  push_subscription jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS Policies
alter table public.profiles enable row level security;
alter table public.shifts enable row level security;
alter table public.shift_edits enable row level security;
alter table public.notification_preferences enable row level security;

-- Profiles: users can read their own, employers can read all
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Employers can view all profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'employer')
  );

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Shifts: workers see own, employers see all
create policy "Workers can view own shifts" on public.shifts
  for select using (worker_id = auth.uid());

create policy "Employers can view all shifts" on public.shifts
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'employer')
  );

create policy "Workers can insert own shifts" on public.shifts
  for insert with check (worker_id = auth.uid());

create policy "Workers can update own active shifts" on public.shifts
  for update using (worker_id = auth.uid() and status = 'active');

create policy "Employers can update any shift" on public.shifts
  for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'employer')
  );

-- Shift edits: readable by shift owner and employers
create policy "Workers can view own shift edits" on public.shift_edits
  for select using (
    exists (select 1 from public.shifts where shifts.id = shift_id and shifts.worker_id = auth.uid())
  );

create policy "Employers can view all shift edits" on public.shift_edits
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'employer')
  );

create policy "Employers can insert shift edits" on public.shift_edits
  for insert with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'employer')
  );

-- Notification preferences
create policy "Users can manage own notification prefs" on public.notification_preferences
  for all using (user_id = auth.uid());

-- Function to auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'role', 'worker')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Indexes for performance
create index idx_shifts_worker_id on public.shifts(worker_id);
create index idx_shifts_clock_in on public.shifts(clock_in);
create index idx_shifts_status on public.shifts(status);
create index idx_shift_edits_shift_id on public.shift_edits(shift_id);

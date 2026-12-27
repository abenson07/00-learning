create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lesson_plans
  add column track_id uuid references public.tracks (id) on delete set null;

create unique index lesson_plans_track_id_key on public.lesson_plans (track_id) where track_id is not null;

create table public.track_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'lapsed', 'completed')),
  enrolled_at timestamptz not null default now(),
  constraint track_enrollments_unique_user_track unique (user_id, track_id)
);

create index track_enrollments_user_id_idx on public.track_enrollments (user_id);

alter table public.tracks enable row level security;
alter table public.track_enrollments enable row level security;

create policy tracks_select_published on public.tracks
  for select to anon, authenticated
  using (is_published = true);

create policy track_enrollments_select_own on public.track_enrollments
  for select to authenticated
  using (user_id = auth.uid());

create policy track_enrollments_insert_own on public.track_enrollments
  for insert to authenticated
  with check (user_id = auth.uid());

create policy track_enrollments_update_own on public.track_enrollments
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

insert into public.tracks (slug, title, description, is_published)
values ('movie-tracker', 'Movie Tracker', 'Build a movie tracking app from scratch.', true)
on conflict (slug) do nothing;

update public.lesson_plans
set track_id = (select id from public.tracks where slug = 'movie-tracker')
where slug = 'movie-tracker' and track_id is null;

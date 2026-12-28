create table public.levels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  position int not null,
  description text not null default '',
  generation_template text not null default ''
);

alter table public.tracks
  add column summary text not null default '',
  add column level_id uuid references public.levels (id) on delete restrict,
  add column app_name text not null default '',
  add column kind text not null default 'starter' check (kind in ('starter', 'generated')),
  add column owner_user_id uuid references auth.users (id) on delete cascade,
  add column shared boolean not null default true,
  add column price_cents int not null default 0 check (price_cents >= 0),
  add column ends_live boolean not null default false,
  add column starter_repo_url text,
  add column published_version_id uuid;

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  items jsonb not null,
  price_cents int not null,
  discount_percent numeric not null default 0,
  offering text,
  receipt_id text not null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create table public.size_tiers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  covers text not null default '',
  course_count int not null default 1 check (course_count > 0),
  price_cents int not null default 0 check (price_cents >= 0),
  position int not null default 0,
  is_custom boolean not null default false
);

alter table public.track_enrollments drop constraint track_enrollments_status_check;
alter table public.track_enrollments
  alter column status set default 'unstarted',
  add constraint track_enrollments_status_check check (status in ('unstarted', 'queued', 'active', 'completed', 'lapsed')),
  add column started_at timestamptz,
  add column completed_at timestamptz,
  add column source text not null default 'purchase' check (source in ('purchase', 'manual')),
  add column purchase_id uuid references public.purchases (id) on delete set null,
  add column sequence_group uuid,
  add column sequence_position int,
  add column access_days_override int check (access_days_override is null or access_days_override > 0);

update public.track_enrollments set started_at = enrolled_at where started_at is null and status <> 'unstarted';

alter table public.levels enable row level security;
alter table public.purchases enable row level security;
alter table public.size_tiers enable row level security;

create policy levels_select on public.levels for select to anon, authenticated using (true);
create policy levels_admin on public.levels for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy size_tiers_select on public.size_tiers for select to authenticated using (true);
create policy size_tiers_admin on public.size_tiers for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy purchases_select_own on public.purchases for select to authenticated using (user_id = auth.uid() or public.is_admin());

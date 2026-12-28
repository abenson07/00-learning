create table public.idea_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  level_id uuid references public.levels (id) on delete set null,
  description text not null,
  suggested_tier_id uuid references public.size_tiers (id) on delete set null,
  tier_id uuid references public.size_tiers (id) on delete set null,
  offering text check (offering in ('generation', 'guided')),
  guided_mode text check (guided_mode in ('one_on_one', 'cohort')),
  shared boolean not null default true,
  state text not null default 'describing' check (state in ('describing', 'awaiting_quote', 'awaiting_payment', 'intake',
    'generating', 'in_review', 'revising', 'failed', 'ready')),
  brief text,
  intake_cost_microusd bigint not null default 0,
  quoted_price_cents int,
  quoted_course_count int,
  failure_reason text,
  ready_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.idea_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.idea_projects (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  tokens int not null default 0,
  created_at timestamptz not null default now()
);
create table public.idea_courses (
  project_id uuid not null references public.idea_projects (id) on delete cascade,
  position int not null,
  track_id uuid references public.tracks (id) on delete set null,
  bought boolean not null default false,
  primary key (project_id, position)
);
alter table public.idea_projects enable row level security;
alter table public.idea_messages enable row level security;
alter table public.idea_courses enable row level security;
create policy idea_projects_read on public.idea_projects for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy idea_messages_read on public.idea_messages for select to authenticated
  using (exists (select 1 from public.idea_projects p where p.id = project_id and (p.user_id = auth.uid() or public.is_admin())));
create policy idea_courses_read on public.idea_courses for select to authenticated
  using (exists (select 1 from public.idea_projects p where p.id = project_id and (p.user_id = auth.uid() or public.is_admin())));

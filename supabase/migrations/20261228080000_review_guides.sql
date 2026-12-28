create table public.guides (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  service text not null,
  watched_urls text[] not null default '{}',
  screenshots text[] not null default '{}',
  status text not null default 'unchecked' check (status in ('unchecked', 'current', 'changed', 'couldnt_check')),
  last_checked_at timestamptz
);
create table public.guide_snapshots (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references public.guides (id) on delete cascade,
  url text not null,
  text_hash text not null,
  text text not null,
  taken_at timestamptz not null default now(),
  is_baseline boolean not null default false
);
create table public.video_slots (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  placement text not null check (placement in ('dashboard', 'lesson')),
  lesson_id text,
  video_url text
);
create table public.ab_tests (
  id uuid primary key default gen_random_uuid(),
  article_id bigint not null references public.article (id) on delete cascade,
  version_a_id uuid not null references public.article_versions (id),
  version_b_id uuid not null references public.article_versions (id),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  winner text check (winner in ('A', 'B'))
);
create unique index ab_tests_one_open on public.ab_tests (article_id) where ended_at is null;
create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.content_batches (id) on delete cascade,
  item_id uuid references public.content_batch_items (id) on delete cascade,
  scope text not null check (scope in ('line', 'item', 'batch')),
  block_id text,
  quote text,
  audio_seconds numeric,
  exceptions uuid[] not null default '{}',
  body text not null,
  round_created int not null default 1,
  round_resolved int,
  created_at timestamptz not null default now()
);

alter table public.content_batches drop constraint content_batches_status_check;
alter table public.content_batches
  add constraint content_batches_status_check check (status in ('pending', 'generating', 'ready_for_review', 'approved', 'rejected', 'published', 'failed')),
  add column source text not null default 'alex_text' check (source in ('alex_text', 'new_course', 'idea', 'edit')),
  add column level_id uuid references public.levels (id) on delete set null,
  add column idea_project_id uuid,
  add column round int not null default 1;
alter table public.content_batch_items drop constraint content_batch_items_item_type_check;
alter table public.content_batch_items
  add constraint content_batch_items_item_type_check check (item_type in ('lesson', 'article', 'quiz', 'summary', 'audio')),
  add column state text not null default 'in_review' check (state in ('draft', 'in_review', 'revising', 'approved', 'published', 'superseded')),
  add column target jsonb not null default '{}',
  add column previous_content jsonb,
  add column published_version_id uuid;
update public.content_batch_items set state = case review_status when 'approved' then 'approved' when 'rejected' then 'draft' else 'in_review' end;
alter table public.content_queue_items add column guide_id uuid references public.guides (id) on delete cascade, add column url text;

alter table public.guides enable row level security;
alter table public.guide_snapshots enable row level security;
alter table public.video_slots enable row level security;
alter table public.ab_tests enable row level security;
alter table public.review_comments enable row level security;
create policy guides_admin on public.guides for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy guide_snapshots_admin on public.guide_snapshots for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy video_slots_admin on public.video_slots for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy ab_tests_admin on public.ab_tests for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy review_comments_admin on public.review_comments for all to authenticated using (public.is_admin()) with check (public.is_admin());

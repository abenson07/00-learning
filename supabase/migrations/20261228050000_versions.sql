alter table public.article
  add column slug text,
  add column body_md text,
  add column summary text,
  add column current_version_id uuid,
  add column proficiency_slugs text[] not null default '{}';
update public.article set slug = coalesce(nullif(article_number, ''), id::text) where slug is null;
create unique index article_slug_key on public.article (slug);

create table public.article_versions (
  id uuid primary key default gen_random_uuid(),
  article_id bigint not null references public.article (id) on delete cascade,
  number int not null,
  title text not null,
  summary text not null default '',
  body_md text not null,
  blocks jsonb not null default '[]',
  change_summary text,
  tell_readers boolean not null default false,
  state text not null default 'published' check (state in ('published', 'superseded')),
  published_at timestamptz not null default now(),
  source text not null default 'seed',
  unique (article_id, number)
);
create table public.lesson_plan_versions (
  id uuid primary key default gen_random_uuid(),
  lesson_plan_slug text not null references public.lesson_plans (slug) on delete cascade on update cascade,
  number int not null,
  content jsonb not null,
  state text not null default 'published' check (state in ('published', 'superseded')),
  published_at timestamptz not null default now(),
  source text not null default 'seed',
  unique (lesson_plan_slug, number)
);
create table public.article_reads (
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  version_id uuid not null references public.article_versions (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, article_id)
);
create table public.audio_clips (
  article_version_id uuid not null references public.article_versions (id) on delete cascade,
  block_id text not null,
  path text not null,
  seconds numeric not null,
  voice text not null,
  primary key (article_version_id, block_id)
);
create table public.lesson_version_seen (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  lesson_id text not null,
  version_id uuid not null references public.lesson_plan_versions (id) on delete cascade,
  primary key (user_id, track_id, lesson_id)
);

alter table public.article_versions enable row level security;
alter table public.lesson_plan_versions enable row level security;
alter table public.article_reads enable row level security;
alter table public.audio_clips enable row level security;
alter table public.lesson_version_seen enable row level security;

create policy article_versions_admin on public.article_versions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lesson_plan_versions_admin on public.lesson_plan_versions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy audio_clips_admin on public.audio_clips for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy article_reads_own on public.article_reads for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy lesson_version_seen_own on public.lesson_version_seen for select to authenticated using (user_id = auth.uid());

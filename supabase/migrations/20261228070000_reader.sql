create table public.highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  version_id uuid not null references public.article_versions (id) on delete cascade,
  block_id text not null,
  end_block_id text not null,
  start_offset int not null check (start_offset >= 0),
  end_offset int not null check (end_offset >= 0),
  quote text not null,
  detached boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  highlight_id uuid references public.highlights (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.ai_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  kind text not null check (kind in ('ask', 'chat')),
  highlight_id uuid references public.highlights (id) on delete set null,
  quote text,
  created_at timestamptz not null default now()
);
create unique index ai_threads_one_chat on public.ai_threads (user_id, article_id) where kind = 'chat';
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.ai_threads (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  model text,
  tokens_in int,
  tokens_out int,
  throttled boolean not null default false,
  question_type text,
  created_at timestamptz not null default now()
);
create table public.ai_usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  purpose text not null,
  model text not null,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  cost_microusd bigint,
  project_id uuid,
  pending boolean not null default false,
  at timestamptz not null default now()
);
create index ai_usage_events_user_at on public.ai_usage_events (user_id, at);
create table public.reader_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  version_id uuid references public.article_versions (id) on delete set null,
  block_id text,
  event text not null check (event in ('article_opened', 'read_marked', 'highlight_created', 'highlight_deleted', 'note_created',
    'note_edited', 'note_deleted', 'ask_sent', 'chat_sent', 'listen_started', 'listen_paused', 'listen_completed',
    'refresher_opened', 'passage_link_opened', 'changed_summary_seen')),
  details jsonb not null default '{}',
  at timestamptz not null default now()
);
create index reader_events_article on public.reader_events (article_id, event);
create table public.listen_positions (
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  version_id uuid not null references public.article_versions (id) on delete cascade,
  block_id text not null,
  seconds numeric not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

alter table public.highlights enable row level security;
alter table public.notes enable row level security;
alter table public.ai_threads enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage_events enable row level security;
alter table public.reader_events enable row level security;
alter table public.listen_positions enable row level security;

-- Private to the learner. There is deliberately no admin policy on these four.
create policy highlights_own on public.highlights for select to authenticated using (user_id = auth.uid());
create policy notes_own on public.notes for select to authenticated using (user_id = auth.uid());
create policy ai_threads_own on public.ai_threads for select to authenticated using (user_id = auth.uid());
create policy ai_messages_own on public.ai_messages for select to authenticated
  using (exists (select 1 from public.ai_threads t where t.id = thread_id and t.user_id = auth.uid()));
create policy listen_positions_own on public.listen_positions for select to authenticated using (user_id = auth.uid());
create policy reader_events_read on public.reader_events for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy ai_usage_events_read on public.ai_usage_events for select to authenticated using (user_id = auth.uid() or public.is_admin());

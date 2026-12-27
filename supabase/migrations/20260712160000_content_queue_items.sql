create table public.content_queue_items (
  id uuid primary key default gen_random_uuid(),
  queue_type text not null check (queue_type in ('new_topic', 'update_needed')),
  article_id bigint references public.article (id) on delete cascade,
  topic_id uuid references public.topics (id) on delete set null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create index content_queue_items_type_status_idx on public.content_queue_items (queue_type, status);

alter table public.content_queue_items enable row level security;

create policy content_queue_items_admin_all on public.content_queue_items
  for all to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create table public.content_batches (
  id uuid primary key default gen_random_uuid(),
  track_id uuid references public.tracks (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'generating', 'ready_for_review', 'approved', 'rejected')),
  topic_brief text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.content_batch_items (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.content_batches (id) on delete cascade,
  item_type text not null check (item_type in ('lesson', 'article')),
  draft_content jsonb not null,
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  position int not null,
  created_at timestamptz not null default now()
);

create index content_batch_items_batch_id_idx on public.content_batch_items (batch_id);

alter table public.content_batches enable row level security;
alter table public.content_batch_items enable row level security;

create policy content_batches_admin_all on public.content_batches
  for all to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy content_batch_items_admin_all on public.content_batch_items
  for all to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

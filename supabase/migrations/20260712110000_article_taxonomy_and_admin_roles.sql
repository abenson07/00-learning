create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'learner' check (role in ('learner', 'admin')),
  selected_product_id uuid,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

-- Promote a user to admin manually via the Supabase dashboard, e.g.:
-- update public.profiles set role = 'admin' where id = '<user-uuid>';

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category_id uuid references public.categories (id) on delete set null
);

create table public.topic_mappings (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.topics (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  article_id bigint not null references public.article (id) on delete cascade,
  unique (topic_id, product_id, article_id)
);

alter table public.profiles
  add constraint profiles_selected_product_id_fkey
  foreign key (selected_product_id) references public.products (id) on delete set null;

alter table public.article
  add column category_id uuid references public.categories (id) on delete set null,
  add column product_id uuid references public.products (id) on delete set null;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.topics enable row level security;
alter table public.topic_mappings enable row level security;

create policy categories_select_all on public.categories for select to anon, authenticated using (true);
create policy products_select_all on public.products for select to anon, authenticated using (true);
create policy topics_select_all on public.topics for select to anon, authenticated using (true);
create policy topic_mappings_select_all on public.topic_mappings for select to anon, authenticated using (true);

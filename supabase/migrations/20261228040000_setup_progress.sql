alter table public.products add column kind text not null default 'platform' check (kind in ('coding_tool', 'platform'));
alter table public.profiles add column display_name text, add column last_seen_at timestamptz, add column email text not null default '';

create table public.proficiencies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  learnable_by_hand boolean not null default false,
  badge_name text,
  badge_image_path text,
  badge_description text
);
create table public.learner_setup (
  user_id uuid primary key references auth.users (id) on delete cascade,
  level_id uuid references public.levels (id) on delete set null,
  coding_tool_ids uuid[] not null default '{}',
  platform_ids uuid[] not null default '{}',
  learn_by_hand_proficiency_ids uuid[] not null default '{}',
  other_tool_name text,
  completed_at timestamptz
);
create table public.user_proficiencies (
  user_id uuid not null references auth.users (id) on delete cascade,
  proficiency_id uuid not null references public.proficiencies (id) on delete cascade,
  earned_at timestamptz not null default now(),
  lesson_id text,
  primary key (user_id, proficiency_id)
);
create table public.skill_lessons (
  id uuid primary key default gen_random_uuid(),
  proficiency_id uuid not null references public.proficiencies (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  after_lesson_number int not null,
  lesson jsonb not null
);
create table public.criterion_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  lesson_id text not null,
  criterion_id text not null,
  ticked_at timestamptz,
  report_text text,
  primary key (user_id, track_id, lesson_id, criterion_id)
);
create table public.lesson_completions (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, track_id, lesson_id)
);

alter table public.lesson_step_progress add column step_id text;
update public.lesson_step_progress set step_id = lesson_id || '-s' || step_number where step_id is null;
create unique index lesson_step_progress_step_id_key on public.lesson_step_progress (user_id, plan_id, step_id);
drop policy if exists "lesson_step_progress_insert_own" on public.lesson_step_progress;
drop policy if exists "lesson_step_progress_delete_own" on public.lesson_step_progress;

insert into public.learner_setup (user_id, platform_ids)
  select id, array[selected_product_id] from public.profiles where selected_product_id is not null
  on conflict (user_id) do nothing;

create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, email) values (new.id, 'learner', coalesce(new.email, '')) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles (id, role, email) select id, 'learner', coalesce(email, '') from auth.users on conflict (id) do nothing;
update public.profiles p set email = coalesce(u.email, '') from auth.users u where u.id = p.id;

alter table public.proficiencies enable row level security;
alter table public.learner_setup enable row level security;
alter table public.user_proficiencies enable row level security;
alter table public.skill_lessons enable row level security;
alter table public.criterion_progress enable row level security;
alter table public.lesson_completions enable row level security;

create policy proficiencies_select on public.proficiencies for select to anon, authenticated using (true);
create policy proficiencies_admin on public.proficiencies for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy learner_setup_own on public.learner_setup for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy user_proficiencies_own on public.user_proficiencies for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy skill_lessons_admin on public.skill_lessons for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy criterion_progress_own on public.criterion_progress for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy lesson_completions_own on public.lesson_completions for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy lesson_step_progress_admin on public.lesson_step_progress for select to authenticated using (public.is_admin());

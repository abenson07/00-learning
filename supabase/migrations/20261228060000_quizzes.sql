create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  lesson_plan_version_id uuid not null references public.lesson_plan_versions (id) on delete cascade,
  lesson_id text not null,
  unique (lesson_plan_version_id, lesson_id)
);
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  position int not null,
  text text not null,
  choices jsonb not null,
  correct_choice_id text not null,
  explanation text not null default '',
  passage_article_id bigint references public.article (id) on delete set null,
  passage_block_id text
);
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  attempt_number int not null,
  answers jsonb not null default '{}',
  first_answers jsonb not null default '{}',
  first_answer_score int,
  passed boolean not null default false,
  missed_question_ids text[] not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (user_id, quiz_id, attempt_number)
);
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
-- No learner policy on quiz_questions: the row holds the correct answer.
create policy quizzes_admin on public.quizzes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy quiz_questions_admin on public.quiz_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy quiz_attempts_own on public.quiz_attempts for select to authenticated using (user_id = auth.uid() or public.is_admin());

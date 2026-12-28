-- Lesson and article bodies are served by the server after checking locks.
do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in ('lesson_plans', 'article') loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
create policy lesson_plans_admin on public.lesson_plans for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy article_admin on public.article for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- A generated course (possibly under NDA) is visible only to its owner and the admin.
drop policy if exists tracks_select_published on public.tracks;
drop policy if exists tracks_admin_select on public.tracks;
drop policy if exists tracks_admin_update on public.tracks;
create policy tracks_select_published on public.tracks for select to anon, authenticated
  using (is_published and (kind = 'starter' or owner_user_id = auth.uid()));
create policy tracks_admin on public.tracks for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Learners could extend their own access. All enrollment writes now go through server code.
drop policy if exists track_enrollments_insert_own on public.track_enrollments;
drop policy if exists track_enrollments_update_own on public.track_enrollments;
create policy track_enrollments_admin_select on public.track_enrollments for select to authenticated using (public.is_admin());

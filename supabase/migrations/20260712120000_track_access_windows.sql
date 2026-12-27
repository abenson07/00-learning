alter table public.tracks
  add column access_duration_days integer;

alter table public.tracks
  add constraint tracks_access_duration_days_positive
  check (access_duration_days is null or access_duration_days > 0);

alter table public.track_enrollments
  add column expires_at timestamptz;

create policy tracks_admin_update on public.tracks
  for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

create policy tracks_admin_select on public.tracks
  for select to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') or is_published = true);

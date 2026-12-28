insert into storage.buckets (id, name, public) values
  ('audio', 'audio', false), ('badges', 'badges', false), ('guide-screenshots', 'guide-screenshots', false)
  on conflict (id) do nothing;
create policy admin_manages_app_files on storage.objects for all to authenticated
  using (bucket_id in ('audio', 'badges', 'guide-screenshots') and public.is_admin())
  with check (bucket_id in ('audio', 'badges', 'guide-screenshots') and public.is_admin());

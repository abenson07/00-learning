-- One transaction for a purchase. Called by the server with the service role only.
create or replace function public.purchase_courses(
  p_user uuid, p_track_ids uuid[], p_price_cents int, p_discount numeric, p_receipt text, p_key text, p_now timestamptz
) returns public.purchases language plpgsql security definer set search_path = public as $$
declare
  result public.purchases;
  t public.tracks;
  e public.track_enrollments;
  expires timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into result from public.purchases where user_id = p_user and idempotency_key = p_key;
  if found then return result; end if;

  insert into public.purchases (user_id, items, price_cents, discount_percent, receipt_id, idempotency_key, created_at)
  select p_user, jsonb_agg(slug), p_price_cents, p_discount, p_receipt, p_key, p_now
  from public.tracks where id = any(p_track_ids) and is_published
  returning * into result;

  for t in select * from public.tracks where id = any(p_track_ids) and is_published loop
    expires := null;
    select * into e from public.track_enrollments where user_id = p_user and track_id = t.id;
    if found then
      if not (e.status = 'lapsed' or (e.expires_at is not null and e.expires_at <= p_now)) then
        raise exception 'already enrolled';
      end if;
      if coalesce(e.access_days_override, t.access_duration_days) is not null then
        expires := p_now + make_interval(days => coalesce(e.access_days_override, t.access_duration_days));
      end if;
      update public.track_enrollments
        set status = 'active', started_at = p_now, expires_at = expires, purchase_id = result.id, source = 'purchase'
        where id = e.id;
    else
      insert into public.track_enrollments (user_id, track_id, status, purchase_id, source)
      values (p_user, t.id, 'unstarted', result.id, 'purchase');
    end if;
    insert into public.user_flags (user_id, key, value, source, expires_at, set_at)
    values (p_user, 'course:' || t.slug, 'true'::jsonb, 'purchase', expires, p_now)
    on conflict (user_id, key) do update set value = 'true'::jsonb, source = 'purchase', expires_at = excluded.expires_at, set_at = excluded.set_at;
  end loop;
  return result;
end $$;

revoke all on function public.purchase_courses(uuid, uuid[], int, numeric, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.purchase_courses(uuid, uuid[], int, numeric, text, text, timestamptz) to service_role;

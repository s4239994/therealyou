-- Sessions can now run up to 100 hours (was 5). Starting one still stamps the start time server-side.
create or replace function public.stamp_session()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.session_ends_at is not null then
    if new.session_ends_at > now() + interval '100 hours 5 minutes' then
      raise exception 'Sessions max out at 100 hours' using errcode = 'P0001';
    end if;
    if old.session_ends_at is null or old.session_ends_at <= now() then
      new.session_started_at := now();
    else
      new.session_started_at := old.session_started_at;
    end if;
  else
    new.session_started_at := null;
  end if;
  return new;
end;
$$;

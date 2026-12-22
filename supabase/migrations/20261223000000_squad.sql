-- TheRealYOU · Phase 2: Squad
-- Profiles, study rooms, members with live session state, rate-limited chat, reports.
-- The chat limit is enforced here in the database, so no client can get around it.

-- ───────────────────────── tables ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  uni text check (char_length(uni) <= 80),
  subjects text[] not null default '{}' check (cardinality(subjects) <= 5),
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  subject text check (char_length(subject) <= 60),
  uni text check (char_length(uni) <= 80),
  is_public boolean not null default true,
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  -- Texts allowed per member per hour while that member is in a session (1-10).
  msg_limit int not null default 5 check (msg_limit between 1 and 10),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  joined_at timestamptz not null default now(),
  session_started_at timestamptz,
  session_ends_at timestamptz,
  session_subject text check (char_length(session_subject) <= 80),
  primary key (room_id, user_id)
);
create index room_members_user_idx on public.room_members (user_id);

create table public.messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index messages_room_time_idx on public.messages (room_id, created_at desc);
create index messages_user_time_idx on public.messages (room_id, user_id, created_at desc);

create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid not null references public.profiles (id) on delete cascade default auth.uid(),
  message_id bigint references public.messages (id) on delete set null,
  reported_user uuid references public.profiles (id) on delete cascade,
  reason text check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);

-- ───────────────────────── helpers ─────────────────────────

create or replace function public.is_member(p_room uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.room_members m where m.room_id = p_room and m.user_id = auth.uid()
  );
$$;

-- Messages the caller can still send in this room this hour. NULL = unlimited (not in a session).
create or replace function public.messages_left(p_room uuid)
returns int
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_limit int;
  v_started timestamptz;
  v_ends timestamptz;
  v_sent int;
begin
  select r.msg_limit, m.session_started_at, m.session_ends_at
    into v_limit, v_started, v_ends
    from public.rooms r
    join public.room_members m on m.room_id = r.id and m.user_id = auth.uid()
   where r.id = p_room;
  if not found or v_ends is null or v_ends <= now() then
    return null;
  end if;
  select count(*) into v_sent
    from public.messages
   where room_id = p_room
     and user_id = auth.uid()
     and created_at > greatest(now() - interval '1 hour', coalesce(v_started, now() - interval '1 hour'));
  return greatest(v_limit - v_sent, 0);
end;
$$;

-- Join any room (public or private) with its invite code. Returns the room id.
create or replace function public.join_room(p_code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_room uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  select id into v_room from public.rooms where invite_code = lower(btrim(p_code));
  if v_room is null then
    raise exception 'No room with that invite code' using errcode = 'P0002';
  end if;
  insert into public.room_members (room_id, user_id) values (v_room, auth.uid())
  on conflict do nothing;
  return v_room;
end;
$$;

-- ───────────────────────── triggers ─────────────────────────

-- Room creator becomes its first member.
create or replace function public.add_creator_as_member()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.room_members (room_id, user_id) values (new.id, new.created_by)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger rooms_add_creator after insert on public.rooms
  for each row execute function public.add_creator_as_member();

-- Rooms cap at 20 people so they stay study groups, not group chats.
create or replace function public.enforce_room_size()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select count(*) from public.room_members where room_id = new.room_id) >= 20 then
    raise exception 'ROOM_FULL: this squad already has 20 people' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger room_members_size before insert on public.room_members
  for each row execute function public.enforce_room_size();

-- Sessions can run at most 5 hours; starting one stamps the start time server-side.
create or replace function public.stamp_session()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.session_ends_at is not null then
    if new.session_ends_at > now() + interval '5 hours' then
      raise exception 'Sessions max out at 5 hours' using errcode = 'P0001';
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
create trigger room_members_session before update on public.room_members
  for each row execute function public.stamp_session();

-- The heart of Squad: while you're in a session, you get msg_limit texts per hour. After, unlimited.
create or replace function public.enforce_msg_limit()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_left int;
begin
  new.created_at := now();
  new.body := btrim(new.body);
  if not exists (select 1 from public.room_members where room_id = new.room_id and user_id = new.user_id) then
    raise exception 'Not in this squad' using errcode = '42501';
  end if;
  v_left := public.messages_left(new.room_id);
  if v_left is not null and v_left <= 0 then
    raise exception 'RATE_LIMIT: out of texts for this hour. Back to work.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger messages_limit before insert on public.messages
  for each row execute function public.enforce_msg_limit();

-- ───────────────────────── row level security ─────────────────────────

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;

create policy "profiles are visible to signed-in users" on public.profiles
  for select to authenticated using (true);
create policy "create your own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "edit your own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "see public rooms and your rooms" on public.rooms
  for select to authenticated using (is_public or created_by = auth.uid() or public.is_member(id));
create policy "create rooms as yourself" on public.rooms
  for insert to authenticated with check (created_by = auth.uid());
create policy "owners edit rooms" on public.rooms
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "owners delete rooms" on public.rooms
  for delete to authenticated using (created_by = auth.uid());

create policy "see members of public rooms and your rooms" on public.room_members
  for select to authenticated using (
    public.is_member(room_id) or exists (select 1 from public.rooms r where r.id = room_id and r.is_public)
  );
create policy "join public rooms yourself" on public.room_members
  for insert to authenticated with check (
    user_id = auth.uid() and exists (select 1 from public.rooms r where r.id = room_id and r.is_public)
  );
create policy "update your own session" on public.room_members
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave rooms" on public.room_members
  for delete to authenticated using (user_id = auth.uid());

create policy "members read messages" on public.messages
  for select to authenticated using (public.is_member(room_id));
create policy "members send messages as themselves" on public.messages
  for insert to authenticated with check (user_id = auth.uid() and public.is_member(room_id));
create policy "delete your own messages" on public.messages
  for delete to authenticated using (user_id = auth.uid());

create policy "file reports as yourself" on public.reports
  for insert to authenticated with check (reporter = auth.uid());

-- Column-level grants: clients can only touch the fields they should.
revoke all on public.profiles, public.rooms, public.room_members, public.messages, public.reports from anon, authenticated;
grant select on public.profiles, public.rooms, public.room_members, public.messages to authenticated;
grant insert (id, username, uni, subjects) on public.profiles to authenticated;
grant update (username, uni, subjects) on public.profiles to authenticated;
grant insert (name, subject, uni, is_public, msg_limit, created_by) on public.rooms to authenticated;
grant update (name, subject, uni, is_public, msg_limit) on public.rooms to authenticated;
grant delete on public.rooms to authenticated;
grant insert (room_id, user_id) on public.room_members to authenticated;
grant update (session_ends_at, session_subject) on public.room_members to authenticated;
grant delete on public.room_members to authenticated;
grant insert (room_id, user_id, body) on public.messages to authenticated;
grant delete on public.messages to authenticated;
grant insert (reporter, message_id, reported_user, reason) on public.reports to authenticated;

revoke execute on function public.is_member(uuid), public.messages_left(uuid), public.join_room(text) from public, anon;
grant execute on function public.is_member(uuid), public.messages_left(uuid), public.join_room(text) to authenticated;

-- Live updates for chat and member session state.
alter publication supabase_realtime add table public.messages, public.room_members;

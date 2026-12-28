-- Security + performance hardening from Supabase's database advisor (2026-12-28).

-- 1. Trigger functions are internal. Nobody should be able to call them through the API.
revoke execute on function public.add_creator_as_member(), public.enforce_room_size(),
  public.stamp_session(), public.enforce_msg_limit() from public, anon, authenticated;

-- 2. Evaluate auth.uid() once per query instead of once per row (same rules, faster at scale).
drop policy "create your own profile" on public.profiles;
create policy "create your own profile" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
drop policy "edit your own profile" on public.profiles;
create policy "edit your own profile" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy "see public rooms and your rooms" on public.rooms;
create policy "see public rooms and your rooms" on public.rooms
  for select to authenticated using (is_public or created_by = (select auth.uid()) or public.is_member(id));
drop policy "create rooms as yourself" on public.rooms;
create policy "create rooms as yourself" on public.rooms
  for insert to authenticated with check (created_by = (select auth.uid()));
drop policy "owners edit rooms" on public.rooms;
create policy "owners edit rooms" on public.rooms
  for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
drop policy "owners delete rooms" on public.rooms;
create policy "owners delete rooms" on public.rooms
  for delete to authenticated using (created_by = (select auth.uid()));

drop policy "join public rooms yourself" on public.room_members;
create policy "join public rooms yourself" on public.room_members
  for insert to authenticated with check (
    user_id = (select auth.uid()) and exists (select 1 from public.rooms r where r.id = room_id and r.is_public)
  );
drop policy "update your own session" on public.room_members;
create policy "update your own session" on public.room_members
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy "leave rooms" on public.room_members;
create policy "leave rooms" on public.room_members
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy "members send messages as themselves" on public.messages;
create policy "members send messages as themselves" on public.messages
  for insert to authenticated with check (user_id = (select auth.uid()) and public.is_member(room_id));
drop policy "delete your own messages" on public.messages;
create policy "delete your own messages" on public.messages
  for delete to authenticated using (user_id = (select auth.uid()));

drop policy "file reports as yourself" on public.reports;
create policy "file reports as yourself" on public.reports
  for insert to authenticated with check (reporter = (select auth.uid()));

-- 3. Index the foreign keys the advisor flagged.
create index if not exists messages_user_idx on public.messages (user_id);
create index if not exists reports_message_idx on public.reports (message_id);
create index if not exists reports_reported_user_idx on public.reports (reported_user);
create index if not exists reports_reporter_idx on public.reports (reporter);
create index if not exists rooms_created_by_idx on public.rooms (created_by);

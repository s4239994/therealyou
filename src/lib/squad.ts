import { useCallback, useEffect, useRef, useState } from 'react'
import type { RealtimeChannel, User } from '@supabase/supabase-js'
import { supabase } from './supabase'

export interface Profile {
  id: string
  username: string
  uni: string | null
  subjects: string[]
}

export interface Room {
  id: string
  name: string
  subject: string | null
  uni: string | null
  is_public: boolean
  invite_code: string
  msg_limit: number
  created_by: string | null
  created_at: string
  member_count?: number
}

export interface Member {
  room_id: string
  user_id: string
  session_ends_at: string | null
  session_subject: string | null
  profile: { username: string; uni: string | null } | null
}

export interface Message {
  id: number
  room_id: string
  user_id: string
  body: string
  created_at: string
}

export interface LobbyPerson {
  user_id: string
  username: string
  uni: string | null
  subjects: string[]
  studying: string | null
  ends_at: string | null
}

export interface Invite {
  from: string
  room: string
  code: string
}

const db = () => {
  if (!supabase) throw new Error('Squad is not configured')
  return supabase
}

/** Friendly text for errors raised by the database. */
export function niceError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e)
  if (msg.includes('RATE_LIMIT')) return 'Out of texts for this hour. Back to work. 📚'
  if (msg.includes('ROOM_FULL')) return 'That squad is full (20 max).'
  if (msg.includes('profiles_username_key') || msg.includes('duplicate key')) return 'That username is taken.'
  if (msg.includes('profiles_username_check')) return 'Usernames are 3–20 letters, numbers or _.'
  if (msg.includes('No room with that invite code')) return 'No squad with that invite code.'
  return msg
}

export const inviteLink = (code: string) => `${location.origin}${location.pathname}#/join/${code}`

// ───────────────────────── auth + profile ─────────────────────────

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(!!supabase)

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u || !supabase) return setProfile(null)
    const { data } = await supabase.from('profiles').select('id, username, uni, subjects').eq('id', u.id).maybeSingle()
    setProfile(data as Profile | null)
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(async ({ data }) => {
      setUser(data.session?.user ?? null)
      await loadProfile(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      void loadProfile(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  return { user, profile, loading, reloadProfile: () => loadProfile(user) }
}

export async function signInQuick() {
  const { error } = await db().auth.signInAnonymously()
  if (error) throw error
}

export async function signInEmail(email: string) {
  const { error } = await db().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${location.origin}${location.pathname}` },
  })
  if (error) throw error
}

export async function signOut() {
  await db().auth.signOut()
}

export async function saveProfile(p: Omit<Profile, 'id'>, id: string, existing: boolean) {
  const row = { username: p.username.trim(), uni: p.uni?.trim() || null, subjects: p.subjects }
  const q = existing ? db().from('profiles').update(row).eq('id', id) : db().from('profiles').insert({ id, ...row })
  const { error } = await q
  if (error) throw error
}

// ───────────────────────── rooms ─────────────────────────

const ROOM_COLS = 'id, name, subject, uni, is_public, invite_code, msg_limit, created_by, created_at, room_members(count)'
type RoomRow = Room & { room_members: { count: number }[] }
const withCount = (r: RoomRow): Room => ({ ...r, member_count: r.room_members?.[0]?.count ?? 0 })

export async function myRooms(userId: string): Promise<Room[]> {
  const { data: mine, error } = await db().from('room_members').select('room_id').eq('user_id', userId)
  if (error) throw error
  const ids = (mine ?? []).map((m) => m.room_id)
  if (!ids.length) return []
  const { data, error: e2 } = await db().from('rooms').select(ROOM_COLS).in('id', ids).order('created_at', { ascending: false })
  if (e2) throw e2
  return (data as RoomRow[]).map(withCount)
}

/** Public rooms, best matches first: same uni + subject, then subject, then uni. */
export async function discoverRooms(subject: string, uni: string | null): Promise<Room[]> {
  const { data, error } = await db().from('rooms').select(ROOM_COLS).eq('is_public', true).order('created_at', { ascending: false }).limit(60)
  if (error) throw error
  const s = subject.trim().toLowerCase()
  const u = uni?.trim().toLowerCase()
  const score = (r: Room) =>
    (s && r.subject?.toLowerCase().includes(s) ? 2 : 0) + (u && r.uni?.toLowerCase() === u ? 1 : 0)
  return (data as RoomRow[]).map(withCount).sort((a, b) => score(b) - score(a))
}

export async function createRoom(r: Pick<Room, 'name' | 'subject' | 'uni' | 'is_public' | 'msg_limit'>, userId: string) {
  const { data, error } = await db()
    .from('rooms')
    .insert({ ...r, created_by: userId })
    .select('id')
    .single()
  if (error) throw error
  return data.id as string
}

export async function joinPublic(roomId: string, userId: string) {
  const { error } = await db().from('room_members').insert({ room_id: roomId, user_id: userId })
  if (error && !error.message.includes('duplicate')) throw error
}

export async function joinByCode(code: string): Promise<string> {
  const { data, error } = await db().rpc('join_room', { p_code: code })
  if (error) throw error
  return data as string
}

export async function leaveRoom(roomId: string, userId: string) {
  const { error } = await db().from('room_members').delete().eq('room_id', roomId).eq('user_id', userId)
  if (error) throw error
}

export async function updateRoom(roomId: string, patch: Partial<Pick<Room, 'name' | 'msg_limit' | 'is_public'>>) {
  const { error } = await db().from('rooms').update(patch).eq('id', roomId)
  if (error) throw error
}

/** Tell your squad you're locked in (or not). The DB stamps the start time. */
export async function setSquadSession(roomId: string, userId: string, endsAt: number | null, subject?: string) {
  if (!supabase) return
  await supabase
    .from('room_members')
    .update({ session_ends_at: endsAt ? new Date(endsAt).toISOString() : null, session_subject: endsAt ? subject?.slice(0, 80) || null : null })
    .eq('room_id', roomId)
    .eq('user_id', userId)
}

export async function reportMessage(m: Message, reason: string, reporter: string) {
  const { error } = await db().from('reports').insert({ reporter, message_id: m.id, reported_user: m.user_id, reason })
  if (error) throw error
}

// ───────────────────────── live room ─────────────────────────

export function useRoom(roomId: string | undefined, userId: string | undefined) {
  const [room, setRoom] = useState<Room | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [online, setOnline] = useState<Set<string>>(new Set())
  const [left, setLeft] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshLeft = useCallback(async () => {
    if (!supabase || !roomId) return
    const { data } = await supabase.rpc('messages_left', { p_room: roomId })
    setLeft((data as number | null) ?? null)
  }, [roomId])

  const loadMembers = useCallback(async () => {
    if (!supabase || !roomId) return
    const { data } = await supabase
      .from('room_members')
      .select('room_id, user_id, session_ends_at, session_subject, profile:profiles(username, uni)')
      .eq('room_id', roomId)
    setMembers((data as unknown as Member[]) ?? [])
  }, [roomId])

  useEffect(() => {
    if (!supabase || !roomId || !userId) return
    const sb = supabase
    let cancelled = false
    setLoading(true)
    ;(async () => {
      const [r, msgs] = await Promise.all([
        sb.from('rooms').select('id, name, subject, uni, is_public, invite_code, msg_limit, created_by, created_at').eq('id', roomId).maybeSingle(),
        sb.from('messages').select('id, room_id, user_id, body, created_at').eq('room_id', roomId).order('created_at', { ascending: false }).limit(100),
      ])
      if (cancelled) return
      if (r.error || !r.data) setError(r.error?.message ?? 'Squad not found, or you are not in it.')
      setRoom(r.data as Room | null)
      setMessages(((msgs.data as Message[]) ?? []).reverse())
      await Promise.all([loadMembers(), refreshLeft()])
      if (!cancelled) setLoading(false)
    })()

    const ch: RealtimeChannel = sb
      .channel(`room:${roomId}`, { config: { presence: { key: userId } } })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` }, (p) => {
        const m = p.new as Message
        setMessages((xs) => (xs.some((x) => x.id === m.id) ? xs : [...xs, m].slice(-200)))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => {
        const id = (p.old as Partial<Message>).id
        setMessages((xs) => xs.filter((x) => x.id !== id))
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` }, () => {
        void loadMembers()
        void refreshLeft()
      })
      .on('presence', { event: 'sync' }, () => setOnline(new Set(Object.keys(ch.presenceState()))))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void ch.track({ at: Date.now() })
      })

    // Old messages roll out of the 1-hour window, so re-check the allowance every minute.
    const t = setInterval(refreshLeft, 60_000)
    return () => {
      cancelled = true
      clearInterval(t)
      void sb.removeChannel(ch)
    }
  }, [roomId, userId, loadMembers, refreshLeft])

  const send = useCallback(
    async (body: string) => {
      if (!supabase || !roomId || !userId) return
      const { data, error: e } = await supabase.from('messages').insert({ room_id: roomId, user_id: userId, body }).select('id, room_id, user_id, body, created_at').single()
      if (e) throw e
      setMessages((xs) => (xs.some((x) => x.id === data.id) ? xs : [...xs, data as Message]))
      void refreshLeft()
    },
    [roomId, userId, refreshLeft],
  )

  const remove = useCallback(async (id: number) => {
    if (!supabase) return
    await supabase.from('messages').delete().eq('id', id)
    setMessages((xs) => xs.filter((x) => x.id !== id))
  }, [])

  return { room, members, messages, online, left, error, loading, send, remove, refreshLeft, reloadMembers: loadMembers, setRoom }
}

// ───────────────────────── lobby: who's online + invites ─────────────────────────

export function useLobby(profile: Profile | null, status: { studying: string | null; ends_at: string | null }) {
  const [people, setPeople] = useState<LobbyPerson[]>([])
  const [invites, setInvites] = useState<Invite[]>([])
  const ch = useRef<RealtimeChannel | null>(null)

  useEffect(() => {
    if (!supabase || !profile) return
    const sb = supabase
    const c = sb
      .channel('lobby', { config: { presence: { key: profile.id }, broadcast: { self: false } } })
      .on('presence', { event: 'sync' }, () => {
        const state = c.presenceState<LobbyPerson>()
        setPeople(
          Object.values(state)
            .map((v) => v[0] as LobbyPerson | undefined)
            .filter((p): p is LobbyPerson => !!p && p.user_id !== profile.id),
        )
      })
      .on('broadcast', { event: 'invite' }, ({ payload }) => {
        if (payload?.to === profile.id) setInvites((xs) => [...xs, payload as Invite & { to: string }])
      })
      .subscribe()
    ch.current = c
    return () => {
      ch.current = null
      void sb.removeChannel(c)
    }
  }, [profile])

  useEffect(() => {
    if (!profile || !ch.current) return
    const c = ch.current
    const track = () =>
      c.track({ user_id: profile.id, username: profile.username, uni: profile.uni, subjects: profile.subjects, ...status } satisfies LobbyPerson)
    // The channel may still be joining; retry briefly.
    const t = setTimeout(track, 400)
    return () => clearTimeout(t)
  }, [profile, status.studying, status.ends_at]) // eslint-disable-line react-hooks/exhaustive-deps

  const invite = useCallback(
    (to: string, room: Room) => {
      if (!profile) return
      void ch.current?.send({ type: 'broadcast', event: 'invite', payload: { to, from: profile.username, room: room.name, code: room.invite_code } })
    },
    [profile],
  )

  const dismiss = (code: string) => setInvites((xs) => xs.filter((i) => i.code !== code))

  return { people, invites, invite, dismiss }
}

/** Rank lobby people: same uni and shared subject first. */
export function matchScore(me: Profile, p: LobbyPerson): number {
  const mine = new Set(me.subjects.map((s) => s.toLowerCase()))
  const shared = p.subjects.some((s) => mine.has(s.toLowerCase())) || (p.studying && mine.has(p.studying.toLowerCase()))
  const sameUni = me.uni && p.uni && me.uni.toLowerCase() === p.uni.toLowerCase()
  return (shared ? 2 : 0) + (sameUni ? 1 : 0)
}

/** Attach an email to a no-email account so it survives across devices. */
export async function linkEmail(email: string) {
  const { error } = await db().auth.updateUser({ email }, { emailRedirectTo: `${location.origin}${location.pathname}` })
  if (error) throw error
}

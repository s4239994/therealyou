// Runs the real migration in PGlite (Postgres compiled to WASM) with a tiny stand-in for
// Supabase's auth schema, then checks RLS and the chat rate limit as real users would hit them.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

// Apply every migration in order, exactly as `supabase db push` would.
const dir = fileURLToPath(new URL('../migrations/', import.meta.url))
const migrations = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort().map((f) => readFileSync(join(dir, f), 'utf8'))

const AMA = '00000000-0000-0000-0000-00000000000a'
const BEN = '00000000-0000-0000-0000-00000000000b'
const CAL = '00000000-0000-0000-0000-00000000000c'

let db: PGlite

async function as<T = Record<string, unknown>>(uid: string, sql: string, params: unknown[] = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid}', false); set role authenticated;`)
  try {
    return (await db.query<T>(sql, params)).rows
  } finally {
    await db.exec('reset role;')
  }
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    create publication supabase_realtime;
    insert into auth.users values ('${AMA}'), ('${BEN}'), ('${CAL}');
  `)
  for (const m of migrations) await db.exec(m)
  for (const [id, name] of [[AMA, 'ama'], [BEN, 'ben'], [CAL, 'cal']]) {
    await as(id, `insert into public.profiles (id, username, uni, subjects) values ($1, $2, 'Monash', '{maths}')`, [id, name])
  }
})

async function newRoom(owner: string, isPublic = true, limit = 3) {
  const [r] = await as<{ id: string; invite_code: string }>(
    owner,
    `insert into public.rooms (name, subject, is_public, msg_limit) values ('Calc grind', 'maths', $1, $2) returning id, invite_code`,
    [isPublic, limit],
  )
  return r
}

describe('profiles', () => {
  it('rejects bad usernames and editing other people', async () => {
    await expect(as(AMA, `update public.profiles set username = 'no spaces!' where id = $1`, [AMA])).rejects.toThrow()
    const rows = await as(AMA, `update public.profiles set uni = 'hacked' where id = $1 returning id`, [BEN])
    expect(rows).toHaveLength(0)
  })
})

describe('rooms and membership', () => {
  it('adds the creator as a member', async () => {
    const r = await newRoom(AMA)
    const m = await as(AMA, `select user_id from public.room_members where room_id = $1`, [r.id])
    expect(m).toEqual([{ user_id: AMA }])
  })

  it('hides private rooms from non-members but lets invite codes in', async () => {
    const r = await newRoom(AMA, false)
    expect(await as(BEN, `select id from public.rooms where id = $1`, [r.id])).toHaveLength(0)
    await expect(as(BEN, `insert into public.room_members (room_id, user_id) values ($1, $2)`, [r.id, BEN])).rejects.toThrow()
    const [{ join_room }] = await as<{ join_room: string }>(BEN, `select public.join_room($1)`, [r.invite_code.toUpperCase()])
    expect(join_room).toBe(r.id)
    expect(await as(BEN, `select id from public.rooms where id = $1`, [r.id])).toHaveLength(1)
  })

  it('lets anyone join a public room but only as themselves', async () => {
    const r = await newRoom(AMA)
    await as(BEN, `insert into public.room_members (room_id, user_id) values ($1, $2)`, [r.id, BEN])
    await expect(as(BEN, `insert into public.room_members (room_id, user_id) values ($1, $2)`, [r.id, CAL])).rejects.toThrow()
  })

  it('stops non-owners renaming a room', async () => {
    const r = await newRoom(AMA)
    expect(await as(BEN, `update public.rooms set name = 'mine now' where id = $1 returning id`, [r.id])).toHaveLength(0)
  })
})

describe('chat', () => {
  it('only members can read and write', async () => {
    const r = await newRoom(AMA, false)
    await as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'yo')`, [r.id, AMA])
    expect(await as(CAL, `select * from public.messages where room_id = $1`, [r.id])).toHaveLength(0)
    await expect(as(CAL, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'let me in')`, [r.id, CAL])).rejects.toThrow()
  })

  it('cannot post as someone else', async () => {
    const r = await newRoom(AMA)
    await as(BEN, `select public.join_room($1)`, [r.invite_code])
    await expect(as(BEN, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'fake')`, [r.id, AMA])).rejects.toThrow()
  })

  it('is unlimited outside a session', async () => {
    const r = await newRoom(AMA, true, 1)
    for (let i = 0; i < 5; i++) await as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'chat')`, [r.id, AMA])
    const [{ messages_left }] = await as<{ messages_left: number | null }>(AMA, `select public.messages_left($1)`, [r.id])
    expect(messages_left).toBeNull()
  })

  it('caps texts per hour during a session, then frees up after', async () => {
    const r = await newRoom(AMA, true, 3)
    // Chatting before the session doesn't eat into the session allowance.
    await as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'pre-session')`, [r.id, AMA])
    await as(AMA, `update public.room_members set session_ends_at = now() + interval '50 minutes' where room_id = $1 and user_id = $2`, [r.id, AMA])

    const left = async () => (await as<{ messages_left: number }>(AMA, `select public.messages_left($1)`, [r.id]))[0].messages_left
    expect(await left()).toBe(3)
    for (let i = 0; i < 3; i++) await as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'focus')`, [r.id, AMA])
    expect(await left()).toBe(0)
    await expect(as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'one more')`, [r.id, AMA])).rejects.toThrow(/RATE_LIMIT/)

    // Session over: talk as much as you want.
    await as(AMA, `update public.room_members set session_ends_at = null where room_id = $1 and user_id = $2`, [r.id, AMA])
    await as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, 'free!')`, [r.id, AMA])
  })

  it('allows sessions up to 100 hours, rejects longer ones and client-set timestamps', async () => {
    const r = await newRoom(AMA)
    await as(AMA, `update public.room_members set session_ends_at = now() + interval '99 hours' where room_id = $1 and user_id = $2`, [r.id, AMA])
    await expect(
      as(AMA, `update public.room_members set session_ends_at = now() + interval '101 hours' where room_id = $1 and user_id = $2`, [r.id, AMA]),
    ).rejects.toThrow(/100 hours/)
    await expect(as(AMA, `update public.room_members set session_started_at = now() - interval '2 hours' where room_id = $1`, [r.id])).rejects.toThrow(
      /permission denied/,
    )
    await expect(
      as(AMA, `insert into public.messages (room_id, user_id, body, created_at) values ($1, $2, 'time travel', now() - interval '2 hours')`, [r.id, AMA]),
    ).rejects.toThrow(/permission denied/)
  })

  it('rejects empty and huge messages', async () => {
    const r = await newRoom(AMA)
    await expect(as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, '   ')`, [r.id, AMA])).rejects.toThrow()
    await expect(as(AMA, `insert into public.messages (room_id, user_id, body) values ($1, $2, $3)`, [r.id, AMA, 'x'.repeat(501)])).rejects.toThrow()
  })
})

describe('hardening', () => {
  it('blocks calling internal trigger functions through the API', async () => {
    for (const fn of ['add_creator_as_member', 'enforce_room_size', 'stamp_session', 'enforce_msg_limit']) {
      await expect(as(AMA, `select public.${fn}()`)).rejects.toThrow(/permission denied/)
    }
  })
})

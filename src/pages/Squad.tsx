import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DecryptedText from '@/components/bits/DecryptedText'
import ShinyText from '@/components/bits/ShinyText'
import Shell from '@/components/Shell'
import { useSquad } from '@/components/SquadProvider'
import { Avatar, Sheet } from '@/components/ui'
import { formatClock } from '@/lib/session'
import {
  createRoom,
  discoverRooms,
  joinByCode,
  joinPublic,
  linkEmail,
  matchScore,
  myRooms,
  niceError,
  saveProfile,
  signInEmail,
  signInQuick,
  signOut,
  type LobbyPerson,
  type Profile,
  type Room,
} from '@/lib/squad'
import { squadEnabled } from '@/lib/supabase'

export default function Squad() {
  const { user, profile, loading, reloadProfile } = useSquad()
  const [editing, setEditing] = useState(false)

  return (
    <Shell>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ShinyText text="squad" className="text-xs font-bold tracking-[0.4em] uppercase" />
        <h1 className="display mt-3 mb-3 text-[clamp(3rem,10vw,7rem)]">
          <DecryptedText text="Lock in" animateOn="view" sequential speed={40} />{' '}
          <span className="text-accent glow-text">
            <DecryptedText text="together" animateOn="view" sequential speed={50} />
          </span>
        </h1>
        <p className="mb-10 max-w-xl text-muted">
          Study with friends or people from your uni. While you're in a session you get a few texts an hour. After the session, talk as much as you like.
        </p>

        {!squadEnabled ? (
          <div className="glass p-8 text-center">
            <p className="display mb-2 text-3xl">Squad is warming up</p>
            <p className="text-muted">The squad servers aren't connected in this build yet. Solo lock-in works fully in the meantime.</p>
          </div>
        ) : loading ? (
          <div className="glass h-40 animate-pulse" />
        ) : !user ? (
          <SignIn />
        ) : !profile || editing ? (
          <ProfileForm userId={user.id} existing={profile} onDone={async () => (await reloadProfile(), setEditing(false))} />
        ) : (
          <Dashboard profile={profile} onEdit={() => setEditing(true)} />
        )}
      </section>
    </Shell>
  )
}

function SignIn() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setErr('')
    try {
      await fn()
    } catch (e) {
      setErr(niceError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="glass flex flex-col justify-between gap-6 p-6 sm:p-8">
        <div>
          <p className="display mb-2 text-3xl">Jump straight in</p>
          <p className="text-sm text-muted">No email needed. Your squad lives on this device. You can add an email later to keep it everywhere.</p>
        </div>
        <button className="btn btn-primary self-start" disabled={busy} onClick={() => run(signInQuick)}>
          ⚡ Start now
        </button>
      </div>
      <form className="glass flex flex-col justify-between gap-6 p-6 sm:p-8" onSubmit={(e) => (e.preventDefault(), run(async () => (await signInEmail(email), setSent(true))))}>
        <div>
          <p className="display mb-2 text-3xl">Use your email</p>
          <p className="mb-4 text-sm text-muted">We'll send a magic link. No passwords to forget.</p>
          <input className="field" type="email" required placeholder="you@uni.edu" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {sent ? <p className="font-semibold text-accent-3">Check your inbox ✉️</p> : <button className="btn self-start" disabled={busy}>Send magic link</button>}
      </form>
      {err && <p className="text-sm text-accent md:col-span-2">{err}</p>}
    </div>
  )
}

function ProfileForm({ userId, existing, onDone }: { userId: string; existing: Profile | null; onDone: () => void }) {
  const [username, setUsername] = useState(existing?.username ?? '')
  const [uni, setUni] = useState(existing?.uni ?? '')
  const [subjects, setSubjects] = useState<string[]>(existing?.subjects ?? [])
  const [subject, setSubject] = useState('')
  const [err, setErr] = useState('')
  const addSubject = () => {
    const s = subject.trim()
    if (s && subjects.length < 5 && !subjects.includes(s)) setSubjects([...subjects, s])
    setSubject('')
  }
  return (
    <form
      className="glass max-w-2xl space-y-5 p-6 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await saveProfile({ username, uni, subjects }, userId, !!existing)
          onDone()
        } catch (x) {
          setErr(niceError(x))
        }
      }}
    >
      <p className="display text-4xl">{existing ? 'Edit your card' : 'Who are you?'}</p>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Username</span>
        <input className="field" required pattern="[A-Za-z0-9_]{3,20}" placeholder="e.g. calc_slayer" value={username} onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm text-muted">Uni or school (optional, helps you match)</span>
        <input className="field" maxLength={80} placeholder="e.g. Monash University" value={uni} onChange={(e) => setUni(e.target.value)} />
      </label>
      <div>
        <span className="mb-1 block text-sm text-muted">What are you studying? (up to 5)</span>
        <div className="flex gap-2">
          <input className="field" placeholder="e.g. Organic chemistry" value={subject} onChange={(e) => setSubject(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubject())} />
          <button type="button" className="btn shrink-0" onClick={addSubject}>
            Add
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {subjects.map((s) => (
            <span key={s} className="chip" aria-pressed>
              {s}{' '}
              <button type="button" onClick={() => setSubjects(subjects.filter((x) => x !== s))} aria-label={`Remove ${s}`}>
                ✕
              </button>
            </span>
          ))}
        </div>
      </div>
      {err && <p className="text-sm text-accent">{err}</p>}
      <button className="btn btn-primary">{existing ? 'Save' : 'Enter the squad →'}</button>
    </form>
  )
}

type Tab = 'mine' | 'discover' | 'online'

function Dashboard({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  const navigate = useNavigate()
  const { people, invite, user } = useSquad()
  const [tab, setTab] = useState<Tab>('mine')
  const [mine, setMine] = useState<Room[] | null>(null)
  const [found, setFound] = useState<Room[] | null>(null)
  const [q, setQ] = useState(profile.subjects[0] ?? '')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [creating, setCreating] = useState(false)
  const [inviting, setInviting] = useState<LobbyPerson | null>(null)

  useEffect(() => {
    const pending = sessionStorage.getItem('therealyou:pending-invite')
    if (pending) {
      sessionStorage.removeItem('therealyou:pending-invite')
      navigate(`/join/${pending}`)
    }
  }, [navigate])

  useEffect(() => {
    myRooms(profile.id).then(setMine).catch((e) => setErr(niceError(e)))
  }, [profile.id])

  useEffect(() => {
    if (tab !== 'discover') return
    const t = setTimeout(() => discoverRooms(q, profile.uni).then(setFound).catch((e) => setErr(niceError(e))), 250)
    return () => clearTimeout(t)
  }, [tab, q, profile.uni])

  const ranked = [...people].sort((a, b) => matchScore(profile, b) - matchScore(profile, a))
  const myIds = new Set(mine?.map((r) => r.id))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={profile.username} />
          <div>
            <p className="font-black">@{profile.username}</p>
            <p className="text-xs text-muted">{[profile.uni, profile.subjects.join(' · ')].filter(Boolean).join(' — ') || 'No uni or subjects yet'}</p>
          </div>
          <button className="text-xs text-muted underline hover:text-text" onClick={onEdit}>
            edit
          </button>
          <button
            className="text-xs text-muted underline hover:text-text"
            onClick={() => (!user?.is_anonymous || confirm('This account has no email, so signing out loses it for good. Sign out anyway?')) && signOut()}
          >
            sign out
          </button>
          {user?.is_anonymous && <span className="rounded-full bg-accent-3/20 px-2 py-0.5 text-[10px] font-bold text-accent-3 uppercase">this device only</span>}
        </div>
        {user?.is_anonymous && <KeepAccount />}
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            try {
              navigate(`/squad/${await joinByCode(code)}`)
            } catch (x) {
              setErr(niceError(x))
            }
          }}
        >
          <input className="field w-40" placeholder="Invite code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn shrink-0">Join</button>
          <button type="button" className="btn btn-primary shrink-0" onClick={() => setCreating(true)}>
            + New squad
          </button>
        </form>
      </div>
      {err && <p className="text-sm text-accent">{err}</p>}

      <div className="flex flex-wrap gap-2">
        <button className="chip" aria-pressed={tab === 'mine'} onClick={() => setTab('mine')}>
          👥 My squads {mine ? `(${mine.length})` : ''}
        </button>
        <button className="chip" aria-pressed={tab === 'discover'} onClick={() => setTab('discover')}>
          🔎 Discover
        </button>
        <button className="chip" aria-pressed={tab === 'online'} onClick={() => setTab('online')}>
          🟢 Online now ({people.length})
        </button>
      </div>

      {tab === 'mine' &&
        (mine === null ? (
          <div className="glass h-32 animate-pulse" />
        ) : mine.length === 0 ? (
          <Empty>
            No squad yet. <button className="text-accent underline" onClick={() => setCreating(true)}>Start one</button> or{' '}
            <button className="text-accent underline" onClick={() => setTab('discover')}>find one</button>.
          </Empty>
        ) : (
          <RoomGrid rooms={mine} action={(r) => <Link to={`/squad/${r.id}`} className="btn btn-primary px-4 py-2 text-sm">Open</Link>} />
        ))}

      {tab === 'discover' && (
        <div className="space-y-4">
          <input className="field max-w-md" placeholder="Subject (e.g. Calculus)" value={q} onChange={(e) => setQ(e.target.value)} />
          {found === null ? (
            <div className="glass h-32 animate-pulse" />
          ) : found.length === 0 ? (
            <Empty>No public squads yet. Be the first. <button className="text-accent underline" onClick={() => setCreating(true)}>Create one</button>.</Empty>
          ) : (
            <RoomGrid
              rooms={found}
              highlight={(r) => (profile.uni && r.uni?.toLowerCase() === profile.uni.toLowerCase() ? 'Your uni' : null)}
              action={(r) =>
                myIds.has(r.id) ? (
                  <Link to={`/squad/${r.id}`} className="btn px-4 py-2 text-sm">Open</Link>
                ) : (
                  <button
                    className="btn btn-primary px-4 py-2 text-sm"
                    onClick={async () => {
                      try {
                        await joinPublic(r.id, profile.id)
                        navigate(`/squad/${r.id}`)
                      } catch (x) {
                        setErr(niceError(x))
                      }
                    }}
                  >
                    Join
                  </button>
                )
              }
            />
          )}
        </div>
      )}

      {tab === 'online' &&
        (ranked.length === 0 ? (
          <Empty>Nobody else online right now. Start a squad and share the invite link.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.map((p) => {
              const score = matchScore(profile, p)
              return (
                <div key={p.user_id} className="glass flex items-center gap-3 p-4">
                  <Avatar name={p.username} live={!!p.studying} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">
                      @{p.username} {score >= 2 && <span className="ml-1 rounded-full bg-accent/20 px-1.5 text-[10px] text-accent">same subject</span>}
                      {score % 2 === 1 && <span className="ml-1 rounded-full bg-accent-2/20 px-1.5 text-[10px] text-accent-2">same uni</span>}
                    </p>
                    <p className="truncate text-xs text-muted">{p.studying ? `📚 ${p.studying}${p.ends_at ? ` · ${formatClock(Math.max(0, Date.parse(p.ends_at) - Date.now()))} left` : ''}` : p.subjects.join(' · ') || 'online'}</p>
                  </div>
                  <button className="btn px-3 py-1.5 text-sm" onClick={() => setInviting(p)}>
                    Invite
                  </button>
                </div>
              )
            })}
          </div>
        ))}

      {creating && <CreateRoom profile={profile} onClose={() => setCreating(false)} onCreated={(id) => navigate(`/squad/${id}`)} />}
      {inviting && (
        <Sheet title={`Invite @${inviting.username}`} onClose={() => setInviting(null)}>
          {!mine?.length ? (
            <p className="text-muted">Create a squad first, then invite people into it.</p>
          ) : (
            <div className="space-y-2">
              {mine.map((r) => (
                <button key={r.id} className="glass flex w-full items-center justify-between p-3 text-left hover:bg-surface-2" onClick={() => (invite(inviting.user_id, r), setInviting(null))}>
                  <span className="font-bold">{r.name}</span>
                  <span className="text-sm text-accent">Send invite →</span>
                </button>
              ))}
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}

function KeepAccount() {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  if (!open)
    return (
      <button className="text-xs font-semibold text-accent-3 underline" onClick={() => setOpen(true)}>
        Keep this account on every device →
      </button>
    )
  return (
    <form
      className="flex w-full gap-2 sm:w-auto"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await linkEmail(email)
          setMsg('Check your inbox to confirm ✉️')
        } catch (x) {
          setMsg(niceError(x))
        }
      }}
    >
      {msg ? (
        <p className="text-sm text-accent-3">{msg}</p>
      ) : (
        <>
          <input className="field" type="email" required placeholder="you@uni.edu" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn shrink-0">Save</button>
        </>
      )}
    </form>
  )
}

function CreateRoom({ profile, onClose, onCreated }: { profile: Profile; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('')
  const [subject, setSubject] = useState(profile.subjects[0] ?? '')
  const [uniOnly, setUniOnly] = useState(!!profile.uni)
  const [isPublic, setIsPublic] = useState(true)
  const [limit, setLimit] = useState(5)
  const [err, setErr] = useState('')
  return (
    <Sheet title="New squad" onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            onCreated(await createRoom({ name, subject: subject || null, uni: uniOnly ? profile.uni : null, is_public: isPublic, msg_limit: limit }, profile.id))
          } catch (x) {
            setErr(niceError(x))
          }
        }}
      >
        <input className="field" required maxLength={40} placeholder="Squad name (e.g. 3am Calc Club)" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        <input className="field" maxLength={60} placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={isPublic} onClick={() => setIsPublic(true)}>
            🌍 Public
          </button>
          <button type="button" className="chip" aria-pressed={!isPublic} onClick={() => setIsPublic(false)}>
            🔐 Invite only
          </button>
          {profile.uni && (
            <button type="button" className="chip" aria-pressed={uniOnly} onClick={() => setUniOnly(!uniOnly)}>
              🎓 Tag {profile.uni}
            </button>
          )}
        </div>
        <div className="glass p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm text-muted">Texts per hour during sessions</span>
            <span className="display text-4xl text-accent">{limit}</span>
          </div>
          <input type="range" min={1} max={10} value={limit} onChange={(e) => setLimit(+e.target.value)} className="w-full accent-[var(--accent)]" />
          <p className="mt-1 text-xs text-muted">After a session ends, chat is unlimited.</p>
        </div>
        {err && <p className="text-sm text-accent">{err}</p>}
        <button className="btn btn-primary">Create squad</button>
      </form>
    </Sheet>
  )
}

function RoomGrid({ rooms, action, highlight }: { rooms: Room[]; action: (r: Room) => React.ReactNode; highlight?: (r: Room) => string | null }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((r) => {
        const tag = highlight?.(r)
        return (
          <div key={r.id} className="glass flex flex-col gap-3 p-5 transition hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-2">
              <p className="display text-2xl leading-tight">{r.name}</p>
              <span className="shrink-0 text-xs text-muted">{r.is_public ? '🌍' : '🔐'} {r.member_count ?? 0}/20</span>
            </div>
            <p className="text-sm text-muted">
              {[r.subject, r.uni].filter(Boolean).join(' · ') || 'Any subject'} · {r.msg_limit} texts/hr
            </p>
            <div className="mt-auto flex items-center justify-between">
              {tag ? <span className="rounded-full bg-accent-2/20 px-2 py-0.5 text-[10px] font-bold text-accent-2 uppercase">{tag}</span> : <span />}
              {action(r)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="glass p-8 text-center text-muted">{children}</div>
}

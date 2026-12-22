import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import StarBorder from '@/components/bits/StarBorder'
import RoomChat from '@/components/RoomChat'
import Shell from '@/components/Shell'
import { useSquad } from '@/components/SquadProvider'
import { Avatar } from '@/components/ui'
import { formatClock } from '@/lib/session'
import { inviteLink, joinPublic, leaveRoom, niceError, updateRoom, useRoom, type Member } from '@/lib/squad'
import { setState, useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

export default function Room() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, profile, loading: authLoading } = useSquad()
  const theme = useStore((s) => s.theme)
  const active = useStore((s) => s.active)
  const r = useRoom(id, user?.id)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  if (!authLoading && (!user || !profile)) {
    return (
      <Shell>
        <section className="mx-auto max-w-xl px-4 py-24 text-center">
          <p className="display mb-4 text-4xl">Sign in to see this squad</p>
          <Link className="btn btn-primary" to="/squad">
            Go to Squad
          </Link>
        </section>
      </Shell>
    )
  }

  const isMember = !!user && r.members.some((m) => m.user_id === user.id)
  const isOwner = !!user && r.room?.created_by === user.id
  const studying = (m: Member) => m.session_ends_at && Date.parse(m.session_ends_at) > now
  const sorted = [...r.members].sort((a, b) => Number(!!studying(b)) - Number(!!studying(a)) || Number(r.online.has(b.user_id)) - Number(r.online.has(a.user_id)))
  const lockedCount = r.members.filter(studying).length

  return (
    <Shell>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {r.loading ? (
          <div className="glass h-64 animate-pulse" />
        ) : !r.room ? (
          <div className="glass p-8 text-center">
            <p className="display mb-2 text-3xl">Squad not found</p>
            <p className="mb-6 text-muted">{r.error ?? 'It may be invite-only, or it was deleted.'}</p>
            <Link to="/squad" className="btn">
              ← Back to Squad
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Link to="/squad" className="text-sm text-muted hover:text-text">
                  ← Squads
                </Link>
                <h1 className="display mt-2 text-[clamp(2.6rem,8vw,5.5rem)]">{r.room.name}</h1>
                <p className="text-muted">
                  {[r.room.subject, r.room.uni].filter(Boolean).join(' · ') || 'Any subject'} · {r.room.is_public ? '🌍 public' : '🔐 invite only'} ·{' '}
                  <b className="text-accent">{lockedCount}</b> locked in right now
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn"
                  onClick={async () => {
                    await navigator.clipboard?.writeText(inviteLink(r.room!.invite_code)).catch(() => {})
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1800)
                  }}
                >
                  {copied ? '✓ Link copied' : `🔗 Invite · ${r.room.invite_code}`}
                </button>
                {isMember && !isOwner && (
                  <button
                    className="btn"
                    onClick={async () => {
                      if (!confirm('Leave this squad?')) return
                      await leaveRoom(r.room!.id, user!.id)
                      navigate('/squad')
                    }}
                  >
                    Leave
                  </button>
                )}
              </div>
            </div>

            {!isMember ? (
              <div className="glass p-8 text-center">
                <p className="mb-4 text-lg">You're not in this squad yet.</p>
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    try {
                      await joinPublic(r.room!.id, user!.id)
                      await r.reloadMembers()
                    } catch (e) {
                      alert(niceError(e))
                    }
                  }}
                >
                  Join squad
                </button>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
                <aside className="space-y-4">
                  {!active ? (
                    <StarBorder
                      as="button"
                      color="#ffffff"
                      backgroundColor={ACCENT[theme]}
                      textColor="#ffffff"
                      className="display w-full py-4 text-xl tracking-wider"
                      onClick={() => {
                        setState((s) => ({ lastPlan: { ...s.lastPlan, room: { id: r.room!.id, name: r.room!.name } } }))
                        navigate('/setup')
                      }}
                    >
                      🔒 Lock in with squad
                    </StarBorder>
                  ) : (
                    <Link to="/session" className="btn btn-primary w-full">
                      Back to your session
                    </Link>
                  )}

                  <div className="glass p-4">
                    <p className="mb-3 text-xs font-bold tracking-widest text-muted uppercase">Members · {r.members.length}/20</p>
                    <ul className="space-y-3">
                      {sorted.map((m) => {
                        const s = studying(m)
                        const on = r.online.has(m.user_id)
                        return (
                          <li key={m.user_id} className="flex items-center gap-3">
                            <Avatar name={m.profile?.username ?? '?'} live={!!s} size={36} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold">
                                @{m.profile?.username ?? 'someone'} {m.user_id === user?.id && <span className="text-muted">(you)</span>}
                                {m.user_id === r.room!.created_by && <span title="Owner"> 👑</span>}
                              </p>
                              <p className={`truncate text-xs ${s ? 'text-accent' : 'text-muted'}`}>
                                {s ? `📚 ${m.session_subject || 'Locked in'} · ${formatClock(Date.parse(m.session_ends_at!) - now)}` : on ? '🟢 online' : 'offline'}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  </div>

                  {isOwner && (
                    <div className="glass p-4">
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-xs font-bold tracking-widest text-muted uppercase">Texts/hr in session</span>
                        <span className="display text-3xl text-accent">{r.room.msg_limit}</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={r.room.msg_limit}
                        className="w-full accent-[var(--accent)]"
                        onChange={(e) => r.setRoom({ ...r.room!, msg_limit: +e.target.value })}
                        onPointerUp={() => updateRoom(r.room!.id, { msg_limit: r.room!.msg_limit }).then(r.refreshLeft)}
                        onKeyUp={() => updateRoom(r.room!.id, { msg_limit: r.room!.msg_limit }).then(r.refreshLeft)}
                      />
                    </div>
                  )}
                </aside>

                <RoomChat room={r.room} members={r.members} messages={r.messages} left={r.left} me={user!.id} send={r.send} remove={r.remove} />
              </div>
            )}
          </>
        )}
      </section>
    </Shell>
  )
}

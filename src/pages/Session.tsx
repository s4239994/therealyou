import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Navigate, useNavigate } from 'react-router-dom'
import Orb from '@/components/bits/Orb'
import RotatingText from '@/components/bits/RotatingText'
import HypeRoom from '@/components/HypeRoom'
import LockSetup from '@/components/LockSetup'
import RoomChat from '@/components/RoomChat'
import Shell from '@/components/Shell'
import { useSquad } from '@/components/SquadProvider'
import { SESSION_LINES } from '@/lib/lines'
import { isNative, Lockdown } from '@/lib/native'
import { breakDue, formatClock, pause, progress, remaining, resume, skipBreak } from '@/lib/session'
import { setSquadSession, useRoom } from '@/lib/squad'
import { getState, setState, useStore, type ActiveSession } from '@/lib/store'
import { BG, ORB } from '@/lib/theme'

function useNow(ms = 250) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

const update = (fn: (s: ActiveSession) => ActiveSession) => {
  const a = getState().active
  if (a) setState({ active: fn(a) })
}

export default function Session() {
  const navigate = useNavigate()
  const s = useStore((x) => x.active)
  const theme = useStore((x) => x.theme)
  const now = useNow()
  const [left, setLeft] = useState(false)
  const [hype, setHype] = useState(false)
  const [quit, setQuit] = useState(false)
  const [onBreak, setOnBreak] = useState<number | null>(null)
  const [squadOpen, setSquadOpen] = useState(false)
  const [phone, setPhone] = useState<{ locked: boolean } | null>(null)
  const { user } = useSquad()
  const roomId = s?.plan.room?.id
  const live = s && !s.pausedAt ? s.endsAt : null

  // Mirror the session to the squad: they see your timer, and the DB applies the chat limit.
  // Breaks count as "not in session", so chat is free while you rest.
  useEffect(() => {
    if (roomId && user) void setSquadSession(roomId, user.id, live, getState().active?.plan.subject)
  }, [roomId, user, live])

  // Android app: lock the phone while the clock runs, release it during breaks.
  const lockApps = isNative && s?.plan.lockApps !== false
  const [fixing, setFixing] = useState(false)
  const startLock = useCallback(() => {
    const a = getState().active
    if (!a || a.pausedAt) return
    const numbers = a.plan.callers.map((c) => c.phone).filter((n): n is string => !!n)
    Lockdown.start({ endsAt: a.endsAt, numbers }).catch(() => setPhone({ locked: false }))
  }, [])
  useEffect(() => {
    if (!lockApps) return
    if (live) startLock()
    else if (getState().active) Lockdown.stop().catch(() => {})
  }, [live, lockApps, startLock])

  // Android app: show whether the phone is really locked, so a silent failure is visible.
  useEffect(() => {
    if (!lockApps) return
    const poll = () =>
      Lockdown.status()
        .then((st) => {
          if (getState().active?.pausedAt) return setPhone(null)
          setPhone({ locked: st.active && st.running && st.usage && st.overlay })
        })
        .catch(() => {})
    const t = setInterval(poll, 3000)
    const first = setTimeout(poll, 1500)
    return () => (clearInterval(t), clearTimeout(first))
  }, [lockApps])

  // Count every escape from the tab.
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && getState().active && !getState().active?.pausedAt) {
        update((a) => ({ ...a, escapes: a.escapes + 1 }))
        setLeft(true)
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Show the escape warning when they come back, then fade it.
  useEffect(() => {
    if (!left) return
    const t = setTimeout(() => setLeft(false), 4500)
    return () => clearTimeout(t)
  }, [left])

  // Keep the screen awake while locked in.
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    navigator.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    return () => void lock?.release()
  }, [])

  const ms = s ? remaining(s, now) : 0
  const done = !!s && ms <= 0

  useEffect(() => {
    if (!done || !s) return
    if (s.plan.room && user) void setSquadSession(s.plan.room.id, user.id, null)
    if (isNative) Lockdown.stop().catch(() => {})
    setState((st) => ({
      active: null,
      history: [{ subject: s.plan.subject, minutes: s.plan.minutes, finishedAt: Date.now(), escapes: s.escapes }, ...st.history],
    }))
    document.fullscreenElement && document.exitFullscreen().catch(() => {})
    navigate('/reward', { replace: true, state: { minutes: s.plan.minutes, reward: s.plan.reward, escapes: s.escapes } })
  }, [done, s, navigate, user])

  if (!s) return <Navigate to="/setup" replace />

  const p = progress(s, now)
  const R = 46
  const C = 2 * Math.PI * R
  const showBreakOffer = breakDue(s, now) && onBreak === null

  return (
    <Shell bare>
      <section className={`flex min-h-dvh flex-col items-center justify-between px-4 py-6 text-center ${left ? 'shake' : ''}`}>
        <div className="flex w-full max-w-3xl items-center justify-between text-xs font-bold tracking-widest text-muted uppercase">
          {lockApps && phone ? (
            phone.locked ? (
              <span className="text-accent-3">📵 Apps locked</span>
            ) : (
              <button className="text-accent uppercase" onClick={() => setFixing(true)}>
                ⚠️ Apps not locked · Fix
              </button>
            )
          ) : (
            <span>🔒 Locked in</span>
          )}
          <span className={s.escapes ? 'text-accent' : ''}>{s.escapes} escape{s.escapes === 1 ? '' : 's'}</span>
        </div>

        <div className="flex flex-col items-center">
          {s.plan.subject && <p className="mb-4 max-w-xl text-lg font-semibold text-muted">{s.plan.subject}</p>}
          <div className="relative grid aspect-square w-[min(80vw,460px,56dvh)] place-items-center">
            {/* The orb is you: it burns brighter the closer you get. */}
            <div className="orb-mask absolute inset-[2%]">
              <Orb colors={ORB[theme]} backgroundColor={BG[theme]} glow={0.7 + p * 1.6} speed={0.5 + p * 0.8} hoverIntensity={0.6} followCursor={false} clickPulse={false} />
            </div>
            <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line)" strokeWidth="2" />
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - p)}
                style={{ filter: 'drop-shadow(0 0 6px var(--glow))', transition: 'stroke-dashoffset .3s linear' }}
              />
            </svg>
            <div>
              <div className="display glow-text text-[clamp(3rem,min(17vw,11dvh),8rem)] tabular-nums">{formatClock(ms)}</div>
              <div className="mt-1 text-xs font-bold tracking-[0.3em] text-muted uppercase">{Math.round(p * 100)}% conquered</div>
            </div>
          </div>
          <div className="mt-8 h-16 max-w-2xl px-2 text-lg font-semibold sm:text-xl">
            <RotatingText texts={SESSION_LINES} rotationInterval={18000} effect="blur" splitBy="words" staggerDuration={0.04} mainClassName="justify-center flex-wrap" />
          </div>
        </div>

        <div className="flex w-full max-w-3xl flex-col items-center gap-4">
          <div className="flex flex-wrap justify-center gap-3">
            <button className="btn btn-primary" onClick={() => setHype(true)}>
              ⚡ I'm fading
            </button>
            {s.plan.room && user && (
              <button className="btn" onClick={() => setSquadOpen(true)}>
                💬 {s.plan.room.name}
              </button>
            )}
            <button className="btn" onClick={() => setQuit(true)}>
              Give up
            </button>
          </div>
          {s.plan.callers.length > 0 && <p className="text-xs text-muted">📞 Can still reach you: {s.plan.callers.map((c) => c.name).join(', ')}</p>}
        </div>
      </section>

      {left && s.escapes > 0 && (
        <Toast>
          You left {s.escapes === 1 ? 'once' : `${s.escapes} times`}. The real you stays in the room.
        </Toast>
      )}

      {hype && (
        <Modal onClose={() => setHype(false)} title="Get your fire back">
          <HypeRoom compact />
        </Modal>
      )}

      {fixing && (
        <LockSetup
          calls={s.plan.callers.some((c) => !!c.phone)}
          onDone={(locked) => {
            setFixing(false)
            if (locked) startLock()
          }}
        />
      )}

      {squadOpen && s.plan.room && user && (
        <Modal title={s.plan.room.name} onClose={() => setSquadOpen(false)}>
          <SquadDrawer roomId={s.plan.room.id} userId={user.id} />
        </Modal>
      )}

      {showBreakOffer && (
        <Modal title="Break time?" onClose={() => update((a) => skipBreak(a))}>
          <p className="mb-6 text-muted">You've earned {s.plan.breakLength} minutes. The clock pauses while you rest.</p>
          <div className="flex flex-wrap gap-3">
            <button
              className="btn btn-primary"
              onClick={() => {
                update((a) => pause(skipBreak(a)))
                setOnBreak(Date.now() + s.plan.breakLength * 60_000)
              }}
            >
              Take {s.plan.breakLength} min
            </button>
            <button className="btn" onClick={() => update((a) => skipBreak(a))}>
              Keep going 🔥
            </button>
          </div>
        </Modal>
      )}

      {onBreak !== null && (
        <BreakScreen
          until={onBreak}
          now={now}
          onEnd={() => {
            update((a) => resume(a))
            setOnBreak(null)
          }}
        />
      )}

      {quit && (
        <Modal title="Really?" onClose={() => setQuit(false)}>
          <p className="mb-6 text-muted">Quit now and you lose your reward. The old you would quit. Is that who's here right now?</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={() => setQuit(false)}>
              No. I'm staying.
            </button>
            <button
              className="btn"
              onClick={() => {
                if (s.plan.room && user) void setSquadSession(s.plan.room.id, user.id, null)
                if (isNative) Lockdown.stop().catch(() => {})
                setState({ active: null })
                document.fullscreenElement && document.exitFullscreen().catch(() => {})
                navigate('/')
              }}
            >
              Quit anyway
            </button>
          </div>
        </Modal>
      )}
    </Shell>
  )
}

function SquadDrawer({ roomId, userId }: { roomId: string; userId: string }) {
  const r = useRoom(roomId, userId)
  const [now] = useState(() => Date.now())
  if (r.loading || !r.room) return <div className="glass h-64 animate-pulse" />
  const locked = r.members.filter((m) => m.session_ends_at && Date.parse(m.session_ends_at) > now)
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        <b className="text-accent">{locked.length}</b> of {r.members.length} locked in right now
        {locked.length > 0 && `: ${locked.map((m) => '@' + (m.profile?.username ?? '?')).join(', ')}`}
      </p>
      <RoomChat room={r.room} members={r.members} messages={r.messages} left={r.left} me={userId} send={r.send} remove={r.remove} height="h-[40dvh]" />
    </div>
  )
}

function BreakScreen({ until, now, onEnd }: { until: number; now: number; onEnd: () => void }) {
  const left = until - now
  useEffect(() => {
    if (left <= 0) onEnd()
  }, [left, onEnd])
  return createPortal(
    <div className="fixed inset-0 z-[90] grid place-items-center bg-bg/95 px-4 text-center backdrop-blur">
      <div>
        <p className="mb-2 text-xs font-bold tracking-[0.4em] text-muted uppercase">break · breathe · stretch</p>
        <p className="display text-[clamp(4rem,20vw,10rem)] text-accent-3 tabular-nums">{formatClock(Math.max(0, left))}</p>
        <button className="btn btn-primary mt-6" onClick={onEnd}>
          Back to it
        </button>
      </div>
    </div>,
    document.body,
  )
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="glass slam max-h-[90dvh] w-full max-w-3xl overflow-y-auto bg-bg p-6 sm:p-8" style={{ animationDuration: '.35s', background: 'var(--bg)' }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 className="display text-4xl sm:text-5xl">{title}</h2>
          <button onClick={onClose} className="btn px-3 py-1.5 text-sm" aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function Toast({ children }: { children: React.ReactNode }) {
  return createPortal(
    <div className="slam fixed inset-x-4 top-4 z-[70] mx-auto max-w-md rounded-2xl border border-accent bg-bg/90 p-4 text-center text-sm font-bold shadow-[0_0_40px_var(--glow)]" style={{ animationDuration: '.4s' }}>
      {children}
    </div>,
    document.body,
  )
}

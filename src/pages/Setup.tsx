import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BlurText from '@/components/bits/BlurText'
import StarBorder from '@/components/bits/StarBorder'
import Shell from '@/components/Shell'
import HypePicker from '@/components/HypePicker'
import TrackSearch from '@/components/TrackSearch'
import LockSetup, { missingSteps } from '@/components/LockSetup'
import { isNative, Lockdown, useLockdownStatus } from '@/lib/native'
import { setState, uid, useStore, type RewardKind, type SessionPlan } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

const STEPS = ['Mission', 'Gatekeepers', 'Walk-in song', 'Reward', 'Breaks'] as const
const DURATIONS = [25, 50, 90, 120, 180, 300, 480]
const MAX_HOURS = 100
/** 5 minutes to 100 hours. */
const clampMinutes = (m: number) => Math.min(MAX_HOURS * 60, Math.max(5, m))

const REWARDS: { id: RewardKind; icon: string; title: string; body: string }[] = [
  { id: 'manga', icon: '📖', title: 'Manga', body: 'Read a chapter of anything on MangaDex.' },
  { id: 'music', icon: '🎶', title: 'Music', body: 'Full songs, free. Blast whatever you want.' },
  { id: 'hype', icon: '🎬', title: 'Hype edits', body: 'Your Legends reels and Diva mode.' },
  { id: 'freetime', icon: '🕹️', title: 'Free time', body: 'Guilt-free phone time. You earned it.' },
]

export default function Setup() {
  const navigate = useNavigate()
  const last = useStore((s) => s.lastPlan)
  const theme = useStore((s) => s.theme)
  const [plan, setPlan] = useState<SessionPlan>(last)
  const [step, setStep] = useState(0)
  const set = (p: Partial<SessionPlan>) => setPlan((x) => ({ ...x, ...p }))
  const accent = ACCENT[theme]

  const steps = plan.minutes >= 50 ? STEPS : STEPS.slice(0, 4)
  const isLast = step === steps.length - 1

  const [locking, setLocking] = useState(false)
  const { status: phone } = useLockdownStatus()
  const callsWanted = plan.callers.some((c) => !!c.phone)

  function go(p: SessionPlan = plan) {
    if (isNative && p.lockApps !== false && missingSteps(phone, callsWanted).length > 0 && !locking) {
      setLocking(true)
      return
    }
    const final = p.minutes >= 50 ? p : { ...p, breakEvery: 0 }
    setState({ lastPlan: final })
    navigate('/walkin')
  }

  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ol className="mb-10 flex items-center gap-2">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 flex-col gap-2">
              <button
                onClick={() => setStep(i)}
                className="h-1.5 w-full rounded-full transition-all"
                style={{ background: i <= step ? 'var(--accent)' : 'var(--line)', boxShadow: i === step ? '0 0 16px var(--glow)' : 'none' }}
                aria-label={`Step ${i + 1}: ${s}`}
              />
              <span className={`hidden text-[11px] font-bold tracking-widest uppercase sm:block ${i === step ? 'text-text' : 'text-muted'}`}>{s}</span>
            </li>
          ))}
        </ol>

        <div key={step} className="slam" style={{ animationDuration: '.45s' }}>
          {step === 0 && (
            <Step title="What are we conquering?" sub="Name it. Then time it.">
              <input className="field mb-6 text-lg" placeholder="e.g. Organic chemistry, Chapter 4" value={plan.subject} onChange={(e) => set({ subject: e.target.value })} autoFocus />
              {isNative && (
                <div className="glass mb-6 p-4">
                  <p className="mb-3 font-bold">🔒 Lock other apps while you study?</p>
                  <div className="flex gap-2">
                    <button className="chip flex-1" aria-pressed={plan.lockApps !== false} onClick={() => set({ lockApps: true })}>
                      Yes, lock them
                    </button>
                    <button className="chip flex-1" aria-pressed={plan.lockApps === false} onClick={() => set({ lockApps: false })}>
                      No
                    </button>
                  </div>
                </div>
              )}
              {plan.room && (
                <div className="glass mb-6 flex items-center justify-between gap-3 p-3 pl-4">
                  <span className="text-sm">
                    👥 Locking in with <b className="text-accent">{plan.room.name}</b>. They'll see your timer, and chat drops to the squad's hourly limit.
                  </span>
                  <button className="btn shrink-0 px-3 py-1.5 text-xs" onClick={() => set({ room: null })}>
                    Go solo
                  </button>
                </div>
              )}
              <div className="mb-4 flex flex-wrap gap-2">
                {DURATIONS.map((m) => (
                  <button key={m} className="chip" aria-pressed={plan.minutes === m} onClick={() => set({ minutes: m })}>
                    {m >= 60 ? `${m / 60}h` : `${m}m`}
                  </button>
                ))}
              </div>
              <div className="glass space-y-4 p-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-muted">Custom</span>
                  <span className="display text-5xl text-accent">
                    {Math.floor(plan.minutes / 60) > 0 && `${Math.floor(plan.minutes / 60)}h `}
                    {plan.minutes % 60 > 0 && `${plan.minutes % 60}m`}
                  </span>
                </div>
                <label className="block">
                  <span className="mb-1 flex justify-between text-xs font-bold tracking-widest text-muted uppercase">
                    <span>Hours</span>
                    <span>{Math.floor(plan.minutes / 60)} / {MAX_HOURS}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_HOURS}
                    step={1}
                    value={Math.floor(plan.minutes / 60)}
                    onChange={(e) => set({ minutes: clampMinutes(+e.target.value * 60 + (plan.minutes % 60)) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between text-xs font-bold tracking-widest text-muted uppercase">
                    <span>Minutes</span>
                    <span>{plan.minutes % 60}</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={55}
                    step={5}
                    value={plan.minutes % 60}
                    disabled={plan.minutes >= MAX_HOURS * 60}
                    onChange={(e) => set({ minutes: clampMinutes(Math.floor(plan.minutes / 60) * 60 + +e.target.value) })}
                    className="w-full accent-[var(--accent)]"
                  />
                </label>
                {plan.minutes > 300 && <p className="text-xs text-muted">Long haul. You can still quit any time, and breaks are on the last step.</p>}
              </div>
            </Step>
          )}

          {step === 1 && <Gatekeepers plan={plan} set={set} />}

          {step === 2 && <WalkInSong plan={plan} set={set} />}

          {step === 3 && (
            <Step title="What do you get after?" sub="Finish the session, unlock the reward. Skip the session, get nothing.">
              <div className="grid gap-3 sm:grid-cols-2">
                {REWARDS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => set({ reward: r.id })}
                    className={`glass p-5 text-left transition hover:bg-surface-2 ${plan.reward === r.id ? 'ring-2 ring-accent' : ''}`}
                    style={plan.reward === r.id ? { boxShadow: '0 0 30px var(--glow)' } : undefined}
                  >
                    <div className="mb-2 text-3xl">{r.icon}</div>
                    <div className="text-lg font-black">{r.title}</div>
                    <div className="text-sm text-muted">{r.body}</div>
                  </button>
                ))}
              </div>
            </Step>
          )}

          {step === 4 && (
            <Step title="Breaks?" sub={`You're going ${plan.minutes} minutes. Want us to offer breaks? You can always say no.`}>
              <div className="mb-6 flex flex-wrap gap-2">
                {[0, 25, 45, 60, 90, 120].filter((n) => n < plan.minutes).map((n) => (
                  <button key={n} className="chip" aria-pressed={plan.breakEvery === n} onClick={() => set({ breakEvery: n })}>
                    {n === 0 ? 'No breaks. Beast mode.' : `Every ${n} min`}
                  </button>
                ))}
              </div>
              {plan.breakEvery > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-sm text-muted">Break length</span>
                  {[5, 10, 15, 30].map((n) => (
                    <button key={n} className="chip" aria-pressed={plan.breakLength === n} onClick={() => set({ breakLength: n })}>
                      {n} min
                    </button>
                  ))}
                </div>
              )}
            </Step>
          )}
        </div>

        <div className="mt-10 flex items-center justify-between gap-3">
          <button className="btn" onClick={() => (step === 0 ? navigate('/') : setStep(step - 1))}>
            ← Back
          </button>
          {isLast ? (
            <StarBorder as="button" color="#ffffff" backgroundColor={accent} textColor="#ffffff" glow={1.4} onClick={() => go()} className="display px-8 py-4 text-xl tracking-wider">
              Enter the zone →
            </StarBorder>
          ) : (
            <button className="btn btn-primary" onClick={() => setStep(step + 1)}>
              Next →
            </button>
          )}
        </div>
      </section>
      {locking && (
        <LockSetup
          calls={callsWanted}
          onDone={(locked) => {
            const next = { ...plan, lockApps: locked }
            setPlan(next)
            setLocking(false)
            const final = next.minutes >= 50 ? next : { ...next, breakEvery: 0 }
            setState({ lastPlan: final })
            navigate('/walkin')
          }}
        />
      )}
    </Shell>
  )
}

function Step({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="display mb-2 text-5xl sm:text-7xl">
        <BlurText key={title} text={title} animateBy="words" delay={70} className="justify-start" />
      </h1>
      <p className="mb-8 text-muted">{sub}</p>
      {children}
    </div>
  )
}

function Gatekeepers({ plan, set }: { plan: SessionPlan; set: (p: Partial<SessionPlan>) => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  function add() {
    if (!name.trim()) return
    set({ callers: [...plan.callers, { id: uid(), name: name.trim(), phone: phone.trim() || undefined }] })
    setName('')
    setPhone('')
  }
  return (
    <Step title="Who can still reach you?" sub="Everyone else hits a wall until you're done. Choose wisely.">
      {isNative && (
        <button
          className="btn btn-primary mb-3 w-full sm:w-auto"
          onClick={async () => {
            try {
              const c = await Lockdown.pickContact()
              if (!plan.callers.some((x) => x.phone === c.number)) set({ callers: [...plan.callers, { id: uid(), name: c.name, phone: c.number }] })
            } catch {
              /* picker cancelled */
            }
          }}
        >
          📇 Pick from contacts
        </button>
      )}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input className="field" placeholder="Name (e.g. Mum)" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input className="field" placeholder={isNative ? 'Phone number' : 'Phone (optional)'} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn btn-primary shrink-0" onClick={add}>
          + Allow
        </button>
      </div>
      <div className="mb-6 flex min-h-12 flex-wrap gap-2">
        {plan.callers.length === 0 && <span className="text-sm text-muted">Nobody yet. Total silence. Respect.</span>}
        {plan.callers.map((c) => (
          <span key={c.id} className="chip flex items-center gap-2" aria-pressed>
            📞 {c.name}
            {isNative && !c.phone && <span title="No number: their calls can't be recognised">⚠️</span>}
            <button aria-label={`Remove ${c.name}`} onClick={() => set({ callers: plan.callers.filter((x) => x.id !== c.id) })} className="opacity-70 hover:opacity-100">
              ✕
            </button>
          </span>
        ))}
      </div>
      {isNative ? (
        <p className="glass p-4 text-xs text-muted">
          Calls from anyone else are rejected and show up as missed calls for later. Needs call screening switched on in{' '}
          <Link to="/phone" className="text-accent underline">
            phone setup
          </Link>
          .
        </p>
      ) : (
        <p className="glass p-4 text-xs text-muted">
          In the browser we keep you in full-screen focus mode and count every time you leave. Real call blocking and app lockdown need the{' '}
          <Link to="/phone" className="text-accent underline">
            Android app
          </Link>
          .
        </p>
      )}
    </Step>
  )
}

function WalkInSong({ plan, set }: { plan: SessionPlan; set: (p: Partial<SessionPlan>) => void }) {
  const [mode, setMode] = useState<'hype' | 'search'>(plan.song?.source === 'audius' ? 'search' : 'hype')
  return (
    <Step title="Your walk-in song" sub="Every champion has entrance music. One song, then you lock in.">
      <div className="mb-4 flex flex-wrap gap-2">
        <button className="chip" aria-pressed={mode === 'hype'} onClick={() => setMode('hype')}>
          🔥 Hype music
        </button>
        <button className="chip" aria-pressed={mode === 'search'} onClick={() => setMode('search')}>
          🔎 Search free music
        </button>
        {plan.song && (
          <button className="chip" onClick={() => set({ song: null })}>
            No song
          </button>
        )}
      </div>
      {plan.song && (
        <p className="mb-4 text-sm">
          Picked: <b className="text-accent">{plan.song.title}</b>
          {plan.song.artist && <span className="text-muted"> · {plan.song.artist}</span>}
        </p>
      )}
      {mode === 'hype' ? (
        <HypePicker
          pickedId={plan.song?.id}
          onPick={(t) => set({ song: { source: t.kind === 'playlist' ? 'ytlist' : 'youtube', id: t.id, title: t.title } })}
        />
      ) : (
        <TrackSearch
          pickedId={plan.song?.id}
          onPick={(t) => set({ song: { source: 'audius', id: t.id, title: t.title, artist: t.artist, artwork: t.artwork } })}
        />
      )}
    </Step>
  )
}

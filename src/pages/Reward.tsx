import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import CountUp from '@/components/bits/CountUp'
import GlitchText from '@/components/bits/GlitchText'
import ShinyText from '@/components/bits/ShinyText'
import HypeRoom from '@/components/HypeRoom'
import Shell from '@/components/Shell'
import TrackSearch from '@/components/TrackSearch'
import { searchManga, type Manga } from '@/lib/api'
import { earnedMinutes, formatClock } from '@/lib/session'
import { useStore, type RewardKind } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

interface RewardState {
  minutes: number
  reward: RewardKind
  escapes: number
}

const LABEL: Record<RewardKind, string> = { manga: '📖 Manga', music: '🎶 Music', hype: '🎬 Hype', freetime: '🕹️ Free time' }

export default function Reward() {
  const loc = useLocation()
  const last = useStore((s) => s.history[0])
  const plan = useStore((s) => s.lastPlan)
  const theme = useStore((s) => s.theme)
  const r: RewardState = (loc.state as RewardState | null) ?? { minutes: last?.minutes ?? 0, reward: plan.reward, escapes: last?.escapes ?? 0 }
  const [kind, setKind] = useState<RewardKind>(r.reward)
  const free = earnedMinutes(r.minutes)
  const accent = ACCENT[theme]

  return (
    <Shell loud>
      <section className="mx-auto max-w-5xl px-4 py-12 text-center sm:px-6">
        <ShinyText text="session complete" className="text-xs font-bold tracking-[0.4em] uppercase" />
        <h1 className="display mt-4 text-[clamp(3rem,12vw,9rem)]">
          <GlitchText mode="rgb" speed={0.6} intensity={0.6} shadowColors={[accent, '#8b5cf6']} className="!font-[inherit]">
            CONQUERED
          </GlitchText>
        </h1>
        <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-3">
          <Big label="min locked in">
            <CountUp to={r.minutes} duration={1.5} />
          </Big>
          <Big label="free min earned">
            <CountUp to={free} duration={1.5} delay={0.3} />
          </Big>
          <Big label="escapes">
            <CountUp to={r.escapes} duration={1} delay={0.6} />
          </Big>
        </div>
        <p className="mt-6 text-lg text-muted">
          {r.escapes === 0 ? 'Zero escapes. That was TheRealYOU. 👑' : r.escapes < 3 ? 'A couple of slips. Still showed up. Next time: zero.' : 'You came back every time. That counts. Now tighten it up.'}
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <FreeTimer minutes={free} />
        <div className="my-6 flex flex-wrap justify-center gap-2">
          {(Object.keys(LABEL) as RewardKind[]).map((k) => (
            <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {LABEL[k]}
            </button>
          ))}
        </div>
        <div className="glass p-5 sm:p-8">
          {kind === 'music' && <TrackSearch seed="lofi" />}
          {kind === 'manga' && <MangaShelf />}
          {kind === 'hype' && <HypeRoom compact />}
          {kind === 'freetime' && <p className="py-10 text-center text-xl font-semibold">Go do whatever you want. Phone's yours. You earned every second. 😎</p>}
        </div>
        <div className="mt-10 flex justify-center gap-3">
          <Link to="/setup" className="btn btn-primary">
            🔒 Lock in again
          </Link>
          <Link to="/" className="btn">
            Home
          </Link>
        </div>
      </section>
    </Shell>
  )
}

function Big({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass p-4">
      <div className="display text-4xl text-accent sm:text-6xl">{children}</div>
      <div className="mt-1 text-[10px] font-bold tracking-widest text-muted uppercase">{label}</div>
    </div>
  )
}

function FreeTimer({ minutes }: { minutes: number }) {
  const [until, setUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!until) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [until])
  const left = until ? Math.max(0, until - now) : minutes * 60_000
  return (
    <div className="glass mx-auto flex max-w-md items-center justify-between gap-4 p-4">
      <div className="text-left">
        <div className="text-[10px] font-bold tracking-widest text-muted uppercase">{until ? (left > 0 ? 'free time left' : 'time’s up — lock in again?') : 'your free time'}</div>
        <div className="display text-4xl tabular-nums text-accent-3">{formatClock(left)}</div>
      </div>
      {!until && (
        <button className="btn btn-primary" onClick={() => (setUntil(Date.now() + minutes * 60_000), setNow(Date.now()))}>
          Start
        </button>
      )}
    </div>
  )
}

const SHELF = ['One Piece', 'Jujutsu Kaisen', 'Chainsaw Man', 'Spy x Family', 'Blue Lock', 'Haikyuu!!', 'Frieren', 'Solo Leveling']

function MangaShelf() {
  const [q, setQ] = useState('')
  const [list, setList] = useState<Manga[]>([])
  const [status, setStatus] = useState<'loading' | 'idle' | 'error'>('loading')
  useEffect(() => {
    const ctl = new AbortController()
    const t = setTimeout(() => {
      setStatus('loading')
      searchManga(q.trim(), ctl.signal)
        .then((m) => (setList(m), setStatus('idle')))
        .catch((e) => e.name !== 'AbortError' && setStatus('error'))
    }, 350)
    return () => (clearTimeout(t), ctl.abort())
  }, [q])
  return (
    <div className="space-y-4 text-left">
      <input className="field" placeholder="Search manga… (empty = most popular)" value={q} onChange={(e) => setQ(e.target.value)} />
      {status === 'error' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(q.trim() ? [q.trim()] : SHELF).map((t, i) => (
            <a key={t} href={`https://mangadex.org/search?q=${encodeURIComponent(t)}`} target="_blank" rel="noreferrer" className="glass group grid aspect-[2/3] place-items-center p-4 text-center" style={{ background: `linear-gradient(160deg, var(--surface-2), ${i % 2 ? 'var(--accent-2)' : 'var(--accent)'}33)` }}>
              <span className="display text-2xl leading-tight group-hover:text-accent">{t}</span>
            </a>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {status === 'error' ? null : status === 'loading' && list.length === 0
          ? Array.from({ length: 8 }, (_, i) => <div key={i} className="glass aspect-[2/3] animate-pulse" />)
          : list.map((m) => (
              <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className="group block">
                <div className="glass aspect-[2/3] overflow-hidden">
                  {m.cover && <img src={m.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />}
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-semibold group-hover:text-accent">{m.title}</p>
              </a>
            ))}
      </div>
      <p className="text-[11px] text-muted">Manga from MangaDex. Opens in a new tab.</p>
    </div>
  )
}

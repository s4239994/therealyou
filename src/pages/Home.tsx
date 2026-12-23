import { Link, useNavigate } from 'react-router-dom'
import CountUp from '@/components/bits/CountUp'
import GlitchText from '@/components/bits/GlitchText'
import Magnet from '@/components/bits/Magnet'
import RotatingText from '@/components/bits/RotatingText'
import ShinyText from '@/components/bits/ShinyText'
import StarBorder from '@/components/bits/StarBorder'
import Shell from '@/components/Shell'
import { HERO_ROTATE } from '@/lib/lines'
import { streakDays } from '@/lib/session'
import { useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

const FEATURES: { icon: string; title: string; body: string; to?: string }[] = [
  { icon: '🔒', title: 'Phone goes dark', body: 'Set the timer. Every other app gets shut out until you’re done. (Android app)', to: '/phone' },
  { icon: '📞', title: 'Gatekeepers only', body: 'Pick who can still reach you. Mum gets through. The group chat doesn’t.', to: '/phone' },
  { icon: '🎧', title: 'Walk-in song', body: 'One track of your choice before you start. Your entrance music.' },
  { icon: '🏆', title: 'Earned rewards', body: 'Finish and unlock what you love: manga, music, hype edits or free time.' },
  { icon: '⚡', title: 'Hype Room', body: 'Fading? Hit the button. Cinematic hype that drags you back in.' },
  { icon: '👥', title: 'Lock in together', body: 'Study with friends or people from your uni. A few texts an hour while you grind, unlimited after.', to: '/squad' },
]

export default function Home() {
  const navigate = useNavigate()
  const history = useStore((s) => s.history)
  const active = useStore((s) => s.active)
  const theme = useStore((s) => s.theme)
  const totalMin = history.reduce((n, h) => n + h.minutes, 0)
  const streak = streakDays(history)
  const accent = ACCENT[theme]

  return (
    <Shell loud>
      <section className="mx-auto flex min-h-[88dvh] max-w-6xl flex-col items-center justify-center px-4 text-center sm:px-6">
        <ShinyText text="phone down. head up." className="mb-6 text-xs font-bold tracking-[0.4em] uppercase" speed={3} />

        <h1 className="display text-[clamp(3.6rem,15vw,12rem)]">
          <GlitchText speed={0.6} intensity={0.6} mode="rgb" shadowColors={[accent, theme === 'kawaii' ? '#a78bfa' : '#8b5cf6']} className="!font-[inherit]">
            THE REAL YOU
          </GlitchText>
        </h1>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 text-[clamp(1.3rem,4vw,2.4rem)] font-black">
          <span className="text-muted">The real you</span>
          <RotatingText
            texts={HERO_ROTATE}
            mainClassName="overflow-hidden rounded-xl bg-accent px-3 py-0.5 text-white"
            rotationInterval={2200}
            staggerDuration={0.02}
            effect="slide"
          />
        </div>

        <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row">
          <Magnet padding={80} magnetStrength={3}>
            <StarBorder
              as="button"
              color="#ffffff" backgroundColor={accent} textColor="#ffffff" glow={1.4}
              duration={4}
              onClick={() => navigate(active ? '/session' : '/setup')}
              className="display px-10 py-5 text-2xl tracking-wider"
            >
              {active ? 'Back to session' : 'Lock in now'}
            </StarBorder>
          </Magnet>
          <Link to="/hype" className="btn">
            ⚡ I need hype first
          </Link>
        </div>

        {history.length > 0 && (
          <div className="mt-14 grid grid-cols-3 gap-3 sm:gap-6">
            <Stat label="minutes locked">
              <CountUp to={totalMin} duration={1.6} separator="," />
            </Stat>
            <Stat label="sessions">
              <CountUp to={history.length} duration={1.2} />
            </Stat>
            <Stat label="day streak">
              <CountUp to={streak} duration={1.2} suffix={streak > 0 ? '🔥' : ''} />
            </Stat>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <h2 className="display mb-8 text-center text-4xl sm:text-6xl">
          How you <span className="text-accent glow-text">lock in</span>
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass relative p-6 transition hover:-translate-y-1 hover:bg-surface-2">
              {f.to && <Link to={f.to} className="absolute inset-0" aria-label={f.title} />}
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-1 text-lg font-black">{f.title}</h3>
              <p className="text-sm text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </Shell>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass px-4 py-3 sm:px-8 sm:py-5">
      <div className="display text-3xl text-accent sm:text-5xl">{children}</div>
      <div className="mt-1 text-[10px] font-bold tracking-widest text-muted uppercase sm:text-xs">{label}</div>
    </div>
  )
}

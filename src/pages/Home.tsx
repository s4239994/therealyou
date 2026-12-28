import { useEffect, useState } from 'react'
import { Flame, Lock, PhoneOff, Trophy, Users, Music } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import CircularText from '@/components/bits/CircularText'
import CountUp from '@/components/bits/CountUp'
import Orb from '@/components/bits/Orb'
import RotatingText from '@/components/bits/RotatingText'
import ScrollVelocity from '@/components/bits/ScrollVelocity'
import ShinyText from '@/components/bits/ShinyText'
import SpotlightCard from '@/components/bits/SpotlightCard'
import TextPressure from '@/components/bits/TextPressure'
import Shell from '@/components/Shell'
import { HERO_ROTATE } from '@/lib/lines'
import { streakDays } from '@/lib/session'
import { useStore } from '@/lib/store'
import { ACCENT, BG, ORB } from '@/lib/theme'

const FEATURES = [
  { icon: PhoneOff, title: 'Phone goes dark', body: 'Every other app locks until the timer ends.', to: '/phone' },
  { icon: Lock, title: 'Gatekeepers only', body: 'Mum gets through. The group chat doesn’t.', to: '/setup' },
  { icon: Music, title: 'Walk-in song', body: 'Your entrance music before every session.', to: '/setup' },
  { icon: Flame, title: 'Hype on demand', body: 'Phonk, speeches, songs in 10 languages.', to: '/hype' },
  { icon: Trophy, title: 'Earn your reward', body: 'Manga, music or free time. Quit and you get nothing.', to: '/setup' },
  { icon: Users, title: 'Lock in together', body: 'Study with your uni. Few texts while you grind.', to: '/squad' },
]

function useOrbSize() {
  // Fit phones (width) and short laptop screens (height) alike.
  const calc = () => Math.round(Math.min(window.innerWidth * 0.82, window.innerHeight * 0.5, 440))
  const [size, setSize] = useState(calc)
  useEffect(() => {
    const on = () => setSize(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

export default function Home() {
  const navigate = useNavigate()
  const history = useStore((s) => s.history)
  const active = useStore((s) => s.active)
  const theme = useStore((s) => s.theme)
  const size = useOrbSize()
  const totalMin = history.reduce((n, h) => n + h.minutes, 0)
  const streak = streakDays(history)
  const go = () => navigate(active ? '/session' : '/setup')
  const ink = theme === 'kawaii' ? '#4a2440' : '#f4f1f6'

  return (
    <Shell loud>
      {/* ── hero: the orb is the button ── */}
      <section className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-6 text-center sm:px-6">
        <ShinyText text="phone down · head up" className="mb-2 text-[11px] font-bold tracking-[0.5em] uppercase" speed={3} />

        <div className="h-[clamp(64px,15vw,150px)] w-full max-w-5xl">
          <TextPressure text="THE REAL YOU" textColor={ink} minFontSize={44} weight width italic={false} idle="wave" idleSpeed={0.6} />
        </div>

        <button onClick={go} aria-label={active ? 'Back to your session' : 'Lock in now'} className="group relative mt-2 grid place-items-center" style={{ width: size, height: size }}>
          <div className="orb-mask absolute inset-[4%]">
            <Orb colors={ORB[theme]} backgroundColor={BG[theme]} glow={1.4} hoverIntensity={1.4} speed={0.8} />
          </div>
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <CircularText
              text={active ? 'BACK TO IT ✦ ' : 'TAP TO LOCK IN ✦ '}
              repeat={active ? 5 : 4}
              size={Math.round(size * 0.96)}
              fontSize={Math.max(12, size / 24)}
              fontWeight={900}
              letterSpacing={1}
              spinDuration={28}
              color={ink}
              onHover="speedUp"
            />
          </div>
          <span className="display pointer-events-none relative text-[clamp(2.2rem,9vw,3.8rem)] text-white drop-shadow-[0_4px_30px_rgba(0,0,0,.6)] transition group-hover:scale-110 group-active:scale-95">
            {active ? 'Resume' : 'Lock in'}
          </span>
        </button>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 text-[clamp(1.1rem,4vw,1.8rem)] font-black">
          <span className="text-muted">The real you</span>
          <RotatingText
            texts={HERO_ROTATE}
            mainClassName="overflow-hidden rounded-xl bg-accent px-3 py-0.5 text-white"
            rotationInterval={2200}
            staggerDuration={0.02}
            effect="slide"
          />
        </div>

        {history.length > 0 && (
          <div className="mt-10 grid w-full max-w-xl grid-cols-3 gap-3">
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

      {/* ── marquee ── */}
      <div className="overflow-x-clip py-6">
      <div className="my-10 -rotate-2 border-y border-line bg-surface py-4 backdrop-blur-md">
        <ScrollVelocity
          texts={['PHONE DOWN ✦ HEAD UP ✦ NO EXCUSES ✦', 'LOCK IN ✦ STAY IN THE ROOM ✦ BECOME HER ✦ BECOME HIM ✦']}
          velocity={60}
          className="display"
          fontSize="clamp(2rem, 6vw, 4.5rem)"
          color={ACCENT[theme]}
          outlineAlternate
          fadeEdges
          parallaxClassName="py-1.5"
        />
      </div>
      </div>

      {/* ── features ── */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="display mb-8 text-center text-[clamp(2.4rem,7vw,4.5rem)]">
          How you <span className="text-accent glow-text">lock in</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.title} to={f.to} className="block">
              <SpotlightCard spotlightColor={`${ACCENT[theme]}55`} theme={theme === 'kawaii' ? 'light' : 'dark'} className="h-full rounded-[var(--radius)] p-6">
                <f.icon className="mb-4 text-accent" size={28} strokeWidth={2.2} />
                <h3 className="display mb-1 text-2xl">{f.title}</h3>
                <p className="text-sm text-muted">{f.body}</p>
              </SpotlightCard>
            </Link>
          ))}
        </div>
      </section>

      {/* ── closer ── */}
      <section className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="display text-[clamp(2.4rem,8vw,5rem)] leading-[0.95]">
          Nobody is coming
          <br />
          to <span className="text-accent glow-text">save you.</span>
        </p>
        <p className="mt-4 text-muted">Good thing you showed up.</p>
        <button onClick={go} className="btn btn-primary mt-8 px-8 py-4 text-lg">
          {active ? 'Back to your session' : 'Lock in now'} →
        </button>
      </section>
    </Shell>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass px-3 py-3 sm:px-6 sm:py-4">
      <div className="display text-3xl text-accent sm:text-5xl">{children}</div>
      <div className="mt-1 text-[10px] font-bold tracking-widest text-muted uppercase">{label}</div>
    </div>
  )
}

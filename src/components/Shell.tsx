import type { ReactNode } from 'react'
import { Flame, Home, Lock, Smartphone, Users } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import ClickSpark from '@/components/bits/ClickSpark'
import Dock from '@/components/bits/Dock'
import Backdrop from '@/components/Backdrop'
import { isNative } from '@/lib/native'
import { setState, useStore, type ThemeName } from '@/lib/store'
import { ACCENT, useThemeAttr } from '@/lib/theme'

const THEMES: { id: ThemeName; label: string; dot: string }[] = [
  { id: 'aura', label: 'Aura', dot: '#ff2e63' },
  { id: 'ocean', label: 'Midnight', dot: '#5cc8ff' },
  { id: 'kawaii', label: 'Kawaii', dot: '#ff6fae' },
]

export function ThemePicker() {
  const theme = useStore((s) => s.theme)
  return (
    <div className="glass flex items-center gap-1 p-1" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          role="radio"
          aria-checked={theme === t.id}
          aria-label={t.label}
          onClick={() => setState({ theme: t.id })}
          className={`grid h-7 w-7 place-items-center rounded-full transition ${theme === t.id ? 'bg-surface-2' : 'opacity-60 hover:opacity-100'}`}
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.dot, boxShadow: `0 0 10px ${t.dot}` }} />
        </button>
      ))}
    </div>
  )
}

/** App-style bottom dock. Magnifies on hover, lights up the current page. */
function NavDock() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const theme = useStore((s) => s.theme)
  const active = useStore((s) => s.active)
  const at = (p: string) => (p === '/' ? pathname === '/' : pathname.startsWith(p))
  const items = [
    { icon: <Home size={22} />, label: 'Home', onClick: () => navigate('/'), active: at('/') },
    { icon: <Lock size={22} />, label: active ? 'Session' : 'Lock in', onClick: () => navigate(active ? '/session' : '/setup'), active: at('/setup') || at('/session') },
    { icon: <Flame size={22} />, label: 'Hype', onClick: () => navigate('/hype'), active: at('/hype') },
    { icon: <Users size={22} />, label: 'Squad', onClick: () => navigate('/squad'), active: at('/squad') },
    ...(isNative ? [{ icon: <Smartphone size={22} />, label: 'Phone', onClick: () => navigate('/phone'), active: at('/phone') }] : []),
  ]
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-28">
      <Dock
        items={items}
        theme={theme === 'kawaii' ? 'light' : 'dark'}
        accentColor={ACCENT[theme]}
        baseItemSize={46}
        magnification={64}
        panelHeight={62}
        className="pointer-events-auto"
      />
    </div>
  )
}

/** Page frame: stage lighting, top bar, dock, click sparks. `bare` hides the chrome (walk-in, session). */
export default function Shell({ children, bare = false, loud = false }: { children: ReactNode; bare?: boolean; loud?: boolean }) {
  const theme = useThemeAttr()
  return (
    <ClickSpark sparkColor={[ACCENT[theme], '#ffffff']} sparkCount={10} sparkRadius={24} shape={theme === 'kawaii' ? 'star' : 'streak'}>
      <div className="relative min-h-dvh">
        <Backdrop intensity={loud ? 'loud' : 'calm'} />
        {!bare && (
          <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
            <NavLink to="/" className="display text-xl tracking-wide sm:text-2xl">
              TheReal<span className="text-accent glow-text">YOU</span>
            </NavLink>
            <ThemePicker />
          </header>
        )}
        <main className={`relative z-10 ${bare ? '' : 'pb-32'}`}>{children}</main>
        {!bare && <NavDock />}
      </div>
    </ClickSpark>
  )
}

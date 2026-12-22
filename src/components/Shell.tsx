import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import ClickSpark from '@/components/bits/ClickSpark'
import Backdrop from '@/components/Backdrop'
import { setState, useStore, type ThemeName } from '@/lib/store'
import { useThemeAttr } from '@/lib/theme'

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
          onClick={() => setState({ theme: t.id })}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${theme === t.id ? 'bg-surface-2 text-text' : 'text-muted hover:text-text'}`}
        >
          <span className="h-2 w-2 rounded-full" style={{ background: t.dot, boxShadow: `0 0 8px ${t.dot}` }} />
          <span className="hidden sm:inline">{t.label}</span>
        </button>
      ))}
    </div>
  )
}

const link = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-surface-2 text-text' : 'text-muted hover:text-text'}`

/** Page frame: background, top bar, click sparks. `bare` hides the nav (used during a session). */
export default function Shell({ children, bare = false, loud = false, lightning = false }: { children: ReactNode; bare?: boolean; loud?: boolean; lightning?: boolean }) {
  const theme = useThemeAttr()
  const active = useStore((s) => s.active)
  return (
    <ClickSpark sparkColor={theme === 'kawaii' ? ['#ff6fae', '#a78bfa'] : theme === 'ocean' ? ['#5cc8ff', '#fff'] : ['#ff2e63', '#ffb547']} sparkCount={10} sparkRadius={22} shape={theme === 'kawaii' ? 'star' : 'streak'}>
      <div className="grain relative min-h-dvh">
        <Backdrop intensity={loud ? 'loud' : 'calm'} lightning={lightning} />
        {!bare && (
          <header className="relative z-20 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:flex-nowrap sm:px-6">
            <NavLink to="/" className="display text-xl tracking-wide sm:text-2xl">
              TheReal<span className="text-accent glow-text">YOU</span>
            </NavLink>
            <nav className="order-3 flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto">
              <NavLink to={active ? '/session' : '/setup'} className={link}>
                {active ? 'Session' : 'Lock in'}
              </NavLink>
              <NavLink to="/hype" className={link}>
                Hype
              </NavLink>
              <NavLink to="/squad" className={link}>
                Squad
              </NavLink>
            </nav>
            <ThemePicker />
          </header>
        )}
        <main className="relative z-10">{children}</main>
      </div>
    </ClickSpark>
  )
}

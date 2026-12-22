import { useEffect, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import ClickSpark from '@/components/bits/ClickSpark'
import Backdrop from '@/components/Backdrop'
import { setState, useStore, type ThemeName } from '@/lib/store'

const THEMES: { id: ThemeName; label: string; dot: string }[] = [
  { id: 'aura', label: 'Aura', dot: '#ff2e63' },
  { id: 'ocean', label: 'Midnight', dot: '#5cc8ff' },
  { id: 'kawaii', label: 'Kawaii', dot: '#ff6fae' },
]

export function useThemeAttr() {
  const theme = useStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'kawaii' ? '#fff5fa' : theme === 'ocean' ? '#030b17' : '#050507')
  }, [theme])
  return theme
}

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
  `rounded-full px-3 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-surface-2 text-text' : 'text-muted hover:text-text'}`

/** Page frame: background, top bar, click sparks. `bare` hides the nav (used during a session). */
export default function Shell({ children, bare = false, loud = false, lightning = false }: { children: ReactNode; bare?: boolean; loud?: boolean; lightning?: boolean }) {
  const theme = useThemeAttr()
  const active = useStore((s) => s.active)
  return (
    <ClickSpark sparkColor={theme === 'kawaii' ? ['#ff6fae', '#a78bfa'] : theme === 'ocean' ? ['#5cc8ff', '#fff'] : ['#ff2e63', '#ffb547']} sparkCount={10} sparkRadius={22} shape={theme === 'kawaii' ? 'star' : 'streak'}>
      <div className="grain relative min-h-dvh">
        <Backdrop intensity={loud ? 'loud' : 'calm'} lightning={lightning} />
        {!bare && (
          <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
            <NavLink to="/" className="display text-xl tracking-wide sm:text-2xl">
              TheReal<span className="text-accent glow-text">YOU</span>
            </NavLink>
            <nav className="flex items-center gap-1">
              <NavLink to={active ? '/session' : '/setup'} className={link}>
                {active ? 'Session' : 'Lock in'}
              </NavLink>
              <NavLink to="/hype" className={link}>
                Hype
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

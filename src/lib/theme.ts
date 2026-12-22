import { useEffect } from 'react'
import { useStore, type ThemeName } from './store'

export const ACCENT: Record<ThemeName, string> = { aura: '#ff2e63', ocean: '#5cc8ff', kawaii: '#ff6fae' }
export const ACCENT_2: Record<ThemeName, string> = { aura: '#8b5cf6', ocean: '#2f6bff', kawaii: '#a78bfa' }

export function useAccent() {
  const theme = useStore((s) => s.theme)
  return { theme, accent: ACCENT[theme], accent2: ACCENT_2[theme] }
}

/** Mirror the chosen theme onto <html> and the browser theme-color. */
export function useThemeAttr() {
  const theme = useStore((s) => s.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector('meta[name="theme-color"]')
    meta?.setAttribute('content', theme === 'kawaii' ? '#fff5fa' : theme === 'ocean' ? '#030b17' : '#050507')
  }, [theme])
  return theme
}

import Aurora from '@/components/bits/Aurora'
import Lightning from '@/components/bits/Lightning'
import Particles from '@/components/bits/Particles'
import { useStore, type ThemeName } from '@/lib/store'

const AURORA: Record<ThemeName, string[]> = {
  aura: ['#3b0a1e', '#ff2e63', '#5b21b6'],
  ocean: ['#032b52', '#5cc8ff', '#1e3a8a'],
  kawaii: ['#ffc6e0', '#c4b5fd', '#a7f3d0'],
}
const DOTS: Record<ThemeName, string[]> = {
  aura: ['#ff2e63', '#ffffff', '#8b5cf6'],
  ocean: ['#b8f2ff', '#5cc8ff', '#ffffff'],
  kawaii: ['#ff6fae', '#a78bfa', '#6ee7c8'],
}

/** Fixed, full-screen animated background that follows the active theme. */
export default function Backdrop({ intensity = 'calm', lightning = false }: { intensity?: 'calm' | 'loud'; lightning?: boolean }) {
  const theme = useStore((s) => s.theme)
  const loud = intensity === 'loud'
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div className="absolute inset-x-0 top-0 h-[70vh]" style={{ opacity: theme === 'kawaii' ? 0.8 : loud ? 0.9 : 0.55 }}>
        <Aurora colorStops={AURORA[theme]} amplitude={loud ? 1.3 : 0.9} blend={0.6} speed={loud ? 1.2 : 0.6} lightMode={theme === 'kawaii'} />
      </div>
      {lightning && theme !== 'kawaii' && (
        <div className="absolute inset-0 opacity-70 mix-blend-screen">
          <Lightning color={theme === 'ocean' ? '#5cc8ff' : '#ff2e63'} bolts={2} intensity={1.1} speed={0.8} />
        </div>
      )}
      <div className="absolute inset-0">
        <Particles
          particleColors={DOTS[theme]}
          particleCount={loud ? 260 : 160}
          particleSpread={10}
          speed={loud ? 0.18 : 0.08}
          particleBaseSize={theme === 'kawaii' ? 140 : 90}
          alphaParticles
          disableRotation={false}
          lightMode={theme === 'kawaii'}
        />
      </div>
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 30%, var(--bg) 95%)' }}
      />
    </div>
  )
}

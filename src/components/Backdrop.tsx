import LightRays from '@/components/bits/LightRays'
import Noise from '@/components/bits/Noise'
import { useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

/**
 * The stage: a single beam of light from above, film grain, and a deep vignette.
 * Simple on purpose, so the orb and the type do the talking.
 */
export default function Backdrop({ intensity = 'calm' }: { intensity?: 'calm' | 'loud' }) {
  const theme = useStore((s) => s.theme)
  const loud = intensity === 'loud'
  const light = theme === 'kawaii'
  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div className="absolute inset-0" style={{ opacity: light ? 0.55 : loud ? 0.95 : 0.6 }}>
        <LightRays
          raysOrigin="top-center"
          raysColor={ACCENT[theme]}
          raysSpeed={loud ? 1.1 : 0.6}
          lightSpread={loud ? 1.1 : 0.8}
          rayLength={loud ? 2.4 : 1.6}
          pulsating={loud}
          fadeDistance={1}
          saturation={1}
          followMouse
          mouseInfluence={0.08}
          noiseAmount={0.05}
          distortion={0.04}
          lightMode={light}
        />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background: light
            ? 'radial-gradient(120% 80% at 50% 0%, transparent 40%, var(--bg) 100%)'
            : 'radial-gradient(120% 90% at 50% 0%, transparent 30%, var(--bg) 85%), linear-gradient(to bottom, transparent 60%, var(--bg))',
        }}
      />
      {!light && <Noise opacity={0.06} fps={18} />}
    </div>
  )
}

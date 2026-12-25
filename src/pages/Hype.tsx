import BlurText from '@/components/bits/BlurText'
import GradientText from '@/components/bits/GradientText'
import HypeRoom from '@/components/HypeRoom'
import Shell from '@/components/Shell'
import { useStore } from '@/lib/store'
import { ACCENT, ACCENT_2 } from '@/lib/theme'

export default function Hype() {
  const theme = useStore((s) => s.theme)
  return (
    <Shell loud>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="mb-3 text-xs font-bold tracking-[0.4em] text-muted uppercase">the hype room</p>
        <h1 className="display mb-4 text-[clamp(3rem,11vw,7.5rem)]">
          <BlurText text="Remember who" animateBy="words" delay={90} className="justify-start" />
          <GradientText colors={[ACCENT[theme], ACCENT_2[theme], '#ffffff', ACCENT[theme]]} animationSpeed={6} className="!mx-0">
            you are.
          </GradientText>
        </h1>
        <p className="mb-10 max-w-xl text-muted">Aura-farming phonk, speeches and motivational songs in 10 languages. Music keeps playing while you study.</p>
        <HypeRoom />
      </section>
    </Shell>
  )
}

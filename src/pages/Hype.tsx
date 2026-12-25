import DecryptedText from '@/components/bits/DecryptedText'
import HypeRoom from '@/components/HypeRoom'
import Shell from '@/components/Shell'

export default function Hype() {
  return (
    <Shell loud>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <p className="mb-3 text-xs font-bold tracking-[0.4em] text-muted uppercase">the hype room</p>
        <h1 className="display mb-4 text-[clamp(3rem,10vw,7rem)]">
          <DecryptedText text="Remember who" animateOn="view" sequential speed={40} />
          <br />
          <span className="text-accent glow-text">
            <DecryptedText text="you are." animateOn="view" sequential speed={60} />
          </span>
        </h1>
        <p className="mb-10 max-w-xl text-muted">Reel songs, aura-farming phonk, speeches and motivational songs in 10 languages. Music keeps playing while you study.</p>
        <HypeRoom />
      </section>
    </Shell>
  )
}

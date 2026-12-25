import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import DecryptedText from '@/components/bits/DecryptedText'
import StarBorder from '@/components/bits/StarBorder'
import Shell from '@/components/Shell'
import { streamUrl } from '@/lib/api'
import { embedSrc, stopPlayer } from '@/lib/player'
import { startSession } from '@/lib/session'
import { setState, useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

export default function WalkIn() {
  const navigate = useNavigate()
  const plan = useStore((s) => s.lastPlan)
  const active = useStore((s) => s.active)
  const theme = useStore((s) => s.theme)
  const [blocked, setBlocked] = useState(false)
  const [count, setCount] = useState<number | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const song = plan.song
  const accent = ACCENT[theme]

  // Your entrance song gets the stage: pause any hype music already playing.
  useEffect(() => {
    if (song) stopPlayer()
  }, [song])

  useEffect(() => {
    if (song?.source !== 'audius') return
    const a = new Audio(streamUrl(song.id))
    audio.current = a
    a.play().catch(() => setBlocked(true))
    a.onended = () => setCount((c) => c ?? 3)
    return () => a.pause()
  }, [song])

  useEffect(() => {
    if (count === null) return
    if (count === 0) {
      setState({ active: startSession(plan) })
      document.documentElement.requestFullscreen?.().catch(() => {})
      navigate('/session', { replace: true })
      return
    }
    const t = setTimeout(() => setCount(count - 1), 900)
    return () => clearTimeout(t)
  }, [count, plan, navigate])

  if (active) return <Navigate to="/session" replace />

  const yt = song && song.source !== 'audius' ? { src: embedSrc({ kind: song.source === 'ytlist' ? 'playlist' : 'video', id: song.id, title: song.title }) } : null

  return (
    <Shell bare loud lightning>
      <section className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 text-center">
        {count !== null ? (
          <p key={count} className="display slam glow-text text-[clamp(8rem,35vw,22rem)] text-accent">
            {count || ''}
          </p>
        ) : (
          <>
            {song?.source === 'audius' && song.artwork && (
              <div className="pulse-ring rounded-full">
                <img src={song.artwork} alt="" className="h-36 w-36 animate-[spin_8s_linear_infinite] rounded-full border-4 border-accent object-cover sm:h-48 sm:w-48" />
              </div>
            )}
            {yt && <iframe src={yt.src} title="Walk-in song" className="aspect-video w-full max-w-xl rounded-2xl" allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" />}

            <div>
              <p className="mb-3 text-xs font-bold tracking-[0.4em] text-muted uppercase">{song ? `now playing · ${song.title}` : 'no song. pure silence.'}</p>
              <h1 className="display glow-text text-[clamp(2.6rem,9vw,7rem)]">
                <DecryptedText text="The real you" animateOn="view" sequential speed={60} revealDirection="center" />
                <br />
                <span className="text-accent">
                  <DecryptedText text="has arrived" animateOn="view" sequential speed={70} />
                </span>
              </h1>
              {plan.subject && <p className="mt-4 text-lg text-muted">Mission: <b className="text-text">{plan.subject}</b> · {plan.minutes} min</p>}
            </div>

            {blocked && (
              <button className="btn" onClick={() => audio.current?.play().then(() => setBlocked(false))}>
                🔊 Tap to play your song
              </button>
            )}

            <StarBorder as="button" color="#ffffff" backgroundColor={accent} textColor="#ffffff" glow={1.4} duration={3} onClick={() => setCount(3)} className="display px-12 py-5 text-3xl tracking-widest">
              Lock in
            </StarBorder>
            <button className="text-sm text-muted hover:text-text" onClick={() => navigate('/setup')}>
              ← change plan
            </button>
          </>
        )}
      </section>
    </Shell>
  )
}

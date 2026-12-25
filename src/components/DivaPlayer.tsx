import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Lightning from '@/components/bits/Lightning'
import { searchTracks, streamUrl } from '@/lib/api'
import { impact, unlockAudio } from '@/lib/sfx'
import type { Song } from '@/lib/store'
import { ACCENT } from '@/lib/theme'
import { useStore } from '@/lib/store'

const BEAT = 1700

let cachedTrack: string | null = null

/** One epic instrumental from Audius, looked up once per visit. */
async function defaultTrack(): Promise<string | null> {
  if (cachedTrack) return cachedTrack
  for (const q of ['epic cinematic motivation', 'epic orchestral', 'motivational instrumental']) {
    try {
      const tracks = await searchTracks(q)
      const pick = tracks.find((t) => t.duration >= 60) ?? tracks[0]
      if (pick) return (cachedTrack = pick.id)
    } catch {
      /* try the next query */
    }
  }
  return null
}

/** Full-screen cinematic hype: each line slams in on a beat over lightning, with an optional track. */
export default function DivaPlayer({ lines, song, onClose }: { lines: string[]; song?: Song | null; onClose: () => void }) {
  const [i, setI] = useState(0)
  const theme = useStore((s) => s.theme)
  const audio = useRef<HTMLAudioElement | null>(null)
  const [muted, setMuted] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const done = i >= lines.length

  // Backing track: your walk-in song if it's from Audius, otherwise an epic track found on Audius.
  useEffect(() => {
    let cancelled = false
    let a: HTMLAudioElement | null = null
    ;(async () => {
      let id = song?.source === 'audius' ? song.id : null
      if (!id) id = await defaultTrack()
      if (!id || cancelled) return
      a = new Audio(streamUrl(id))
      a.volume = 0.6
      audio.current = a
      a.play().catch(() => setBlocked(true))
    })()
    return () => {
      cancelled = true
      a?.pause()
    }
  }, [song])

  useEffect(() => {
    if (audio.current) audio.current.muted = muted
  }, [muted])

  useEffect(() => {
    if (done) return
    // Every line lands with a hit; the last one hits hardest.
    if (!muted) impact(i === lines.length - 1 ? 1.4 : i === 0 ? 0.8 : 1)
    const t = setTimeout(() => setI((n) => n + 1), i === lines.length - 1 ? BEAT * 1.6 : BEAT)
    return () => clearTimeout(t)
  }, [i, done, lines.length, muted])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const color = ACCENT[theme]

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-black text-white" role="dialog" aria-label="Hype">
      <div className="absolute inset-0 opacity-80">
        <Lightning color={color} bolts={3} intensity={1.3} speed={1} />
      </div>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 20%, #000 85%)' }} />
      <div className="relative z-10 px-6 text-center">
        {!done ? (
          <p key={i} className="display slam glow-text text-[clamp(2.8rem,11vw,9rem)]" style={{ ['--glow' as string]: color }}>
            {lines[i]}
          </p>
        ) : (
          <div className="slam space-y-6">
            <p className="display glow-text text-[clamp(2.4rem,9vw,7rem)]" style={{ ['--glow' as string]: color }}>
              Now go.
            </p>
            <button className="btn btn-primary text-lg" onClick={onClose}>
              I'm locked in
            </button>
          </div>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center gap-2">
        {lines.map((_, n) => (
          <span key={n} className="h-1 w-8 rounded-full transition-all" style={{ background: n < i ? color : 'rgba(255,255,255,.2)' }} />
        ))}
      </div>
      <button
        onClick={() => {
          unlockAudio()
          if (blocked && audio.current) audio.current.play().then(() => setBlocked(false)).catch(() => {})
          else setMuted((m) => !m)
        }}
        className="absolute left-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20"
      >
        {blocked ? '🔊 Tap for sound' : muted ? '🔇 Sound off' : '🔊 Sound on'}
      </button>
      <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20">
        Close ✕
      </button>
    </div>,
    document.body,
  )
}

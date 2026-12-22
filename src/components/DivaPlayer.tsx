import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Lightning from '@/components/bits/Lightning'
import { streamUrl } from '@/lib/api'
import type { Song } from '@/lib/store'
import { ACCENT } from '@/lib/theme'
import { useStore } from '@/lib/store'

const BEAT = 1700

/** Full-screen cinematic hype: each line slams in on a beat over lightning, with an optional track. */
export default function DivaPlayer({ lines, song, onClose }: { lines: string[]; song?: Song | null; onClose: () => void }) {
  const [i, setI] = useState(0)
  const theme = useStore((s) => s.theme)
  const audio = useRef<HTMLAudioElement | null>(null)
  const done = i >= lines.length

  useEffect(() => {
    if (song?.source !== 'audius') return
    const a = new Audio(streamUrl(song.id))
    a.volume = 0.85
    a.play().catch(() => {})
    audio.current = a
    return () => a.pause()
  }, [song])

  useEffect(() => {
    if (done) return
    const t = setTimeout(() => setI((n) => n + 1), i === lines.length - 1 ? BEAT * 1.6 : BEAT)
    return () => clearTimeout(t)
  }, [i, done, lines.length])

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
      <button onClick={onClose} className="absolute right-4 top-4 z-10 rounded-full bg-white/10 px-3 py-1.5 text-sm hover:bg-white/20">
        Close ✕
      </button>
    </div>,
    document.body,
  )
}

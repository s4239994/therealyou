import { useEffect, useRef, useState } from 'react'
import { searchTracks, streamUrl, trendingTracks, type Track } from '@/lib/api'

/** Search Audius (free, full-length tracks). Tap play to preview, tap the row to choose. */
export default function TrackSearch({
  onPick,
  pickedId,
  seed = 'motivation',
  genre,
}: {
  onPick?: (t: Track) => void
  pickedId?: string
  seed?: string
  genre?: string
}) {
  const [q, setQ] = useState('')
  const [tracks, setTracks] = useState<Track[]>([])
  const [state, setStatus] = useState<'idle' | 'loading' | 'error'>('loading')
  const [playing, setPlaying] = useState<string | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const ctl = new AbortController()
    const t = setTimeout(() => {
      setStatus('loading')
      const req = q.trim() ? searchTracks(q.trim(), ctl.signal) : genre ? trendingTracks(genre, ctl.signal) : searchTracks(seed, ctl.signal)
      req.then((r) => (setTracks(r), setStatus('idle'))).catch((e) => e.name !== 'AbortError' && setStatus('error'))
    }, 300)
    return () => (clearTimeout(t), ctl.abort())
  }, [q, seed, genre])

  useEffect(() => () => audio.current?.pause(), [])

  function toggle(t: Track) {
    if (!audio.current) audio.current = new Audio()
    const a = audio.current
    if (playing === t.id) {
      a.pause()
      setPlaying(null)
      return
    }
    a.src = streamUrl(t.id)
    a.play().catch(() => setPlaying(null))
    a.onended = () => setPlaying(null)
    setPlaying(t.id)
  }

  return (
    <div className="space-y-3">
      <input className="field" placeholder="Search any song or artist…" value={q} onChange={(e) => setQ(e.target.value)} />
      {state === 'error' && <p className="text-sm text-muted">Music service didn't answer. Check your connection and try again.</p>}
      <ul className="grid max-h-80 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {state === 'loading' && tracks.length === 0
          ? Array.from({ length: 6 }, (_, i) => <li key={i} className="glass h-16 animate-pulse" />)
          : tracks.map((t) => (
              <li key={t.id}>
                <div
                  className={`glass flex items-center gap-3 p-2 transition ${pickedId === t.id ? 'ring-2 ring-accent' : ''} ${onPick ? 'cursor-pointer hover:bg-surface-2' : ''}`}
                  onClick={() => onPick?.(t)}
                >
                  <button
                    type="button"
                    aria-label={playing === t.id ? `Pause ${t.title}` : `Play ${t.title}`}
                    onClick={(e) => (e.stopPropagation(), toggle(t))}
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-2"
                  >
                    {t.artwork && <img src={t.artwork} alt="" className="h-full w-full object-cover" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />}
                    <span className="absolute inset-0 grid place-items-center bg-black/40 text-lg text-white">{playing === t.id ? '❚❚' : '▶'}</span>
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{t.title}</p>
                    <p className="truncate text-xs text-muted">{t.artist}</p>
                  </div>
                </div>
              </li>
            ))}
      </ul>
      <p className="text-[11px] text-muted">Music streamed free from Audius.</p>
    </div>
  )
}

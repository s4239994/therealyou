import { createPortal } from 'react-dom'
import { embedSrc, stopPlayer, useNowPlaying } from '@/lib/player'

/** Floating YouTube player that survives page changes, so hype music never cuts out mid-session. */
export default function MiniPlayer() {
  const t = useNowPlaying()
  if (!t) return null
  return createPortal(
    <div className="glass fixed right-3 bottom-28 z-[85] w-[min(92vw,320px)] overflow-hidden shadow-[0_0_40px_var(--glow)]" style={{ background: 'var(--bg)' }}>
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold">
        <span className="truncate">🎧 {t.title}</span>
        <button onClick={stopPlayer} className="shrink-0 text-muted hover:text-accent" aria-label="Stop music">
          ✕
        </button>
      </div>
      <iframe
        key={t.id}
        src={embedSrc(t)}
        title={t.title}
        className="block aspect-video w-full bg-black"
        allow="autoplay; encrypted-media; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>,
    document.body,
  )
}

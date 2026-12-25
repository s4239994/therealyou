import { useSyncExternalStore } from 'react'

/** What the mini player is playing. Lives outside the pages so music keeps going while you move around. */
export type Track = { kind: 'playlist' | 'video'; id: string; title: string }

let current: Track | null = null
const listeners = new Set<() => void>()

export function play(t: Track) {
  current = t
  listeners.forEach((l) => l())
}

export function stopPlayer() {
  current = null
  listeners.forEach((l) => l())
}

export function useNowPlaying() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
    () => null,
  )
}

/** Official YouTube embed URL. Playlists loop, so the music doesn't stop. */
export function embedSrc(t: Track) {
  const origin = typeof location !== 'undefined' ? `&origin=${encodeURIComponent(location.origin)}` : ''
  return t.kind === 'playlist'
    ? `https://www.youtube.com/embed/videoseries?list=${t.id}&autoplay=1&loop=1&playsinline=1&rel=0${origin}`
    : `https://www.youtube.com/embed/${t.id}?autoplay=1&playsinline=1&rel=0${origin}`
}

/** Turn a pasted YouTube link (song, Short or playlist) into a track. */
export function trackFromLink(raw: string): Track | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^(www|m|music)\./, '')
  if (host !== 'youtube.com' && host !== 'youtu.be') return null
  const list = url.searchParams.get('list')
  if (list && /^[A-Za-z0-9_-]{10,}$/.test(list)) return { kind: 'playlist', id: list, title: 'Your playlist' }
  let id: string | null = null
  if (host === 'youtu.be') id = url.pathname.slice(1)
  else if (url.pathname.startsWith('/shorts/')) id = url.pathname.split('/')[2]
  else id = url.searchParams.get('v')
  return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? { kind: 'video', id, title: 'Your song' } : null
}

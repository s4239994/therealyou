export type Embed =
  | { kind: 'youtube'; id: string; src: string }
  | { kind: 'instagram'; id: string; src: string }
  | { kind: 'tiktok'; id: string; src: string }

/** Turn a pasted share link into an official embed URL, or null if we don't support it. */
export function toEmbed(raw: string, autoplay = false): Embed | null {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\.|^m\./, '')

  if (host === 'instagram.com') {
    const m = url.pathname.match(/^\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/)
    if (m) return { kind: 'instagram', id: m[1], src: `https://www.instagram.com/reel/${m[1]}/embed` }
  }

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'music.youtube.com') {
    let id: string | null = null
    if (host === 'youtu.be') id = url.pathname.slice(1)
    else if (url.pathname.startsWith('/shorts/')) id = url.pathname.split('/')[2]
    else if (url.pathname.startsWith('/embed/')) id = url.pathname.split('/')[2]
    else id = url.searchParams.get('v')
    if (id && /^[A-Za-z0-9_-]{6,}$/.test(id)) {
      const q = autoplay ? '?autoplay=1&playsinline=1' : '?playsinline=1'
      return { kind: 'youtube', id, src: `https://www.youtube-nocookie.com/embed/${id}${q}` }
    }
  }

  if (host === 'tiktok.com') {
    const m = url.pathname.match(/\/video\/(\d+)/)
    if (m) return { kind: 'tiktok', id: m[1], src: `https://www.tiktok.com/embed/v2/${m[1]}` }
  }

  return null
}

// Free, browser-friendly APIs: Audius for full-length music, MangaDex for manga.
const AUDIUS = 'https://api.audius.co/v1'
const APP = 'app_name=therealyou'

export interface Track {
  id: string
  title: string
  artist: string
  artwork?: string
  duration: number
}

interface AudiusTrack {
  id: string
  title: string
  duration: number
  user: { name: string }
  artwork?: Record<string, string> | null
}

const toTrack = (t: AudiusTrack): Track => ({
  id: t.id,
  title: t.title,
  artist: t.user.name,
  artwork: t.artwork?.['480x480'] ?? t.artwork?.['150x150'],
  duration: t.duration,
})

export async function searchTracks(query: string, signal?: AbortSignal): Promise<Track[]> {
  const r = await fetch(`${AUDIUS}/tracks/search?query=${encodeURIComponent(query)}&limit=12&${APP}`, { signal })
  if (!r.ok) throw new Error(`Audius ${r.status}`)
  return ((await r.json()).data as AudiusTrack[]).map(toTrack)
}

export async function trendingTracks(genre?: string, signal?: AbortSignal): Promise<Track[]> {
  const g = genre ? `&genre=${encodeURIComponent(genre)}` : ''
  const r = await fetch(`${AUDIUS}/tracks/trending?limit=20${g}&${APP}`, { signal })
  if (!r.ok) throw new Error(`Audius ${r.status}`)
  return ((await r.json()).data as AudiusTrack[]).map(toTrack)
}

export const streamUrl = (id: string) => `${AUDIUS}/tracks/${id}/stream?${APP}`

export interface Manga {
  id: string
  title: string
  cover?: string
  description: string
  url: string
}

interface MdRel {
  type: string
  attributes?: { fileName?: string }
}
interface MdManga {
  id: string
  attributes: { title: Record<string, string>; description: Record<string, string> }
  relationships: MdRel[]
}

export async function searchManga(query: string, signal?: AbortSignal): Promise<Manga[]> {
  const params = new URLSearchParams({ limit: '12', 'includes[]': 'cover_art' })
  params.append('contentRating[]', 'safe')
  params.append('contentRating[]', 'suggestive')
  if (query) params.set('title', query)
  else params.set('order[followedCount]', 'desc')
  const r = await fetch(`https://api.mangadex.org/manga?${params}`, { signal })
  if (!r.ok) throw new Error(`MangaDex ${r.status}`)
  return ((await r.json()).data as MdManga[]).map((m) => {
    const file = m.relationships.find((x) => x.type === 'cover_art')?.attributes?.fileName
    const title = m.attributes.title.en ?? Object.values(m.attributes.title)[0] ?? 'Untitled'
    return {
      id: m.id,
      title,
      cover: file ? `https://uploads.mangadex.org/covers/${m.id}/${file}.256.jpg` : undefined,
      description: (m.attributes.description.en ?? '').split('\n')[0],
      url: `https://mangadex.org/title/${m.id}`,
    }
  })
}

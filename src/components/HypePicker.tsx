import { useState } from 'react'
import ElectricBorder from '@/components/bits/ElectricBorder'
import { LANGUAGES, VIBES, type HypeList } from '@/lib/hype'
import { trackFromLink, useNowPlaying, type Track } from '@/lib/player'
import { useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

/** Pick hype music: reel vibes, motivational songs by language, or paste any YouTube link. */
export default function HypePicker({ onPick, pickedId }: { onPick: (t: Track) => void; pickedId?: string }) {
  const theme = useStore((s) => s.theme)
  const playing = useNowPlaying()
  const [vibe, setVibe] = useState(VIBES[0].id)
  const [lang, setLang] = useState<string | null>(null)
  const [link, setLink] = useState('')
  const [err, setErr] = useState('')
  const active = pickedId ?? playing?.id

  const lists: HypeList[] = lang ? (LANGUAGES.find((l) => l.id === lang)?.lists ?? []) : (VIBES.find((v) => v.id === vibe)?.lists ?? [])
  const pick = (l: HypeList) => onPick({ kind: 'playlist', id: l.id, title: l.title })

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {VIBES.map((v) => {
          const on = !lang && vibe === v.id
          const card = (
            <button
              onClick={() => (setVibe(v.id), setLang(null))}
              className={`flex h-full w-full flex-col items-start gap-1 rounded-[18px] p-3 text-left transition sm:p-4 ${on ? 'bg-black/50' : 'bg-surface hover:bg-surface-2'}`}
            >
              <span className="text-2xl">{v.icon}</span>
              <span className="display text-lg leading-none sm:text-2xl">{v.name}</span>
              <span className="hidden text-xs text-muted sm:block">{v.blurb}</span>
            </button>
          )
          return on ? (
            <ElectricBorder key={v.id} color={ACCENT[theme]} speed={0.8} chaos={0.5} thickness={2} borderRadius={18}>
              {card}
            </ElectricBorder>
          ) : (
            <div key={v.id} className="rounded-[18px] border border-line">
              {card}
            </div>
          )
        })}
      </div>

      <div>
        <p className="mb-2 text-xs font-bold tracking-widest text-muted uppercase">Motivational songs in your language</p>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <button key={l.id} className="chip text-sm" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>
              {l.native}
            </button>
          ))}
        </div>
      </div>

      <ul className="space-y-2">
        {lists.map((l) => {
          const on = active === l.id
          return (
            <li key={l.id}>
              <button onClick={() => pick(l)} className={`glass flex w-full items-center gap-3 p-3 text-left transition hover:bg-surface-2 ${on ? 'ring-2 ring-accent' : ''}`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${on ? 'bg-accent text-white' : 'bg-surface-2'}`}>{on ? '❚❚' : '▶'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{l.title}</span>
                  <span className="block truncate text-xs text-muted">
                    {l.count} tracks · {l.by}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div>
        <p className="mb-2 text-xs font-bold tracking-widest text-muted uppercase">Or your own song / playlist</p>
        <div className="flex gap-2">
          <input className="field" placeholder="Paste a YouTube link" value={link} onChange={(e) => (setLink(e.target.value), setErr(''))} />
          <button
            className="btn btn-primary shrink-0"
            onClick={() => {
              const t = trackFromLink(link)
              if (!t) return setErr('That isn’t a YouTube song, Short or playlist link.')
              onPick(t)
              setLink('')
            }}
          >
            Play
          </button>
        </div>
        {err && <p className="mt-1 text-sm text-accent">{err}</p>}
      </div>
      <p className="text-[11px] text-muted">Music plays through YouTube.</p>
    </div>
  )
}

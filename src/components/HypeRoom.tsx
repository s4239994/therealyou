import { useState } from 'react'
import DecryptedText from '@/components/bits/DecryptedText'
import HypePicker from '@/components/HypePicker'
import { toEmbed } from '@/lib/embed'
import { play } from '@/lib/player'
import { setState, useStore } from '@/lib/store'

/** Hype music (keeps playing in the mini player) + your saved reels. */
export default function HypeRoom({ compact = false }: { compact?: boolean }) {
  const clips = useStore((s) => s.clips)
  const [tab, setTab] = useState<'music' | 'reels'>('music')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')

  function addClip() {
    const e = toEmbed(url)
    if (!e) return setErr('Paste an Instagram reel, YouTube Short or TikTok link.')
    if (clips.some((c) => c.id === e.id)) return setErr('Already saved.')
    setState((s) => ({ clips: [{ id: e.id, url, label: 'My hype clip' }, ...s.clips] }))
    setUrl('')
    setErr('')
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button className="chip" aria-pressed={tab === 'music'} onClick={() => setTab('music')}>
          🎵 Hype music
        </button>
        <button className="chip" aria-pressed={tab === 'reels'} onClick={() => setTab('reels')}>
          🎬 Reels
        </button>
      </div>

      {tab === 'music' && <HypePicker onPick={play} />}

      {tab === 'reels' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              className="field"
              placeholder="Paste a reel / Short / TikTok that fires you up"
              value={url}
              onChange={(e) => (setUrl(e.target.value), setErr(''))}
              onKeyDown={(e) => e.key === 'Enter' && addClip()}
            />
            <button className="btn btn-primary shrink-0" onClick={addClip}>
              Add
            </button>
          </div>
          {err && <p className="text-sm text-accent">{err}</p>}
          <div className={`grid gap-4 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {clips.map((c) => {
              const e = toEmbed(c.url)
              if (!e) return null
              return (
                <figure key={c.id} className="glass overflow-hidden">
                  <iframe
                    src={e.src}
                    title={c.label}
                    className="block h-[560px] w-full bg-black"
                    loading="lazy"
                    allow="autoplay; encrypted-media; picture-in-picture; clipboard-write"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                  <figcaption className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="truncate font-semibold">{c.label}</span>
                    <button className="shrink-0 text-xs text-muted hover:text-accent" onClick={() => setState((s) => ({ clips: s.clips.filter((x) => x.id !== c.id) }))}>
                      Remove
                    </button>
                  </figcaption>
                </figure>
              )
            })}
          </div>
          {clips.length === 0 && (
            <p className="text-muted">
              <DecryptedText text="No reels yet. Paste the edits that hit you hardest." animateOn="view" sequential />
            </p>
          )}
        </div>
      )}
    </div>
  )
}

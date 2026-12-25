import { useState } from 'react'
import DecryptedText from '@/components/bits/DecryptedText'
import ElectricBorder from '@/components/bits/ElectricBorder'
import DivaPlayer from '@/components/DivaPlayer'
import { toEmbed } from '@/lib/embed'
import { unlockAudio } from '@/lib/sfx'
import { DIVA_SEQUENCES } from '@/lib/lines'
import { setState, useStore } from '@/lib/store'
import { ACCENT } from '@/lib/theme'

/** Legends (real reels via official embeds) + Diva mode (our own cinematic hype). */
export default function HypeRoom({ compact = false }: { compact?: boolean }) {
  const clips = useStore((s) => s.clips)
  const song = useStore((s) => s.lastPlan.song)
  const theme = useStore((s) => s.theme)
  const [tab, setTab] = useState<'diva' | 'legends'>('diva')
  const [diva, setDiva] = useState<string[] | null>(null)
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')

  function addClip() {
    const e = toEmbed(url)
    if (!e) return setErr('Paste an Instagram reel, YouTube/Shorts or TikTok link.')
    if (clips.some((c) => c.id === e.id)) return setErr('Already in your Legends.')
    setState((s) => ({ clips: [{ id: e.id, url, label: 'My hype clip' }, ...s.clips] }))
    setUrl('')
    setErr('')
  }

  const color = ACCENT[theme]

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button className="chip" aria-pressed={tab === 'diva'} onClick={() => setTab('diva')}>
          ⚡ Diva mode
        </button>
        <button className="chip" aria-pressed={tab === 'legends'} onClick={() => setTab('legends')}>
          🎬 Legends
        </button>
      </div>

      {tab === 'diva' && (
        <div className={`grid gap-4 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
          {DIVA_SEQUENCES.map((seq) => (
            <ElectricBorder key={seq.name} color={color} speed={0.8} chaos={0.6} thickness={2} borderRadius={20}>
              <button onClick={() => (unlockAudio(), setDiva(seq.lines))} className="group flex h-44 w-full flex-col justify-between rounded-[20px] bg-black/40 p-5 text-left">
                <span className="text-xs font-bold tracking-[0.25em] text-muted uppercase">Tap to play</span>
                <span className="display text-3xl leading-none text-text transition group-hover:text-accent">{seq.name}</span>
                <span className="truncate text-sm text-muted">"{seq.lines[1]}"</span>
              </button>
            </ElectricBorder>
          ))}
        </div>
      )}

      {tab === 'legends' && (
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
                    allowFullScreen
                  />
                  <figcaption className="flex items-center justify-between gap-2 p-3 text-sm">
                    <span className="truncate font-semibold">{c.label}</span>
                    <button
                      className="shrink-0 text-xs text-muted hover:text-accent"
                      onClick={() => setState((s) => ({ clips: s.clips.filter((x) => x.id !== c.id) }))}
                    >
                      Remove
                    </button>
                  </figcaption>
                </figure>
              )
            })}
          </div>
          {clips.length === 0 && (
            <p className="text-muted">
              <DecryptedText text="No legends yet. Paste the edits that hit you hardest." animateOn="view" sequential />
            </p>
          )}
        </div>
      )}

      {diva && <DivaPlayer lines={diva} song={song} onClose={() => setDiva(null)} />}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DecryptedText from '@/components/bits/DecryptedText'
import ShinyText from '@/components/bits/ShinyText'
import Shell from '@/components/Shell'
import { APK_URL, isNative, Lockdown, PERMS, useLockdownStatus, type LockdownStatus, type Perm } from '@/lib/native'
import { setState, useStore } from '@/lib/store'

/** 30-second trial lockdown with a live readout of what the phone reports. */
function LockdownTest() {
  const [s, setS] = useState<LockdownStatus | null>(null)
  const [err, setErr] = useState('')
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    if (!testing) return
    const t = setInterval(async () => {
      const next = await Lockdown.status().catch(() => null)
      setS(next)
      if (next && !next.active) setTesting(false)
    }, 1000)
    return () => clearInterval(t)
  }, [testing])

  async function run() {
    setErr('')
    try {
      setS(await Lockdown.start({ endsAt: Date.now() + 30_000, numbers: [] }))
      setTesting(true)
    } catch (e) {
      setErr((e as Error).message)
      setS(await Lockdown.status().catch(() => null))
    }
  }

  const ago = s?.lastTick ? Math.round((Date.now() - s.lastTick) / 1000) : null
  return (
    <div className="glass space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-bold">Test the lockdown</p>
          <p className="text-sm text-muted">Locks for 30 seconds. Press Home and open any app: you should bounce back or see LOCKED IN.</p>
        </div>
        <button className="btn btn-primary shrink-0 px-4 py-2 text-sm" disabled={testing} onClick={run}>
          {testing ? 'Testing…' : 'Test (30s)'}
        </button>
      </div>
      {err && <p className="text-sm text-accent">Couldn't start: {err}</p>}
      {s && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-black/30 p-3 font-mono text-xs">
          <dt className="text-muted">phone</dt>
          <dd>
            {s.device} · Android SDK {s.sdk}
          </dd>
          <dt className="text-muted">lockdown</dt>
          <dd>{s.active ? `on, ${Math.max(0, Math.round((s.endsAt - Date.now()) / 1000))}s left` : 'off'}</dd>
          <dt className="text-muted">service</dt>
          <dd className={s.active && !s.running ? 'text-accent' : ''}>{s.running ? 'running' : 'not running'}</dd>
          <dt className="text-muted">last app seen</dt>
          <dd className="break-all">
            {s.lastSeen || '—'} {s.lastSeen && (s.lastBlocked ? '🚫 blocked' : '✓ allowed')} {ago !== null && <span className="text-muted">({ago}s ago)</span>}
          </dd>
          <dt className="text-muted">error</dt>
          <dd className={s.lastError ? 'text-accent break-all' : ''}>{s.lastError || 'none'}</dd>
        </dl>
      )}
      {s && <p className="text-xs text-muted">If something looks wrong, screenshot this box and send it over.</p>}
    </div>
  )
}

/** Phone lockdown setup (Android app), or a download page on the web. */
export default function Phone() {
  const { status, refresh, ready } = useLockdownStatus()
  const hardMode = useStore((s) => s.hardMode)
  const [err, setErr] = useState('')

  async function grant(what: Perm) {
    setErr('')
    try {
      await Lockdown.request({ what })
    } catch (e) {
      setErr((e as Error).message)
    }
    await refresh()
  }

  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ShinyText text="phone lockdown" className="text-xs font-bold tracking-[0.4em] uppercase" />
        <h1 className="display mt-3 mb-3 text-[clamp(3rem,10vw,6.5rem)]">
          <DecryptedText text="Your phone," animateOn="view" sequential speed={40} />{' '}
          <span className="text-accent glow-text">
            <DecryptedText text="on your side" animateOn="view" sequential speed={50} />
          </span>
        </h1>

        {!isNative ? (
          <div className="space-y-6">
            <p className="text-muted">
              A website can't control your phone. TheRealYOU's Android app can: it blocks every other app while you study, only lets your gatekeepers' calls ring, and silences
              notifications until the timer ends.
            </p>
            <a href={APK_URL} className="btn btn-primary text-lg">
              ⬇ Download for Android
            </a>
            <ol className="glass list-decimal space-y-2 p-6 pl-10 text-sm text-muted">
              <li>Open the download on your Android phone.</li>
              <li>If Android asks, allow installing apps from your browser.</li>
              <li>Open TheRealYOU and follow the setup on this page inside the app.</li>
            </ol>
            <p className="text-xs text-muted">iPhone version: on the roadmap. Apple only allows app blocking through its Screen Time API, which needs special approval.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-muted">Grant these once. Each one opens the right Android screen. Switch TheRealYOU on there, then come back.</p>
            {PERMS.map((p, i) => {
              const ok = !!status?.[p.id]
              return (
                <div key={p.id} className={`glass flex items-center gap-4 p-4 ${ok ? 'opacity-80' : ''}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-black ${ok ? 'bg-accent-3/20 text-accent-3' : 'bg-surface-2 text-muted'}`}>{ok ? '✓' : i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">
                      {p.title} {!p.required && <span className="text-xs font-normal text-muted">(recommended)</span>}
                    </p>
                    <p className="text-sm text-muted">{p.why}</p>
                  </div>
                  {!ok && (
                    <button className="btn btn-primary shrink-0 px-4 py-2 text-sm" onClick={() => grant(p.id)}>
                      Allow
                    </button>
                  )}
                </div>
              )
            })}
            {err && <p className="text-sm text-accent">{err}</p>}

            <label className="glass flex cursor-pointer items-center gap-4 p-4">
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={hardMode} onChange={(e) => setState({ hardMode: e.target.checked })} />
              <div>
                <p className="font-bold">Hard mode: pin the screen</p>
                <p className="text-sm text-muted">Also uses Android screen pinning during sessions. Even the home button won't get you out until you unpin.</p>
              </div>
            </label>

            <LockdownTest />

            <div className="pt-4">
              {ready ? (
                <Link to="/setup" className="btn btn-primary text-lg">
                  🔒 All set. Lock in now
                </Link>
              ) : (
                <p className="text-sm text-muted">The first three are needed for app blocking. Sessions still work without them, but your phone stays open.</p>
              )}
            </div>
          </div>
        )}
      </section>
    </Shell>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import DecryptedText from '@/components/bits/DecryptedText'
import ShinyText from '@/components/bits/ShinyText'
import Shell from '@/components/Shell'
import { APK_URL, isNative, Lockdown, PERMS, useLockdownStatus, type Perm } from '@/lib/native'
import { setState, useStore } from '@/lib/store'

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
              A website can't control your phone. The TheRealYOU Android app can: it blocks every other app while you study, only lets your gatekeepers' calls ring, and silences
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

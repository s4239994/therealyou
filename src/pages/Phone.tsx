import { useState } from 'react'
import { Link } from 'react-router-dom'
import DecryptedText from '@/components/bits/DecryptedText'
import ShinyText from '@/components/bits/ShinyText'
import LockSetup, { missingSteps } from '@/components/LockSetup'
import Shell from '@/components/Shell'
import { APK_URL, isNative, useLockdownStatus } from '@/lib/native'
import { setState, useStore } from '@/lib/store'

/** Web: get the Android app. App: one choice, lock other apps or not. */
export default function Phone() {
  const lockApps = useStore((s) => s.lastPlan.lockApps !== false)
  const { status, refresh } = useLockdownStatus()
  const [setup, setSetup] = useState(false)
  const ready = !!status && missingSteps(status, false).length === 0
  const choose = (v: boolean) => setState((s) => ({ lastPlan: { ...s.lastPlan, lockApps: v } }))

  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <ShinyText text="phone lockdown" className="text-xs font-bold tracking-[0.4em] uppercase" />
        <h1 className="display mt-3 mb-6 text-[clamp(3rem,10vw,6.5rem)]">
          <DecryptedText text="Your phone," animateOn="view" sequential speed={40} />{' '}
          <span className="text-accent glow-text">
            <DecryptedText text="on your side" animateOn="view" sequential speed={50} />
          </span>
        </h1>

        {!isNative ? (
          <div className="space-y-6">
            <p className="text-muted">
              A website can't control your phone. TheRealYOU's Android app can: it blocks every other app while you study, only lets your gatekeepers' calls ring, and
              silences notifications until the timer ends.
            </p>
            <a href={APK_URL} className="btn btn-primary text-lg">
              ⬇ Download for Android
            </a>
            <ol className="glass list-decimal space-y-2 p-6 pl-10 text-sm text-muted">
              <li>Open the download on your Android phone.</li>
              <li>If Android asks, allow installing apps from your browser.</li>
              <li>Open TheRealYOU and start a session.</li>
            </ol>
            <p className="text-xs text-muted">iPhone version: on the roadmap. Apple only allows app blocking through its Screen Time API, which needs special approval.</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="glass p-5">
              <p className="mb-4 text-lg font-bold">🔒 Lock other apps while you study?</p>
              <div className="flex gap-2">
                <button className="chip flex-1 py-3" aria-pressed={lockApps} onClick={() => (choose(true), !ready && setSetup(true))}>
                  Yes, lock them
                </button>
                <button className="chip flex-1 py-3" aria-pressed={!lockApps} onClick={() => choose(false)}>
                  No
                </button>
              </div>
              {lockApps && (
                <p className="mt-4 text-sm">
                  {ready ? (
                    <span className="text-accent-3">✓ Ready. Other apps lock as soon as a session starts.</span>
                  ) : (
                    <button className="text-accent underline" onClick={() => setSetup(true)}>
                      Finish setup (one time)
                    </button>
                  )}
                </p>
              )}
            </div>
            <Link to="/setup" className="btn btn-primary text-lg">
              Start a session →
            </Link>
          </div>
        )}
      </section>
      {setup && (
        <LockSetup
          calls={false}
          onDone={(locked) => {
            setSetup(false)
            if (!locked) choose(false)
            void refresh()
          }}
        />
      )}
    </Shell>
  )
}

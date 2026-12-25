import { useEffect } from 'react'
import { Sheet } from '@/components/ui'
import { Lockdown, useLockdownStatus, type LockdownStatus, type Perm } from '@/lib/native'

const STEPS: { id: Perm; title: string; how: string; calls?: boolean }[] = [
  { id: 'notifications', title: 'Allow notifications', how: 'Tap Allow.' },
  { id: 'usage', title: 'Usage access', how: 'Find TheRealYOU in the list, switch it on, then press back.' },
  { id: 'overlay', title: 'Display over other apps', how: 'Switch it on, then press back.' },
  { id: 'callScreening', title: 'Block other callers', how: 'Choose TheRealYOU, then confirm.', calls: true },
  { id: 'contacts', title: 'Recognise your contacts', how: 'Tap Allow.', calls: true },
]

export function missingSteps(s: LockdownStatus | null, calls: boolean) {
  if (!s) return STEPS.filter((x) => calls || !x.calls)
  return STEPS.filter((x) => (calls || !x.calls) && !s[x.id])
}

/**
 * Walks through Android's one-time switches with a single button, advancing on its own
 * each time the user comes back from a Settings screen.
 */
export default function LockSetup({ calls, onDone }: { calls: boolean; onDone: (locked: boolean) => void }) {
  const { status, refresh } = useLockdownStatus()
  const todo = missingSteps(status, calls)
  const total = STEPS.filter((x) => calls || !x.calls).length
  const step = todo[0]

  useEffect(() => {
    if (status && todo.length === 0) onDone(true)
  }, [status, todo.length, onDone])

  return (
    <Sheet title="Lock your phone" onClose={() => onDone(false)}>
      {!status ? (
        <div className="glass h-28 animate-pulse" />
      ) : step ? (
        <div className="space-y-5">
          <p className="text-muted">
            One-time setup. Android makes you flip these yourself. <b className="text-text">{total - todo.length}</b> of {total} done.
          </p>
          <div className="flex gap-1">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < total - todo.length ? 'var(--accent)' : 'var(--line)' }} />
            ))}
          </div>
          <div className="glass p-5">
            <p className="display text-3xl">{step.title}</p>
            <p className="mt-1 text-sm text-muted">{step.how}</p>
          </div>
          <button
            className="btn btn-primary w-full text-lg"
            onClick={async () => {
              await Lockdown.request({ what: step.id }).catch(() => {})
              await refresh()
            }}
          >
            Turn on →
          </button>
          {(step.id === 'usage' || step.id === 'overlay') && (
            <p className="text-center text-xs text-muted">
              Switch greyed out?{' '}
              <button className="text-accent underline" onClick={() => Lockdown.request({ what: 'appInfo' }).catch(() => {})}>
                Open app info
              </button>
              , tap <b>⋮</b> (top right) → <b>Allow restricted settings</b>, then try again.
            </p>
          )}
          <button className="w-full text-center text-sm text-muted hover:text-text" onClick={() => onDone(false)}>
            Don't lock this time
          </button>
        </div>
      ) : (
        <p className="display text-3xl text-accent-3">✓ Phone ready</p>
      )}
    </Sheet>
  )
}

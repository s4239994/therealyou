import { Capacitor, registerPlugin } from '@capacitor/core'
import { useCallback, useEffect, useState } from 'react'

export type Perm = 'usage' | 'overlay' | 'callScreening' | 'contacts' | 'dnd' | 'notifications'

export interface LockdownStatus extends Record<Perm, boolean> {
  active: boolean
  endsAt: number
  sdk: number
  device: string
  /** Lockdown service is alive right now. */
  running: boolean
  /** Last app the service saw on screen, and whether it blocked it. */
  lastSeen: string
  lastBlocked: boolean
  lastTick: number
  lastError: string
}

interface LockdownPlugin {
  status(): Promise<LockdownStatus>
  request(o: { what: Perm | 'appInfo' }): Promise<LockdownStatus>
  pickContact(): Promise<{ name: string; number: string }>
  start(o: { endsAt: number; numbers: string[]; apps?: string[] }): Promise<LockdownStatus>
  stop(): Promise<LockdownStatus>
  pin(): Promise<void>
}

/** True inside the Android app; false on the website. */
export const isNative = Capacitor.isNativePlatform()

export const Lockdown = registerPlugin<LockdownPlugin>('Lockdown')

export const APK_URL = 'https://github.com/s4239994/therealyou/releases/download/android-latest/TheRealYOU.apk'

/** The permissions, in setup order, with plain-English reasons. */
export const PERMS: { id: Perm; title: string; why: string; required: boolean }[] = [
  { id: 'notifications', title: 'Notifications', why: 'Shows a small "Locked in until…" notice so Android keeps the lockdown running.', required: true },
  { id: 'usage', title: 'Usage access', why: 'Lets TheRealYOU see which app is open, so it can pull you back from Instagram & co.', required: true },
  { id: 'overlay', title: 'Display over other apps', why: 'Covers blocked apps with the LOCKED IN screen.', required: true },
  { id: 'callScreening', title: 'Call screening', why: 'Only your gatekeepers ring through. Everyone else becomes a missed call you can return later.', required: false },
  { id: 'contacts', title: 'Contacts', why: 'Lets the call screener check calls from people saved in your contacts too.', required: false },
  { id: 'dnd', title: 'Do Not Disturb access', why: 'Silences notifications during sessions, then puts your settings back.', required: false },
]

/** Live permission status that refreshes whenever you come back from a Settings screen. */
export function useLockdownStatus() {
  const [status, setStatus] = useState<LockdownStatus | null>(null)
  const refresh = useCallback(async () => {
    if (!isNative) return
    try {
      setStatus(await Lockdown.status())
    } catch {
      setStatus(null)
    }
  }, [])
  useEffect(() => {
    void refresh()
    const onVis = () => !document.hidden && void refresh()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [refresh])
  const ready = !!status && PERMS.filter((p) => p.required).every((p) => status[p.id])
  return { status, refresh, ready }
}

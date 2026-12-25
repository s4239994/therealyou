import { useSyncExternalStore } from 'react'

export type ThemeName = 'aura' | 'ocean' | 'kawaii'
export type RewardKind = 'manga' | 'music' | 'hype' | 'freetime'

export interface Song {
  /** 'audius' plays inside the app; 'youtube' (one video) and 'ytlist' (playlist) play through YouTube's embed. */
  source: 'audius' | 'youtube' | 'ytlist'
  id: string
  title: string
  artist?: string
  artwork?: string
}

export interface Caller {
  id: string
  name: string
  phone?: string
}

export interface SessionPlan {
  minutes: number
  subject: string
  callers: Caller[]
  song: Song | null
  reward: RewardKind
  /** Minutes between break offers. 0 means no breaks. */
  breakEvery: number
  breakLength: number
  /** Squad this session is shared with (Phase 2). */
  room?: { id: string; name: string } | null
  /** Android app: block other apps (and non-gatekeeper calls) for the session. */
  lockApps?: boolean
}

export interface ActiveSession {
  plan: SessionPlan
  startedAt: number
  /** Wall-clock time the session ends, moved forward by pauses and breaks. */
  endsAt: number
  pausedAt: number | null
  /** Times the user left the tab during the session. */
  escapes: number
  nextBreakAt: number | null
}

export interface CompletedSession {
  subject: string
  minutes: number
  finishedAt: number
  escapes: number
}

export interface HypeClip {
  id: string
  url: string
  label: string
}

export interface State {
  name: string
  theme: ThemeName
  lastPlan: SessionPlan
  active: ActiveSession | null
  history: CompletedSession[]
  clips: HypeClip[]
  /** User ids hidden from squad chat on this device. */
  blocked: string[]
}

export const DEFAULT_PLAN: SessionPlan = {
  minutes: 50,
  subject: '',
  callers: [],
  song: null,
  reward: 'music',
  breakEvery: 0,
  breakLength: 5,
  lockApps: true,
}

export const STARTER_CLIPS: HypeClip[] = [
  { id: 'DXCLqP1Ez3x', url: 'https://www.instagram.com/reel/DXCLqP1Ez3x/', label: 'Oscar Isaac — the long road' },
  { id: 'DVOdfV2Dhxg', url: 'https://www.instagram.com/reel/DVOdfV2Dhxg/', label: "Steve Harvey — you can't win if you don't jump" },
  { id: 'DVYlnnJkwqX', url: 'https://www.instagram.com/reel/DVYlnnJkwqX/', label: 'Oprah — built from nothing' },
]

const KEY = 'therealyou:v1'

const initial: State = {
  name: '',
  theme: 'aura',
  lastPlan: DEFAULT_PLAN,
  active: null,
  history: [],
  clips: STARTER_CLIPS,
  blocked: [],
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<State>
    return { ...initial, ...parsed, lastPlan: { ...DEFAULT_PLAN, ...parsed.lastPlan } }
  } catch {
    return initial
  }
}

let state: State = typeof window === 'undefined' ? initial : load()
const listeners = new Set<() => void>()

export function getState(): State {
  return state
}

export function setState(update: Partial<State> | ((s: State) => Partial<State>)) {
  const patch = typeof update === 'function' ? update(state) : update
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* private mode or full storage: keep working in memory */
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(initial))
}

export function uid() {
  return Math.random().toString(36).slice(2, 10)
}

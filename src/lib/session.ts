import type { ActiveSession, CompletedSession, SessionPlan } from './store'

const MIN = 60_000

export function startSession(plan: SessionPlan, now = Date.now()): ActiveSession {
  return {
    plan,
    startedAt: now,
    endsAt: now + plan.minutes * MIN,
    pausedAt: null,
    escapes: 0,
    nextBreakAt: plan.breakEvery > 0 && plan.breakEvery < plan.minutes ? now + plan.breakEvery * MIN : null,
  }
}

/** Milliseconds left, frozen while paused. */
export function remaining(s: ActiveSession, now = Date.now()): number {
  const at = s.pausedAt ?? now
  return Math.max(0, s.endsAt - at)
}

export function progress(s: ActiveSession, now = Date.now()): number {
  const total = s.plan.minutes * MIN
  return total === 0 ? 1 : 1 - remaining(s, now) / total
}

export function pause(s: ActiveSession, now = Date.now()): ActiveSession {
  return s.pausedAt ? s : { ...s, pausedAt: now }
}

/** Resume shifts the end (and the next break) forward by however long the pause lasted. */
export function resume(s: ActiveSession, now = Date.now()): ActiveSession {
  if (!s.pausedAt) return s
  const gap = now - s.pausedAt
  return {
    ...s,
    pausedAt: null,
    endsAt: s.endsAt + gap,
    nextBreakAt: s.nextBreakAt ? s.nextBreakAt + gap : null,
  }
}

export function breakDue(s: ActiveSession, now = Date.now()): boolean {
  return !s.pausedAt && s.nextBreakAt !== null && now >= s.nextBreakAt && remaining(s, now) > MIN
}

/** User chose to keep grinding: push the next offer one interval out. */
export function skipBreak(s: ActiveSession, now = Date.now()): ActiveSession {
  const next = now + s.plan.breakEvery * MIN
  return { ...s, nextBreakAt: next < s.endsAt ? next : null }
}

/** Earned free time after the session: 1 minute per 5 studied, at least 5. */
export function earnedMinutes(minutes: number): number {
  return Math.max(5, Math.round(minutes / 5))
}

export function streakDays(history: CompletedSession[], now = Date.now()): number {
  const days = new Set(history.map((h) => new Date(h.finishedAt).toDateString()))
  let streak = 0
  const d = new Date(now)
  // Today not studied yet doesn't break the streak.
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1)
  while (days.has(d.toDateString())) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

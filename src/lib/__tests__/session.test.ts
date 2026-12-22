import { describe, expect, it } from 'vitest'
import { breakDue, earnedMinutes, formatClock, pause, progress, remaining, resume, skipBreak, startSession, streakDays } from '../session'
import { DEFAULT_PLAN } from '../store'

const MIN = 60_000
const T0 = 1_000_000

describe('session timer', () => {
  it('counts down from the plan length', () => {
    const s = startSession({ ...DEFAULT_PLAN, minutes: 25 }, T0)
    expect(remaining(s, T0)).toBe(25 * MIN)
    expect(remaining(s, T0 + 10 * MIN)).toBe(15 * MIN)
    expect(remaining(s, T0 + 99 * MIN)).toBe(0)
    expect(progress(s, T0 + 12.5 * MIN)).toBeCloseTo(0.5)
  })

  it('freezes while paused and shifts the end on resume', () => {
    let s = startSession({ ...DEFAULT_PLAN, minutes: 30 }, T0)
    s = pause(s, T0 + 10 * MIN)
    expect(remaining(s, T0 + 20 * MIN)).toBe(20 * MIN)
    s = resume(s, T0 + 15 * MIN)
    expect(remaining(s, T0 + 15 * MIN)).toBe(20 * MIN)
  })

  it('offers breaks on schedule and skipping pushes them out', () => {
    let s = startSession({ ...DEFAULT_PLAN, minutes: 90, breakEvery: 25 }, T0)
    expect(breakDue(s, T0 + 24 * MIN)).toBe(false)
    expect(breakDue(s, T0 + 25 * MIN)).toBe(true)
    s = skipBreak(s, T0 + 25 * MIN)
    expect(breakDue(s, T0 + 30 * MIN)).toBe(false)
    expect(breakDue(s, T0 + 50 * MIN)).toBe(true)
  })

  it('has no breaks when breakEvery is 0', () => {
    expect(startSession({ ...DEFAULT_PLAN, breakEvery: 0 }, T0).nextBreakAt).toBeNull()
  })
})

describe('rewards and stats', () => {
  it('earns 1 free minute per 5 studied, minimum 5', () => {
    expect(earnedMinutes(10)).toBe(5)
    expect(earnedMinutes(120)).toBe(24)
  })

  it('counts consecutive study days', () => {
    const day = (n: number) => new Date(2026, 11, 23 - n, 12).getTime()
    const h = [0, 1, 2, 4].map((n) => ({ subject: '', minutes: 25, escapes: 0, finishedAt: day(n) }))
    expect(streakDays(h, day(0))).toBe(3)
    expect(streakDays(h.slice(1), day(0))).toBe(2)
  })

  it('formats the clock', () => {
    expect(formatClock(65_000)).toBe('01:05')
    expect(formatClock(3_725_000)).toBe('1:02:05')
  })
})

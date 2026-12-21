import { LEAGUE_DAILY_CAP } from "@/constants/league.constants"

const DAY_MS = 24 * 60 * 60_000

/** First day of the UTC month `offset` months away, as YYYY-MM-DD. */
export function monthStart(now: Date, offset = 0): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
    .toISOString()
    .slice(0, 10)
}

/** The moment a month is over: the next month's first midnight, UTC. */
export function monthEnd(month: string): Date {
  const start = new Date(`${month}T00:00:00Z`)
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
}

/** Days left in the month, today included. */
export function daysLeft(month: string, now: Date): number {
  return Math.max(0, Math.ceil((monthEnd(month).getTime() - now.getTime()) / DAY_MS))
}

/** A month's points: each day's contributions up to the daily cap, other months' days ignored. */
export function monthPoints(
  days: readonly { date: string; count: number }[],
  month: string
): number {
  return days
    .filter((day) => day.date.startsWith(month.slice(0, 7)))
    .reduce((sum, day) => sum + Math.min(day.count, LEAGUE_DAILY_CAP), 0)
}

/**
 * Each day of the month so far, up to `now`'s UTC date, as that day's contributions capped like the points.
 * A day the calendar doesn't have yet counts as 0.
 */
export function monthDays(
  days: readonly { date: string; count: number }[],
  month: string,
  now: Date
): number[] {
  const counts = new Map(days.map((day) => [day.date, day.count]))
  const start = new Date(`${month}T00:00:00Z`)
  const end = Math.min(monthEnd(month).getTime(), now.getTime() + 1)
  const elapsed = Math.max(0, Math.ceil((end - start.getTime()) / DAY_MS))
  return Array.from({ length: elapsed }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY_MS).toISOString().slice(0, 10)
    return Math.min(counts.get(date) ?? 0, LEAGUE_DAILY_CAP)
  })
}

/** Points from the last `span` days of the month so far. */
export function recentPoints(days: readonly number[], span = 7): number {
  return days.slice(-span).reduce((sum, count) => sum + count, 0)
}

/**
 * Highest points first, ranked 1 to N without repeats; members without points yet come last. On equal points the
 * one with more points in the last 7 days comes first (the one closing in), then the lower overall (`ovrExact`):
 * the same output from a weaker card is the bigger feat.
 */
export function rankMembers<
  T extends {
    login: string
    points: number | null
    days?: readonly number[]
    player: { ovrExact: number }
  }
>(members: readonly T[]): (T & { rank: number })[] {
  const value = (member: T) => member.points ?? -1
  const recent = (member: T) => (member.days ? recentPoints(member.days) : 0)
  return [...members]
    .sort(
      (a, b) =>
        value(b) - value(a) ||
        recent(b) - recent(a) ||
        a.player.ovrExact - b.player.ovrExact ||
        a.login.localeCompare(b.login)
    )
    .map((member, index) => ({ ...member, rank: index + 1 }))
}

/** Last month's winners: everyone with the top points, when at least two members took part. */
export function champions<T extends { points: number | null }>(members: readonly T[]): T[] {
  const scored = members.filter((member) => (member.points ?? 0) > 0)
  if (members.length < 2 || scored.length === 0) return []
  const top = Math.max(...scored.map((member) => member.points ?? 0))
  return scored.filter((member) => member.points === top)
}

/**
 * Recorded titles grouped by month, newest first, with the names to show. A month whose winners can't be shown
 * any more (their login passed to someone else) is left out.
 */
export function monthTitles(
  rows: readonly { month: string; login: string | null }[],
  nameOf: (login: string) => string
): { month: string; names: string[] }[] {
  const months = new Map<string, string[]>()
  for (const row of rows) {
    const names = months.get(row.month) ?? []
    if (row.login) names.push(nameOf(row.login))
    months.set(row.month, names)
  }
  return [...months]
    .filter(([, names]) => names.length > 0)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, names]) => ({ month, names }))
}

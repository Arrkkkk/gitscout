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
 * Highest points first, ranked 1 to N without repeats; members without points yet come last.
 * On equal points the lower overall (`ovrExact`) comes first: the same output from a weaker card is the bigger feat.
 */
export function rankMembers<
  T extends { login: string; points: number | null; player: { ovrExact: number } }
>(members: readonly T[]): (T & { rank: number })[] {
  const value = (member: T) => member.points ?? -1
  return [...members]
    .sort(
      (a, b) =>
        value(b) - value(a) ||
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

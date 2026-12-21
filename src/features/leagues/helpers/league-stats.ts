/** Days with at least one contribution. */
export function activeDays(days: readonly number[]): number {
  return days.filter((count) => count > 0).length
}

/**
 * Days in a row with contributions, ending yesterday or today. Today still counts as open, so an empty today
 * doesn't break a run that reaches yesterday.
 */
export function currentStreak(days: readonly number[]): number {
  const end = days.length > 0 && days[days.length - 1] === 0 ? days.length - 1 : days.length
  let streak = 0
  for (let index = end - 1; index >= 0 && (days[index] ?? 0) > 0; index--) streak++
  return streak
}

type RaceMember = { login: string; name: string; points: number | null }

/**
 * Each member's first name for the one-line race summary; the full name when another member shares that first
 * name, so two people never read the same.
 */
export function shortNames<T extends { name: string }>(
  members: readonly T[]
): (T & { name: string })[] {
  const first = (name: string) => name.trim().split(/\s+/)[0] ?? name
  const counts = new Map<string, number>()
  for (const member of members) {
    const key = first(member.name).toLocaleLowerCase()
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return members.map((member) => {
    const short = first(member.name)
    return (counts.get(short.toLocaleLowerCase()) ?? 0) > 1 ? member : { ...member, name: short }
  })
}

export type RaceSummary =
  | { kind: "tie"; names: string[]; points: number }
  | { kind: "lead"; login: string; name: string; gap: number }

/**
 * What the top of the table says in one line: who shares the lead, or by how much the leader is ahead.
 * Null until two members have points.
 */
export function raceSummary(members: readonly RaceMember[]): RaceSummary | null {
  const scored = members.filter((member) => member.points !== null && member.points > 0)
  const [first, second] = scored
  if (!first || !second || first.points === null || second.points === null) return null
  const top = scored.filter((member) => member.points === first.points)
  if (top.length > 1) {
    return { kind: "tie", names: top.map((member) => member.name), points: first.points }
  }
  return { kind: "lead", login: first.login, name: first.name, gap: first.points - second.points }
}

/**
 * The viewer's place and their distance to the member one place above, or null when they lead, share the lead or
 * have no points yet.
 */
export function gapAbove(
  members: readonly RaceMember[],
  login: string
): { place: number; name: string; gap: number } | null {
  const index = members.findIndex((member) => member.login === login)
  const own = members[index]
  const above = members[index - 1]
  if (!own || !above || own.points === null || above.points === null) return null
  const top = members[0]?.points
  if (own.points === top) return null
  return { place: index + 1, name: above.name, gap: above.points - own.points }
}

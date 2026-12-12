import type { RankChange } from "@/types/player.types"

/**
 * How many places everyone moved since the `baseline` ranks, by lowercase login. Only people ranked both times are
 * compared with each other: otherwise every new card would push everyone below it down. The rest are "new".
 * Without a baseline nobody has a change.
 */
export function rankChanges(
  rankedLogins: readonly string[],
  baseline: Readonly<Record<string, number>>
): Map<string, RankChange> {
  if (Object.keys(baseline).length === 0) return new Map()
  const logins = rankedLogins.map((login) => login.toLowerCase())
  const before = logins
    .flatMap((login) => {
      const rank = baseline[login]
      return rank === undefined ? [] : [{ login, rank }]
    })
    .sort((a, b) => a.rank - b.rank)
  const beforeIndex = new Map(before.map(({ login }, index) => [login, index]))

  let index = 0
  return new Map(
    logins.map((login): [string, RankChange] => {
      const previous = beforeIndex.get(login)
      if (previous === undefined) return [login, "new"]
      const moved = previous - index
      index += 1
      return [login, moved]
    })
  )
}
